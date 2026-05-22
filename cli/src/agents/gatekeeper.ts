import { BaseAgent } from "./base.js";
import type { OllamaClient } from "../llm/ollama.js";
import type { DiffFile, Finding, ReviewResult, SentryConfig } from "../types.js";

export class DeployGatekeeperAgent extends BaseAgent {
  name = "Deploy Gatekeeper";
  description = "Aggregates agent scores and decides if push should proceed";
  private threshold: number;

  constructor(llm: OllamaClient, config: SentryConfig) {
    super(llm);
    this.threshold = config.scoreThreshold;
  }

  async review(_files: DiffFile[], _fullDiff: string): Promise<ReviewResult> {
    // Gatekeeper doesn't run on its own — it aggregates results
    return {
      agent: this.name,
      score: 10,
      findings: [],
      summary: "Gatekeeper evaluates aggregated results",
      durationMs: 0,
    };
  }

  evaluate(results: ReviewResult[]): {
    passed: boolean;
    overallScore: number;
    summary: string;
    findings: Finding[];
  } {
    const scores = results.map((r) => r.score);
    const overallScore =
      Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) /
      10;

    const allFindings = results.flatMap((r) => r.findings);
    const criticalCount = allFindings.filter(
      (f) => f.severity === "critical"
    ).length;
    const warningCount = allFindings.filter(
      (f) => f.severity === "warning"
    ).length;

    // Block if: score below threshold OR any critical findings
    const passed = overallScore >= this.threshold && criticalCount === 0;

    const status = passed ? "PASS" : "BLOCK";
    const summary = [
      `${status} — Score: ${overallScore}/10 (threshold: ${this.threshold})`,
      `Critical: ${criticalCount} | Warnings: ${warningCount} | Info: ${allFindings.length - criticalCount - warningCount}`,
      ...results.map((r) => `  ${r.agent}: ${r.score}/10 — ${r.summary}`),
    ].join("\n");

    return { passed, overallScore, summary, findings: allFindings };
  }
}
