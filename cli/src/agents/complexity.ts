import type { DiffFile, Finding, ReviewResult } from "../types.js";

export interface ComplexityMarker {
  file: string;
  reason: string;
  score: number; // 0-10, higher = more complex
  lines?: number[];
  functions?: string[];
}

export interface ReviewMarkers {
  timestamp: string;
  branch: string;
  commit: string;
  complexFiles: ComplexityMarker[];
  localFindings: Finding[];
  localScores: Record<string, number>;
  totalFiles: number;
  markedFiles: number;
  estimatedTokensSaved: number;
}

// Heuristics that detect complexity the local LLM might miss
const COMPLEXITY_SIGNALS = [
  // Multi-file coordination patterns
  { pattern: /import\s+.*from\s+["']\.\.\//, weight: 1, reason: "cross-module import" },
  // Auth/security-critical code
  { pattern: /(?:auth|permission|role|token|session|jwt|oauth)/i, weight: 3, reason: "auth-critical code" },
  // Complex async patterns
  { pattern: /Promise\.(?:race|allSettled|any)|async\s+\*|yield\s+/, weight: 2, reason: "complex async pattern" },
  // Database operations
  { pattern: /(?:transaction|rollback|migration|schema|JOIN|UNION)/i, weight: 2, reason: "database operation" },
  // Cryptography
  { pattern: /(?:encrypt|decrypt|cipher|hmac|pbkdf|argon|bcrypt)/i, weight: 3, reason: "cryptographic code" },
  // Rate limiting / concurrency
  { pattern: /(?:mutex|semaphore|throttle|debounce|queue|worker)/i, weight: 2, reason: "concurrency pattern" },
  // Error boundaries / retry logic
  { pattern: /(?:retry|backoff|circuit.?breaker|fallback)/i, weight: 2, reason: "resilience pattern" },
  // Payment / financial
  { pattern: /(?:payment|charge|refund|invoice|stripe|billing)/i, weight: 3, reason: "financial code" },
  // Complex conditionals (3+ conditions)
  { pattern: /if\s*\(.*&&.*&&|if\s*\(.*\|\|.*\|\|/, weight: 2, reason: "complex conditional" },
  // Recursive patterns
  { pattern: /function\s+(\w+)[\s\S]*?\1\s*\(/, weight: 2, reason: "recursive function" },
];

// Detect functions in the diff
const FUNCTION_PATTERN = /(?:export\s+)?(?:async\s+)?function\s+(\w+)|(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s+)?\(?/g;

export class ComplexityAnalyzer {
  analyze(files: DiffFile[], localResults: ReviewResult[]): ComplexityMarker[] {
    const markers: ComplexityMarker[] = [];

    for (const file of files) {
      if (this.shouldSkip(file.path)) continue;

      const marker = this.analyzeFile(file, localResults);
      if (marker && marker.score >= 3) {
        markers.push(marker);
      }
    }

    return markers;
  }

  private analyzeFile(file: DiffFile, localResults: ReviewResult[]): ComplexityMarker | null {
    const content = file.additions + "\n" + file.patch;
    let score = 0;
    const reasons: string[] = [];
    const functions: string[] = [];

    // 1. Check complexity signals in the added code
    for (const signal of COMPLEXITY_SIGNALS) {
      if (signal.pattern.test(content)) {
        score += signal.weight;
        reasons.push(signal.reason);
      }
    }

    // 2. Check if local agents had contradictory findings
    const fileFindings = localResults.flatMap((r) =>
      r.findings.filter((f) => f.file === file.path)
    );
    const agents = new Set(fileFindings.map((f) => f.agent));
    // If only 1 agent flagged it but another didn't, there might be ambiguity
    if (agents.size === 1 && fileFindings.length > 0) {
      score += 1;
      reasons.push("single-agent finding (needs cross-validation)");
    }

    // 3. Check if local agent found something but gave a vague message
    for (const finding of fileFindings) {
      if (
        finding.severity === "critical" &&
        (!finding.suggestion || finding.suggestion.length < 20)
      ) {
        score += 2;
        reasons.push("critical finding with vague suggestion (needs deeper analysis)");
      }
    }

    // 4. Large diffs — local models struggle with long context
    const diffLines = file.patch.split("\n").length;
    if (diffLines > 100) {
      score += 2;
      reasons.push(`large diff (${diffLines} lines)`);
    } else if (diffLines > 50) {
      score += 1;
      reasons.push(`medium diff (${diffLines} lines)`);
    }

    // 5. Extract function names from diff
    let match;
    const funcPattern = new RegExp(FUNCTION_PATTERN.source, "g");
    while ((match = funcPattern.exec(file.additions)) !== null) {
      const funcName = match[1] || match[2];
      if (funcName) functions.push(funcName);
    }

    // 6. File is in a security-sensitive path
    if (file.path.match(/(?:auth|security|middleware|crypto|payment|admin)/i)) {
      score += 2;
      reasons.push("security-sensitive path");
    }

    if (score < 3) return null;

    return {
      file: file.path,
      reason: reasons.join(", "),
      score: Math.min(score, 10),
      functions: functions.length > 0 ? functions : undefined,
    };
  }

  private shouldSkip(path: string): boolean {
    return /\.(lock|json|md|txt|svg|png|jpg|ico|woff|map|min\.)/.test(path);
  }

  generateMarkers(
    files: DiffFile[],
    localResults: ReviewResult[],
    branch: string,
    commit: string
  ): ReviewMarkers {
    const complexFiles = this.analyze(files, localResults);

    // Estimate tokens saved
    const totalChars = files.reduce((sum, f) => sum + f.patch.length, 0);
    const markedChars = files
      .filter((f) => complexFiles.some((c) => c.file === f.path))
      .reduce((sum, f) => sum + f.patch.length, 0);
    const skippedChars = totalChars - markedChars;
    const estimatedTokensSaved = Math.round(skippedChars / 4); // ~4 chars per token

    return {
      timestamp: new Date().toISOString(),
      branch,
      commit,
      complexFiles,
      localFindings: localResults.flatMap((r) => r.findings),
      localScores: Object.fromEntries(localResults.map((r) => [r.agent, r.score])),
      totalFiles: files.length,
      markedFiles: complexFiles.length,
      estimatedTokensSaved,
    };
  }
}
