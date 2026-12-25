<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=next.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Ollama-000000?style=for-the-badge&logo=ollama&logoColor=white" />
  <img src="https://img.shields.io/badge/Claude_API-191919?style=for-the-badge&logo=anthropic&logoColor=white" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=github-actions&logoColor=white" />
</p>

# git-sentry

Local LLM code review for `git add` and `git push` through Ollama, with a web dashboard and a GitHub Actions review step that calls Claude.

Three LLM agents (code review, security, test gaps) and a rule-based gatekeeper. `git-sentry push` refuses to push when the average score is below the threshold or any finding is critical.

---

## Screenshots

Captured headless from a local build on 2026-12-25. The reviews shown are example data written by `npm run seed`, not real review runs.

### Overview
![Overview page with seeded example reviews](docs/screenshots/overview.jpg)

### Review history
![Review history page with seeded example reviews](docs/screenshots/reviews.jpg)

### Live review (idle, no review running)
![Live review page waiting for a review](docs/screenshots/live-review.jpg)

### Overview before any review has run
![Overview page with an empty database](docs/screenshots/overview-empty.jpg)

---

## What runs where

- `git-sentry add <files>`: stages the files, then runs Code Reviewer and Security Scanner. It reports, but does not undo the staging or block a commit.
- `git-sentry push`: runs all four agents, then pushes only if the gatekeeper passes.
- Pull request (`ci-agent.yml`): sends the diff to Claude Sonnet if `ANTHROPIC_API_KEY` is set, and runs a regex secret scan.

```
git-sentry push
  -> Code Reviewer, Security Scanner, Test Gap Analyzer (Promise.all, Ollama)
  -> Deploy Gatekeeper (no LLM)  -> block, or git push
       if passed: write .git-sentry/markers.json (files with a complexity score of 3 or more)
  progress -> terminal UI, WebSocket :3301 -> dashboard :3300
  results  -> SQLite ~/.git-sentry/reviews.db

GitHub Actions (pull request)
  rule-based classifier (no model) scores the changed files
  any file scoring 3 or more?  yes -> send only those files' diffs to Claude (cut at 20,000 characters)
                               no  -> send the whole diff (cut at 15,000 characters)
```

In the first case, the files left out are not reviewed by any model in CI. CI computes the selection itself, so nothing needs to be committed; the `markers.json` that `git-sentry push` writes locally is only a preview. A repository that copies only `ci-agent.yml` fetches the classifier from this repo during the job. No token or cost saving has been measured.

## The 4 Agents

| Agent | Icon | Role | Runs on |
|-------|------|------|---------|
| **Code Reviewer** | `R` | Logic errors, bugs, anti-patterns, naming, performance | add, push |
| **Security Scanner** | `S` | OWASP Top 10, hardcoded secrets, injection, XSS (dual-phase: regex + LLM) | add, push |
| **Test Gap Analyzer** | `T` | Untested code paths, missing test files, coverage gaps | push |
| **Deploy Gatekeeper** | `G` | Aggregates scores, zero-tolerance for criticals, pass/block decision | push |

### Security Scanner: Dual-Phase Detection

**Phase 1 — Static (no LLM, instant):**
- Checks added lines only, and reports the line number in the new file
- Regex patterns for API keys, tokens, private keys (OpenAI, GitHub, AWS, Stripe)
- Vulnerability patterns: `eval()`, `innerHTML`, SQL string concatenation, command injection

**Phase 2 — LLM Analysis (deep):**
- Context-dependent vulnerabilities regex can't catch
- Business logic security issues, auth/authz gaps
- OWASP Top 10 analysis with line-level findings

### Scoring Algorithm

Each agent starts at **10/10**. Deductions:
- Critical: **-2** points
- Warning: **-1** point
- Info: **-0.3** points

**Zero-tolerance rule:** on `git-sentry push`, even one critical finding blocks, regardless of score. `git-sentry add` only reports.

---

## Quick Start

