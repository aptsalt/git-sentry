import type { DiffFile, Finding, ReviewResult, AgentProgress } from "../types.js";
import type { OllamaClient } from "../llm/ollama.js";

export abstract class BaseAgent {
  abstract name: string;
  abstract description: string;
  protected llm: OllamaClient;
  private onProgress?: (progress: AgentProgress) => void;

  constructor(llm: OllamaClient) {
    this.llm = llm;
  }

  setProgressCallback(cb: (progress: AgentProgress) => void): void {
    this.onProgress = cb;
  }

  protected emitProgress(progress: AgentProgress): void {
    this.onProgress?.(progress);
  }

  abstract review(files: DiffFile[], fullDiff: string): Promise<ReviewResult>;

  protected parseFindings(raw: string, agentName: string): Finding[] {
    const findings: Finding[] = [];

    // Parse structured output: SEVERITY|file:line|message|suggestion
    const lines = raw.split("\n").filter((l) => l.trim());
    for (const line of lines) {
      const match = line.match(
        /^(CRITICAL|WARNING|INFO)\|([^|]+?)(?::(\d+))?\|([^|]+?)(?:\|(.+))?$/
      );
      // The prompts ask for an "INFO|general|..." line when nothing is wrong, so it is not a finding
      const isAllClear = match?.[1] === "INFO" && match[2].trim() === "general";
      if (match && !isAllClear) {
        findings.push({
          file: match[2].trim(),
          line: match[3] ? parseInt(match[3], 10) : undefined,
          severity:
            match[1] === "CRITICAL"
              ? "critical"
              : match[1] === "WARNING"
                ? "warning"
                : "info",
          message: match[4].trim(),
          suggestion: match[5]?.trim(),
          agent: agentName,
        });
      }
    }

    return findings;
  }

  protected calculateScore(findings: Finding[]): number {
    let score = 10;
    for (const f of findings) {
      if (f.severity === "critical") score -= 2;
      else if (f.severity === "warning") score -= 1;
      else score -= 0.3;
    }
    return Math.max(0, Math.round(score * 10) / 10);
  }
}
