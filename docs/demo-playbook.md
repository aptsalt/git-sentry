# git-sentry Interview Demo Playbook

## Pre-Interview Setup (5 min before)

```bash
# Terminal 1: playground repo
cd ~/brainrot-index

# Terminal 2: dashboard
cd ~/git-sentry/dashboard && npm run dev

# Browser tabs open:
# Tab 1: http://localhost:3300           (Overview)
# Tab 2: http://localhost:3300/reviews   (History)
# Tab 3: http://localhost:3300/guide/smart-ci (Smart CI)

# Verify Ollama
git-sentry status
```

### Pre-create the demo files

```bash
# Vulnerability file (DO NOT commit beforehand)
cat > ~/brainrot-index/src/demo-vuln.ts << 'EOF'
import { db } from "./lib/db";
const API_KEY = "sk-proj-abc123def456ghi789jkl012mno345pqr678stu901";
export async function getUser(id: string) {
  return db.query(`SELECT * FROM users WHERE id = '${id}'`);
}
export function render(input: string) {
  document.getElementById("app")!.innerHTML = input;
}
export function runCmd(cmd: string) {
  require("child_process").execSync(`ls ${cmd}`);
}
EOF
```

## Demo Script (8-10 min)

### Act 1: The Problem (30 seconds)

> "Every team has this problem. Code gets pushed, PR review happens hours later, and security issues slip through to production. I built git-sentry to solve this — AI reviews your code the moment you stage it. Locally, with no API fees."

### Act 2: Live `git sentry add` (2 min)

```bash
cd ~/brainrot-index
git-sentry add src/demo-vuln.ts
```

**What the interviewer sees:**
- Terminal progress bars animating
- Agents scanning in real-time
- Findings appearing: SQL injection, hardcoded API key, XSS, command injection
- A low final score (`add` reports it; it blocks nothing)

**Talking points while it runs:**
> "Two agents run in parallel — Code Reviewer checks logic, Security Scanner runs dual-phase detection: instant regex for known patterns like API keys, then LLM analysis for context-dependent vulnerabilities."

After results show:
> "Critical findings before anything is committed. No API fees — Ollama runs on my RTX 4090 locally. The code never left my machine."

### Act 3: Dashboard Tour (1.5 min)

Switch to browser, show **Overview**:
> "Every review is persisted to SQLite. The dashboard reads from the real database — these are actual reviews from my development workflow."

Point out: score ring, stats bar, activity chart, review history with varied branches.

Click **History**, expand the vulnerability review:
> "Each review shows agent-by-agent scores, files changed with findings highlighted, and specific file:line references with fix suggestions."

Scroll to show a BLOCKED review (red) vs PASSED reviews (green).

### Act 4: The Fix + `git sentry push` (2 min)

```bash
rm src/demo-vuln.ts
git-sentry push    # will review clean existing code
```

> "Push triggers all 4 agents: Code Reviewer, Security Scanner, Test Gap Analyzer, and Deploy Gatekeeper. They run in parallel with Promise.all. The Gatekeeper has a zero-tolerance rule — even one critical finding blocks the push, regardless of the overall score."

### Act 5: Smart Token Optimization (2 min)

Open **Smart Token Optimization** page in dashboard:

> "Here's where it gets interesting for CI/CD. The local model is good but small — 14B parameters. In GitHub Actions, a rule-based Complexity Analyzer scores every changed file. Auth code, payment logic, crypto and large diffs get flagged in a markers.json file."

Point to the flow diagram:
> "Claude reviews only the flagged files, or the whole diff if none are flagged. The other files are not reviewed by a model in CI. I have not measured what this saves."

### Act 6: CI/CD Pipeline (1 min)

Open **CI/CD Integration** page:

> "Three parallel GitHub Actions jobs: Claude AI review posts as a PR comment, secret scanning with regex patterns, and automated test coverage. The AI review runs in 'smart mode' when the classifier flags files, and sends Claude only those."

### Act 7: Close (30 seconds)

> "Two layers: a local review with no API fees, then a cloud review of the pull request. Four specialized agents, real-time dashboard, smart token routing. TypeScript, Ollama, Next.js, SQLite, GitHub Actions, Claude API."

## If They Ask...

| Question | Answer + Show |
|---|---|
| "How does scoring work?" | Open /guide/agents. Each agent starts at 10, -2/critical, -1/warning, -0.3/info. Zero-tolerance: 1 critical = blocked. |
| "How do agents communicate?" | They don't. Fan-out/fan-in pattern. Orchestrator runs them in parallel, Gatekeeper aggregates. Independent failure. |
| "Show me the code" | Open cli/src/orchestrator.ts — the Promise.all pattern. Open cli/src/agents/security.ts — dual-phase detection. |
| "What about false positives?" | Score threshold is configurable (default 6). --force bypasses. The dual-phase approach reduces FPs. |
| "What if Ollama is down?" | Files stage and push normally, without any review. |
| "How would you scale this?" | Replace SQLite with Supabase. Shared team config via .git-sentry.yml. GitHub App for auto-install. Team analytics dashboard. |
| "Why not just use Copilot?" | Copilot is a coding assistant. git-sentry is a review gate. It runs automatically, blocks bad pushes, scores code quality, and integrates into CI/CD. Different layer. |
| "Cost at scale?" | Local: no API fees. CI cost depends on diff size and Claude pricing; not measured. |

## Cleanup After Demo

```bash
cd ~/brainrot-index
rm -f src/demo-vuln.ts
git checkout -- .
```