Needs Node 22.18 or later (`.nvmrc` pins 26) and Ollama with a code model:

```bash
ollama pull qwen2.5-coder:14b
```

```bash
git clone https://github.com/aptsalt/git-sentry.git
cd git-sentry
npm install
npm run build
npm test                      # CLI tests, no Ollama needed
(cd cli && npm link)          # puts `git-sentry` on your PATH
npm run dev:dashboard         # http://localhost:3300

# in any repository
git-sentry add src/auth.ts
git-sentry push
```

The dashboard starts empty and fills as you run reviews. To look at it with example data first, run `npm run seed`. This replaces every row in `~/.git-sentry/reviews.db` with 12 made-up reviews, so do not run it once you have real history.

---

## CLI Commands

| Command | Description |
|---------|-------------|
| `git-sentry add <files>` | Stage files + run Code Reviewer and Security Scanner |
| `git-sentry push [args]` | Run all 4 agents, push only if passed |
| `git-sentry push --force` | Bypass AI review and push directly |
| `git-sentry install` | Install git hooks (pre-push blocks a failing push; the commit hook only reports) |
| `git-sentry uninstall` | Remove hooks (restores backups) |
| `git-sentry status` | Show Ollama status, config, recent review stats |
| `git-sentry dashboard` | Open the dashboard URL (the dashboard must already be running) |

The hooks run the copy of the CLI that installed them (the Node and script paths are written into each hook). If you move or delete that copy, run `git-sentry install` again.

### Example output

An illustration of the terminal layout, not a captured run; the counts and timing are made up.

```bash
$ git-sentry add src/demo-vuln.ts

Reviewing 1 staged files with qwen2.5-coder:14b...

┌─ git-sentry add ──────────────────────────────────────┐
│  Branch: demo/security-audit                          │
├─ Agents ──────────────────────────────────────────────┤
│  [+] Code Reviewer        ██████████████████████ 100% │
│  [+] Security Scanner     ██████████████████████ 100% │
├─ Findings ────────────────────────────────────────────┤
│  X src/demo-vuln.ts:9   SQL injection (template lit)  │
│  X src/demo-vuln.ts:6   Hardcoded password detected   │
│  X src/demo-vuln.ts:21  innerHTML XSS vulnerability   │
│  ! src/demo-vuln.ts:5   Hardcoded API key             │
├────────────────────────────────────────────────────────┤
│  12 critical  5 warning  18.4s | Score: 0/10 BLOCKED  │
└────────────────────────────────────────────────────────┘
```

---

## Web Dashboard

Dashboard built with **Next.js 16**, **React 19**, **Tailwind CSS 4**.

| Page | Description |
|------|-------------|
| **Overview** | Stats, local model performance analytics, CI/CD pipeline status, activity charts, top finding categories |
| **Live Review** | Real-time agent pipeline with animated progress, findings stream, architecture info |
| **History** | All past reviews with expandable detail — agent scores, file chips, findings by severity |
| **Guide** | Usage guide, CI/CD integration, agent docs, demo playbook |

The sidebar shows whether Ollama answers at `http://localhost:11434`. The dashboard connects via **WebSocket** (port 3301) to the CLI. When you run `git-sentry push`, the dashboard shows real-time agent progress and findings streaming in.

```bash
cd dashboard && npm run dev    # http://localhost:3300
```

---

## Complexity markers

| Signal | Weight |
|--------|--------|
| Auth/session, cryptography, payment code | +3 each |
| Database, `Promise.race`/`allSettled`/`any` and generators, concurrency, retry, complex conditionals, recursion | +2 each |
| Security-sensitive file path | +2 |
| Diff over 50 / 100 lines | +1 / +2 |
| Cross-directory import | +1 |

Files scoring 3 or more are marked.

---

## CI

