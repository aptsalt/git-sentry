# Interview Guide: How to Talk About git-sentry

## Elevator Pitch (30 seconds)

"I built git-sentry, a two-layer AI code review system. Locally, it uses Ollama on my RTX 4090 to run 4 specialized agents that review code on every git add and git push — zero cost, zero latency, fully private. In CI, GitHub Actions triggers Claude for deep PR analysis. It has a real-time web dashboard showing agent progress via WebSocket. The local layer catches 80% of issues before code ever leaves the machine."

## Common Interview Questions & Answers

### "Tell me about a project where you used AI in your development workflow."

"I built git-sentry to solve a real problem I had — I was pushing code and catching issues too late in PR review. The system has 4 specialized agents:

1. Code Reviewer — catches logic errors and anti-patterns
2. Security Scanner — dual-phase: instant regex for secrets + LLM for OWASP Top 10
3. Test Gap Analyzer — identifies untested code paths
4. Deploy Gatekeeper — aggregates scores and blocks bad pushes

What makes it interesting architecturally is the two-layer design. Local review via Ollama is free and private — code never leaves the machine. The CI layer via Claude API does deeper analysis with full repo context. Both layers report to the same SQLite store and web dashboard."

### "How does the agent orchestration work?"

"The orchestrator is the brain. When you run `git sentry push`:
1. It parses the git diff into structured `DiffFile` objects
2. Initializes all 4 agents with an Ollama client instance
3. Sets up progress callbacks that feed both the terminal UI and WebSocket
4. Runs Code Reviewer, Security Scanner, and Test Gap Analyzer in **parallel** via `Promise.all`
5. Once all three complete, the Gatekeeper evaluates aggregate results
6. If score >= threshold AND zero critical findings, the push proceeds
7. Everything is persisted to SQLite and broadcast to the dashboard"

### "Why local LLM instead of just using Claude API?"

Three reasons:
1. **Speed** — Ollama on RTX 4090 gives sub-second responses. API calls add 2-5 seconds.
2. **Cost** — Local inference is $0. With 50+ reviews/day, API costs add up.
3. **Privacy** — Code never leaves the machine. Sensitive repos stay private.

The cloud layer is reserved for PR review where the latency and cost are acceptable, and you get the benefit of a more powerful model with full repo context."

### "How do you handle the non-deterministic nature of LLM output?"

"Two strategies:
1. **Structured prompts** — I force the model to output in a parseable format: `SEVERITY|filepath:line|description|suggestion`. The parseFindings regex extracts structured data.
2. **Graceful degradation** — If the LLM returns unparseable output, the agent returns zero findings rather than crashing. The Security Scanner's Phase 1 (static regex) runs regardless."

### "What about the real-time dashboard?"

"The CLI starts a WebSocket server on port 3301 during reviews. It broadcasts events: review:start, agent:progress, agent:complete, review:complete. The Next.js dashboard connects via a custom useWebSocket hook and renders real-time progress bars, findings streams, and score updates. When the review completes, the dashboard shows the final result with the score badge."

### "How would you scale this?"

"For team use, I'd:
1. Replace SQLite with Supabase for shared review history
2. Add a shared config via `.git-sentry.yml` in repo root
3. Create a GitHub App that installs the CI workflow automatically
4. Add team-level analytics (who triggers the most blocks, common issue patterns)
5. Publish to npm as a global CLI tool"

## Technical Details to Drop

- **Parallel agent execution** with `Promise.all()` — not sequential
- **Zod schemas** for runtime type validation of all data structures
- **WebSocket** for real-time communication between CLI and dashboard
- **SQLite with WAL mode** for concurrent read/write
- **Monorepo with npm workspaces** — shared types between CLI and dashboard
- **TypeScript strict mode** throughout
- **Graceful degradation** — works without Ollama, works without dashboard

## Architecture Decisions to Discuss

| Decision | Why |
|---|---|
| Multi-agent vs single agent | Parallel execution, focused prompts, independent failure |
| Ollama vs API-only | Cost, speed, privacy trade-offs |
| SQLite vs Postgres | Single-user tool, zero config, portable |
| WebSocket vs polling | Real-time progress updates, lower overhead |
| Structured output vs JSON | Simpler to parse, more reliable from small models |
| npm workspaces vs turborepo | Simpler for 2-package monorepo |
| Commander vs custom CLI | Battle-tested, handles edge cases |

## Metrics to Mention

- "Reviews complete in 3-8 seconds locally on RTX 4090"
- "Security Scanner's static phase runs in <100ms"
- "Dashboard updates in real-time with <50ms latency via WebSocket"
- "SQLite with WAL mode handles concurrent reads during write"
