export interface Finding {
  file: string;
  line?: number;
  severity: "critical" | "warning" | "info";
  message: string;
  suggestion?: string;
  agent: string;
}

export interface ReviewResult {
  agent: string;
  score: number;
  findings: Finding[];
  summary: string;
  durationMs: number;
}

export interface ReviewSession {
  id: string;
  timestamp: string;
  branch: string;
  command: "add" | "push";
  filesChanged: string[];
  results: ReviewResult[];
  overallScore: number;
  passed: boolean;
}

export interface AgentProgress {
  agent: string;
  status: "queued" | "running" | "done" | "error";
  progress: number;
  currentFile?: string;
  findings: Finding[];
}

export interface Stats {
  totalReviews: number;
  totalFindings: number;
  blocked: number;
  avgScore: number;
  topIssue: string;
}

export type WSEvent =
  | { type: "agent:progress"; data: AgentProgress }
  | { type: "agent:complete"; data: AgentProgress }
  | { type: "review:start"; data: { id: string; branch: string; files: string[] } }
  | { type: "review:complete"; data: ReviewSession }
  | { type: "finding"; data: Finding };
