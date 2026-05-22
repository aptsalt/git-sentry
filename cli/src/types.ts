import { z } from "zod";

export const SeveritySchema = z.enum(["critical", "warning", "info"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const FindingSchema = z.object({
  file: z.string(),
  line: z.number().optional(),
  severity: SeveritySchema,
  message: z.string(),
  suggestion: z.string().optional(),
  agent: z.string(),
});
export type Finding = z.infer<typeof FindingSchema>;

export const ReviewResultSchema = z.object({
  agent: z.string(),
  score: z.number().min(0).max(10),
  findings: z.array(FindingSchema),
  summary: z.string(),
  durationMs: z.number(),
});
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

export const ReviewSessionSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  branch: z.string(),
  command: z.enum(["add", "push"]),
  filesChanged: z.array(z.string()),
  results: z.array(ReviewResultSchema),
  overallScore: z.number(),
  passed: z.boolean(),
});
export type ReviewSession = z.infer<typeof ReviewSessionSchema>;

export interface AgentProgress {
  agent: string;
  status: "queued" | "running" | "done" | "error";
  progress: number; // 0-100
  currentFile?: string;
  findings: Finding[];
}

export interface DiffFile {
  path: string;
  additions: string;
  deletions: string;
  patch: string;
}

export interface SentryConfig {
  ollamaUrl: string;
  ollamaModel: string;
  claudeApiKey?: string;
  scoreThreshold: number;
  dashboardPort: number;
  wsPort: number;
  enableCloud: boolean;
  maxFileSize: number;
}

export const DEFAULT_CONFIG: SentryConfig = {
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "qwen2.5-coder:14b",
  scoreThreshold: 6,
  dashboardPort: 3300,
  wsPort: 3301,
  enableCloud: false,
  maxFileSize: 50000,
};
