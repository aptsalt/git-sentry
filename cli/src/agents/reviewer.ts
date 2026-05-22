import { BaseAgent } from "./base.js";
import type { DiffFile, ReviewResult } from "../types.js";

const SYSTEM_PROMPT = `You are a senior code reviewer. Analyze the git diff and report issues.

For each issue, output EXACTLY one line in this format:
SEVERITY|filepath:line|description|suggestion

Where SEVERITY is one of: CRITICAL, WARNING, INFO

Focus on:
- Logic errors and bugs
- Missing error handling at system boundaries
- Incorrect async/await usage
- Potential null/undefined access
- Poor naming or confusing code
- Performance issues (N+1 queries, unnecessary re-renders)
- Anti-patterns

If the code looks clean, output:
INFO|general|Code looks clean, no significant issues found

Do NOT output anything else — no explanations, no markdown, just the formatted lines.`;

export class CodeReviewerAgent extends BaseAgent {
  name = "Code Reviewer";
  description = "Reviews code for logic errors, bugs, and anti-patterns";

  async review(files: DiffFile[], fullDiff: string): Promise<ReviewResult> {
    const start = Date.now();

    this.emitProgress({
      agent: this.name,
      status: "running",
      progress: 10,
      findings: [],
    });

    const allFindings = [];
    const totalFiles = files.length;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Skip binary/config files
      if (this.shouldSkip(file.path)) continue;

      this.emitProgress({
        agent: this.name,
        status: "running",
        progress: Math.round(((i + 1) / totalFiles) * 90),
        currentFile: file.path,
        findings: allFindings,
      });

      const prompt = `Review this diff for ${file.path}:\n\n\`\`\`diff\n${file.patch.slice(0, 3000)}\n\`\`\``;

      try {
        const response = await this.llm.generate(prompt, SYSTEM_PROMPT);
        const findings = this.parseFindings(response, this.name);
        allFindings.push(...findings);
      } catch {
        // LLM error — skip this file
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
      summary: `Reviewed ${files.length} files. Found ${allFindings.length} issues.`,
      durationMs: Date.now() - start,
    };
  }

  private shouldSkip(path: string): boolean {
    const skipPatterns = [
      /\.lock$/,
      /package-lock\.json/,
      /\.min\./,
      /\.map$/,
      /\.svg$/,
      /\.png$/,
      /\.jpg$/,
      /\.ico$/,
      /\.woff/,
    ];
    return skipPatterns.some((p) => p.test(path));
  }
}