- `ci.yml`: build, typecheck and the CLI tests (diff parsing, static scanner, gatekeeper, hooks, push, CI selection) on every push and pull request.
- `ci-agent.yml` (pull requests): Claude review when the `ANTHROPIC_API_KEY` repository secret is set; regex secret scan and `npm audit` (advisory); a test job that only runs a suite if a Vitest or Jest config exists at the root.

---

## Configuration

Defaults are in `cli/src/types.ts` (`DEFAULT_CONFIG`); no config file is read.

| Setting | Default |
|---------|---------|
| `ollamaUrl` | `http://localhost:11434` |
| `ollamaModel` | `qwen2.5-coder:14b` |
| `scoreThreshold` | `6` |
| `dashboardPort` | `3300` |
| `wsPort` | `3301` |

---

## Tech Stack

- CLI: TypeScript 6, Commander 15, simple-git 4, chalk 6, Zod 4, built with tsup 9
- Local model: Ollama (`qwen2.5-coder:14b` by default); CI model: Claude Sonnet
- Storage: SQLite (better-sqlite3 13); live updates over `ws`
- Dashboard: Next.js 16, React 19, Tailwind CSS 4
- npm workspaces

---

## Project Structure

```
git-sentry/
├── cli/                          # CLI tool
│   └── src/
│       ├── cli.ts                # Entry point, command routing
│       ├── orchestrator.ts       # Agent orchestration (Promise.all fan-out)
│       ├── git.ts                # Git operations (simple-git)
│       ├── types.ts              # Zod schemas + shared types
│       ├── agents/
│       │   ├── base.ts           # Abstract BaseAgent (LLM + progress)
│       │   ├── reviewer.ts       # Code Reviewer Agent
│       │   ├── security.ts       # Security Scanner (dual-phase)
│       │   ├── test-gap.ts       # Test Gap Analyzer
│       │   ├── gatekeeper.ts     # Deploy Gatekeeper (zero-tolerance)
│       │   └── complexity.ts     # Complexity Analyzer (markers.json)
│       ├── llm/
│       │   ├── ollama.ts         # Ollama client (local)
│       │   └── claude.ts         # Claude client (cloud)
│       ├── store/db.ts           # SQLite review storage
│       ├── server/ws.ts          # WebSocket server
│       └── ui/terminal.ts        # Terminal progress UI
├── dashboard/                    # Next.js web dashboard
│   ├── app/
│   │   ├── page.tsx              # Overview + analytics
│   │   ├── live/page.tsx         # Real-time agent pipeline
│   │   ├── reviews/page.tsx      # Review history
│   │   └── guide/                # Usage guide, CI/CD, demo playbook
│   ├── components/               # Score badges, review cards, feeds
│   └── lib/                      # Types, hooks, SQLite reader
├── scripts/
│   └── seed-db.ts                # Example review data (`npm run seed`)
├── docs/
│   ├── architecture.md           # System architecture
│   ├── agents.md                 # Agent design patterns
│   ├── interview-guide.md        # Interview talking points
│   └── screenshots/              # Dashboard screenshots
├── .github/workflows/
│   ├── ci.yml                    # Build, typecheck, tests
│   └── ci-agent.yml              # Pull request review with Claude
└── README.md
```

---

## How It Works (Technical Deep Dive)

### 1. Agent Orchestration
Each agent extends `BaseAgent` with a standardized `review(files, diff)` interface. The orchestrator runs agents in parallel using `Promise.all()`, broadcasting progress via WebSocket to the dashboard.

### 2. Structured LLM Prompts
Prompts force the model to output findings in a parseable format:
```
SEVERITY|filepath:line|description|suggestion
```
The `parseFindings()` method extracts these with a regex, so there is no JSON to parse. Lines that do not match the format are dropped. The model can still report a finding that is wrong.

### 3. When Ollama is unavailable
`add` stages the files and `push` pushes them, both without any review, including the regex checks.

---

## License

[MIT](LICENSE)

## Author

**Deepak Singh Kandari** — [github.com/aptsalt](https://github.com/aptsalt)
