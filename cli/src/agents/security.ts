import { BaseAgent } from "./base.js";
import { changedLines } from "../git.js";
import type { DiffFile, Finding, ReviewResult } from "../types.js";

const SYSTEM_PROMPT = `You are a security auditor. Analyze the git diff for security vulnerabilities.

For each issue, output EXACTLY one line in this format:
SEVERITY|filepath:line|description|suggestion

Where SEVERITY is one of: CRITICAL, WARNING, INFO

Focus on OWASP Top 10:
- SQL Injection (string concatenation in queries)
- XSS (unsanitized user input in HTML/JSX)
- Command Injection (exec, spawn with user input)
- Path Traversal (user input in file paths)
- Hardcoded secrets (API keys, passwords, tokens)
- Insecure crypto (MD5, SHA1 for passwords)
- Missing authentication/authorization checks
- SSRF (user-controlled URLs in fetch/axios)
- Insecure deserialization
- Exposed sensitive data in logs

If no security issues found, output:
INFO|general|No security vulnerabilities detected

Do NOT output anything else — no explanations, no markdown, just the formatted lines.`;

// Static patterns checked without LLM for speed
const SECRET_PATTERNS = [
  { pattern: /(?:api[_-]?key|apikey)\s*[:=]\s*["'][A-Za-z0-9]{20,}["']/i, msg: "Hardcoded API key detected" },
  { pattern: /(?:password|passwd|pwd)\s*[:=]\s*["'][^"']+["']/i, msg: "Hardcoded password detected" },
  { pattern: /(?:secret|token)\s*[:=]\s*["'][A-Za-z0-9]{16,}["']/i, msg: "Hardcoded secret/token detected" },
  { pattern: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, msg: "Private key detected" },
  { pattern: /sk-[A-Za-z0-9]{32,}/, msg: "OpenAI API key detected" },
  { pattern: /ghp_[A-Za-z0-9]{36}/, msg: "GitHub personal access token detected" },
  { pattern: /AKIA[0-9A-Z]{16}/, msg: "AWS access key detected" },
];

const VULN_PATTERNS = [
  { pattern: /eval\s*\(/, msg: "eval() usage — potential code injection", severity: "critical" as const },
  { pattern: /innerHTML\s*=/, msg: "innerHTML assignment — potential XSS", severity: "warning" as const },
  { pattern: /dangerouslySetInnerHTML/, msg: "dangerouslySetInnerHTML — ensure input is sanitized", severity: "warning" as const },
  { pattern: /exec\s*\(\s*[`"'].*\$\{/, msg: "Command injection — template literal in exec()", severity: "critical" as const },
  { pattern: /\.query\s*\(\s*[`"'].*\$\{/, msg: "SQL injection — template literal in query()", severity: "critical" as const },
];

export class SecurityScannerAgent extends BaseAgent {
  name = "Security Scanner";
  description = "Scans for secrets, vulnerabilities, and OWASP Top 10 issues";

  async review(files: DiffFile[], fullDiff: string): Promise<ReviewResult> {
    const start = Date.now();
    const allFindings: Finding[] = [];

    this.emitProgress({
      agent: this.name,
      status: "running",
      progress: 10,
      findings: [],
    });

    // Phase 1: Static pattern matching (fast, no LLM needed)
    for (const file of files) {
      for (const { type, line: lineNumber, text } of changedLines(file.patch)) {
        if (type !== "add") continue;

        for (const { pattern, msg } of SECRET_PATTERNS) {
          if (pattern.test(text)) {
            allFindings.push({
              file: file.path,
              line: lineNumber,
              severity: "critical",
              message: msg,
              suggestion: "Move to environment variable or secrets manager",
              agent: this.name,
            });
          }
        }

        for (const { pattern, msg, severity } of VULN_PATTERNS) {
          if (pattern.test(text)) {
            allFindings.push({
              file: file.path,
              line: lineNumber,
              severity,
              message: msg,
              agent: this.name,
            });
          }
        }
      }
    }

    this.emitProgress({
      agent: this.name,
      status: "running",
      progress: 50,
      findings: allFindings,
    });

    // Phase 2: LLM deep analysis (slower, catches context-dependent issues)
    const codeFiles = files.filter(
      (f) => !f.path.match(/\.(lock|json|md|txt|svg|png|jpg)$/)
    );

    if (codeFiles.length > 0) {
      const combinedDiff = codeFiles
        .map((f) => `--- ${f.path} ---\n${f.patch}`)
        .join("\n\n")
        .slice(0, 6000);

      try {
        const response = await this.llm.generate(
          `Analyze this diff for security vulnerabilities:\n\n${combinedDiff}`,
          SYSTEM_PROMPT
        );
        const llmFindings = this.parseFindings(response, this.name);
        allFindings.push(...llmFindings);
      } catch {
        // LLM unavailable — static analysis results still valid
      }
    }

    const score = this.calculateScore(allFindings);

    this.emitProgress({
      agent: this.name,
      status: "done",
      progress: 100,
      findings: allFindings,
    });

    return {
      agent: this.name,
      score,
      findings: allFindings,
      summary: `Scanned ${files.length} files. Found ${allFindings.length} security issues.`,
      durationMs: Date.now() - start,
    };
  }
}
