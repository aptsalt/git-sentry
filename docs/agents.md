# Agent Deep Dive

## Agent Design Pattern

git-sentry uses a multi-agent architecture where each agent is a specialized reviewer with a specific focus area. This is modeled after how human code review works in engineering teams:
- One reviewer checks logic
- Security team checks for vulnerabilities
- QA checks test coverage
- Team lead makes the final call

### Why Multi-Agent vs Single-Agent?

| Single Agent | Multi-Agent (git-sentry) |
|---|---|
| One prompt tries to do everything | Each agent has a focused system prompt |
| Output quality degrades with scope | Each agent excels at its specialty |
| Can't parallelize | Agents run concurrently |
| Hard to score dimensions separately | Each dimension has its own score |
| Single point of failure | Agents fail independently |

## Code Reviewer Agent

**Focus:** Logic errors, bugs, anti-patterns, performance

**System Prompt Strategy:**
- Instructs the model to focus on logic, not style
- Requests structured output format
- Lists specific categories to check
- Skips binary/config files

**Scoring:**
- Starts at 10
- -2 per critical finding
- -1 per warning
- -0.3 per info

**What it catches:**
- Null/undefined access patterns
- Incorrect async/await usage
- N+1 query patterns
- Missing error handling at boundaries
- Confusing or misleading variable names

## Security Scanner Agent

**Focus:** OWASP Top 10, secrets, vulnerabilities

**Dual-Phase Architecture:**

Phase 1 runs **without the LLM** (instant, deterministic):
```typescript
// Static regex patterns
const SECRET_PATTERNS = [
  /(?:api[_-]?key|apikey)\s*[:=]\s*["'][A-Za-z0-9]{20,}["']/i,
  /sk-[A-Za-z0-9]{32,}/,  // OpenAI
  /ghp_[A-Za-z0-9]{36}/,  // GitHub PAT
  /AKIA[0-9A-Z]{16}/,     // AWS
  /-----BEGIN.*PRIVATE KEY-----/,
];

const VULN_PATTERNS = [
  { pattern: /eval\s*\(/, msg: "eval() — code injection" },
  { pattern: /innerHTML\s*=/, msg: "XSS via innerHTML" },
  { pattern: /\.query\s*\(\s*[`"'].*\$\{/, msg: "SQL injection" },
];
```

Phase 2 runs the **LLM for context-dependent analysis**:
- Auth/authz gaps that regex can't catch
- Business logic security issues
- SSRF patterns with user-controlled URLs
- Insecure deserialization

**Why dual-phase?**
- Phase 1 flags known patterns without the model
- Phase 2 catches subtle, context-dependent issues
- If Ollama is down, the CLI skips the whole review, Phase 1 included

## Test Gap Analyzer Agent

**Focus:** Untested code paths, missing test files

**Strategy:**
1. Separate diff files into "source" and "test" files using patterns:
   - Source: `*.ts`, `*.tsx`, `*.js`, `*.jsx`
   - Test: `*.test.*`, `*.spec.*`, `__tests__/*`
2. Quick check: if source changed but no test changed, flag it
3. LLM analysis: identify specific untested code paths

**What it catches:**
- New functions without tests
- Changed business logic without regression tests
- Edge cases not covered (null, empty, boundary)
- API endpoints without integration tests

## Deploy Gatekeeper Agent

**Focus:** Final decision on pass/block

**Algorithm:**
```typescript
evaluate(results: ReviewResult[]) {
  const overallScore = average(results.map(r => r.score));
  const criticalCount = countFindings(results, 'critical');

  // Block if EITHER condition:
  const passed = overallScore >= threshold && criticalCount === 0;

  return { passed, overallScore, summary };
}
```

**Key rule:** Even one critical finding blocks the push, regardless of overall score. This prevents a high code quality score from masking a security vulnerability.

## Adding Custom Agents

To create a new agent:

```typescript
import { BaseAgent } from "./base.js";
import type { DiffFile, ReviewResult } from "../types.js";

export class MyCustomAgent extends BaseAgent {
  name = "My Agent";
  description = "What it does";

  async review(files: DiffFile[], fullDiff: string): Promise<ReviewResult> {
    const start = Date.now();

    // Your review logic here
    const response = await this.llm.generate(prompt, systemPrompt);
    const findings = this.parseFindings(response, this.name);
    const score = this.calculateScore(findings);

    return {
      agent: this.name,
      score,
      findings,
      summary: "...",
      durationMs: Date.now() - start,
    };
  }
}
```

Then register it in `orchestrator.ts`.
