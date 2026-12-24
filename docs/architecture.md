# git-sentry Architecture

## System Overview

git-sentry is a two-layer AI code review system that operates at two points in the development lifecycle:

1. **Local Layer** — Runs on the developer's machine using Ollama (local LLM inference)
2. **Cloud Layer** — Runs in GitHub Actions CI/CD using Claude API

### Design Principles

- **Shift-left**: Catch issues as early as possible (at staging, before commit, before push)
- **Non-blocking by default**: Ollama unavailable? Stage/push normally. No developer friction.
- **Privacy-first**: Local review uses Ollama — code never leaves the machine
- **Observable**: Real-time progress via WebSocket, historical data via SQLite

## Component Architecture

```
┌─────────────────────────────────────────────────────┐
│                     CLI (cli.ts)                     │
│  Commander-based entry point, routes to commands     │
└─────┬─────────┬──────────┬─────────┬───────────────┘
      │         │          │         │
      v         v          v         v
┌─────────┐ ┌────────┐ ┌────────┐ ┌──────────┐
│   add   │ │  push  │ │install │ │  status  │
│ command │ │command │ │command │ │ command  │
└────┬────┘ └───┬────┘ └────────┘ └──────────┘
     │          │
     v          v
┌─────────────────────────────────────────────────────┐
│               Orchestrator                           │
│  - Initializes agents                                │
│  - Parses git diff                                   │
│  - Runs agents in parallel (Promise.all)             │
│  - Collects results via progress callbacks           │
│  - Broadcasts events via WebSocket                   │
│  - Saves sessions to SQLite                          │
└──┬──────────┬──────────┬──────────┬─────────────────┘
   │          │          │          │
   v          v          v          v
┌────────┐┌────────┐┌────────┐┌────────────┐
│Reviewer││Security││TestGap ││ Gatekeeper │
│ Agent  ││ Agent  ││ Agent  ││   Agent    │
└───┬────┘└───┬────┘└───┬────┘└──────┬─────┘
    │         │         │            │
    v         v         v            │
┌─────────────────────────────┐      │
│     Ollama Client           │      │
│  POST /api/generate         │      │
│  Structured prompt ->       │      │
│  Parsed findings            │      │
└─────────────────────────────┘      │
                                     │
    Scores aggregated by Gatekeeper──┘
         │
         v
    PASS or BLOCK
```

## Agent Architecture

### BaseAgent (Abstract)

Every agent extends `BaseAgent` which provides:
- LLM access via `this.llm`
- Progress callback system (`emitProgress`)
- Structured output parsing (`parseFindings`)
- Score calculation (`calculateScore`)

### Agent Communication

Agents don't communicate with each other. The Orchestrator runs them independently and the Gatekeeper evaluates aggregate results. This is intentional:
- Simpler to reason about
- Parallelizable
- Each agent can fail independently without affecting others

### Finding Format

All agents output findings in a standardized format:
```
SEVERITY|filepath:line|description|suggestion
```

This is enforced by the LLM system prompt. The `parseFindings()` method uses regex to extract structured data from raw LLM output.

## Data Flow

### git sentry add

```
1. Stage files (git add)
2. Get staged diff (git diff --cached)
3. Parse diff into DiffFile[]
4. Start WebSocket server
5. Run Code Reviewer + Security Scanner (parallel)
6. Display results in terminal
7. Save to SQLite
8. Broadcast to dashboard
```

### git sentry push

```
1. Get unpushed diff (origin/branch...HEAD)
2. Parse diff
3. Start WebSocket server
4. Run all 4 agents (parallel, except Gatekeeper)
5. Gatekeeper evaluates aggregate scores
6. Display results
7. If PASS: execute git push
8. If BLOCK: exit with error, suggest fixes
```

## Storage

SQLite database at `~/.git-sentry/reviews.db`:

```sql
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,            -- nanoid
  timestamp TEXT NOT NULL,        -- ISO 8601
  branch TEXT NOT NULL,
  command TEXT NOT NULL,           -- 'add' or 'push'
  files_changed TEXT NOT NULL,    -- JSON array
  results TEXT NOT NULL,          -- JSON array of ReviewResult
  overall_score REAL NOT NULL,
  passed INTEGER NOT NULL         -- 0 or 1
);
```

## Real-time Communication

WebSocket server (port 3301) broadcasts events:
- `review:start` — new review session begun
- `agent:progress` — agent progress update (0-100%)
- `agent:complete` — agent finished
- `review:complete` — all agents done, final results

The dashboard connects via `useWebSocket()` hook and renders live progress bars.

## Security Considerations

- **No code sent to cloud** in local mode — Ollama runs entirely on-device
- **API keys** for Claude stored in environment variables, never committed
- **SQLite** stored in user home directory, not in repo
- **Git hooks** back up existing hooks before installing
- **Static scanning** is regex-based, but it runs only as part of a review: if Ollama is down, nothing is scanned
