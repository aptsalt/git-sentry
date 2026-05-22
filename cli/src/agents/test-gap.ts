import { BaseAgent } from "./base.js";
import type { DiffFile, ReviewResult } from "../types.js";

const SYSTEM_PROMPT = `You are a test coverage analyzer. Analyze the diff and identify code that lacks test coverage.

For each issue, output EXACTLY one line in this format:
SEVERITY|filepath:line|description|suggestion

Where SEVERITY is one of: CRITICAL, WARNING, INFO

Focus on:
- New functions/methods without corresponding tests
- Changed business logic that should be regression-tested
- Edge cases not covered (null, empty, boundary values)
- Error paths without test coverage
- API endpoints without integration tests

CRITICAL = core business logic untested
WARNING = utility/helper function untested
INFO = suggestion for additional test coverage

If all changes appear well-tested, output:
INFO|general|Changes appear to have adequate test coverage

Do NOT output anything else — no explanations, no markdown, just the formatted lines.`;

export class TestGapAnalyzerAgent extends BaseAgent {
  name = "Test Gap Analyzer";
  description = "Detects untested code paths and suggests test cases";

  async review(files: DiffFile[], fullDiff: string): Promise<ReviewResult> {
    const start = Date.now();

    this.emitProgress({
      agent: this.name,
      status: "running",
      progress: 10,
      findings: [],
    });

    // Separate source files and test files
    const sourceFiles = files.filter(
      (f) =>
        !f.path.match(/\.(test|spec|e2e)\.(ts|tsx|js|jsx)$/) &&
        !f.path.includes("__tests__") &&
        f.path.match(/\.(ts|tsx|js|jsx)$/)
    );

    const testFiles = files.filter(
      (f) =>
        f.path.match(/\.(test|spec|e2e)\.(ts|tsx|js|jsx)$/) ||
        f.path.includes("__tests__")
    );

    this.emitProgress({
      agent: this.name,
      status: "running",
      progress: 30,
      findings: [],
    });

    // Quick check: if source files changed but no test files changed, flag it
    const quickFindings = [];
    if (sourceFiles.length > 0 && testFiles.length === 0) {
      for (const file of sourceFiles) {
        quickFindings.push({
          file: file.path,
          severity: "warning" as const,
          message: `Source file changed but no corresponding test file was modified`,
          suggestion: `Add tests in ${file.path.replace(/\.(ts|tsx|js|jsx)$/, ".test.$1")}`,
          agent: this.name,
        });
      }
    }

    // LLM analysis for deeper coverage gaps
    if (sourceFiles.length > 0) {
      const combinedDiff = sourceFiles
        .map((f) => `--- ${f.path} ---\n${f.patch}`)
        .join("\n\n")
        .slice(0, 5000);

      const testContext =
        testFiles.length > 0
          ? `\n\nExisting test changes:\n${testFiles.map((f) => `--- ${f.path} ---\n${f.patch}`).join("\n\n").slice(0, 2000)}`
          : "\n\nNo test files were modified in this diff.";

      try {
        const response = await this.llm.generate(
          `Analyze test coverage gaps:\n\nSource changes:\n${combinedDiff}${testContext}`,
          SYSTEM_PROMPT
        );
        const llmFindings = this.parseFindings(response, this.name);
        quickFindings.push(...llmFindings);
      } catch {
        // LLM unavailable — static findings still valid
      }
    }

    this.emitProgress({
      agent: this.name,
      status: "done",
      progress: 100,
      findings: quickFindings,
    });

    const score = this.calculateScore(quickFindings);

    return {
      agent: this.name,
      score,
      findings: quickFindings,
      summary: `Analyzed ${sourceFiles.length} source files, ${testFiles.length} test files. Found ${quickFindings.length} coverage gaps.`,
      durationMs: Date.now() - start,
    };
  }
}
