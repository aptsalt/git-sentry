import type { ReviewSession, Stats } from "./types";

export const mockStats: Stats = {
  totalReviews: 47,
  totalFindings: 23,
  blocked: 3,
  avgScore: 8.2,
  topIssue: "missing tests",
};

export const mockReviews: ReviewSession[] = [
  {
    id: "rev_01",
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    branch: "feat/payments",
    command: "push",
    filesChanged: ["src/payments/stripe.ts", "src/payments/webhook.ts", "src/lib/utils.ts"],
    results: [
      {
        agent: "Code Reviewer",
        score: 8.5,
        findings: [
          { file: "src/payments/stripe.ts", line: 45, severity: "warning", message: "Missing error handling on createPaymentIntent", agent: "Code Reviewer" },
        ],
        summary: "Reviewed 3 files. Found 1 issue.",
        durationMs: 3200,
      },
      {
        agent: "Security Scanner",
        score: 9.0,
        findings: [],
        summary: "Scanned 3 files. No security issues.",
        durationMs: 2100,
      },
      {
        agent: "Test Gap Analyzer",
        score: 7.0,
        findings: [
          { file: "src/payments/webhook.ts", severity: "warning", message: "No test file for webhook handler", suggestion: "Add webhook.test.ts", agent: "Test Gap Analyzer" },
        ],
        summary: "2 source files, 0 test files. Found 1 gap.",
        durationMs: 2800,
      },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 8.5,
    passed: true,
  },
  {
    id: "rev_02",
    timestamp: new Date(Date.now() - 5 * 3600000).toISOString(),
    branch: "fix/auth-bug",
    command: "push",
    filesChanged: ["src/auth/login.ts"],
    results: [
      { agent: "Code Reviewer", score: 9.0, findings: [], summary: "Clean code.", durationMs: 1500 },
      { agent: "Security Scanner", score: 9.5, findings: [], summary: "No issues.", durationMs: 1200 },
      { agent: "Test Gap Analyzer", score: 8.0, findings: [], summary: "Tests updated.", durationMs: 1000 },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 9.1,
    passed: true,
  },
  {
    id: "rev_03",
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    branch: "feat/admin-panel",
    command: "push",
    filesChanged: ["src/admin/users.ts", "src/admin/api.ts", "src/db/queries.ts"],
    results: [
      {
        agent: "Code Reviewer",
        score: 5.0,
        findings: [
          { file: "src/db/queries.ts", line: 23, severity: "critical", message: "SQL injection via string concatenation", suggestion: "Use parameterized queries", agent: "Code Reviewer" },
          { file: "src/admin/api.ts", line: 15, severity: "critical", message: "No authentication check on admin endpoint", agent: "Code Reviewer" },
        ],
        summary: "Reviewed 3 files. Found 2 critical issues.",
        durationMs: 4500,
      },
      {
        agent: "Security Scanner",
        score: 3.0,
        findings: [
          { file: "src/db/queries.ts", line: 23, severity: "critical", message: "SQL injection vulnerability", agent: "Security Scanner" },
          { file: "src/admin/api.ts", line: 8, severity: "critical", message: "Hardcoded admin password", suggestion: "Move to env variable", agent: "Security Scanner" },
        ],
        summary: "2 critical security issues.",
        durationMs: 3200,
      },
      {
        agent: "Test Gap Analyzer",
        score: 4.0,
        findings: [
          { file: "src/admin/users.ts", severity: "warning", message: "0% test coverage on admin module", agent: "Test Gap Analyzer" },
        ],
        summary: "No tests for admin module.",
        durationMs: 2000,
      },
      { agent: "Deploy Gatekeeper", score: 0, findings: [], summary: "Push blocked", durationMs: 0 },
    ],
    overallScore: 4.2,
    passed: false,
  },
  {
    id: "rev_04",
    timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
    branch: "feat/dashboard",
    command: "add",
    filesChanged: ["src/components/chart.tsx", "src/components/card.tsx"],
    results: [
      { agent: "Code Reviewer", score: 9.5, findings: [], summary: "Clean components.", durationMs: 1800 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No issues.", durationMs: 900 },
    ],
    overallScore: 9.8,
    passed: true,
  },
];

export const mockWeeklyActivity = [
  { date: "Mon", count: 8 },
  { date: "Tue", count: 12 },
  { date: "Wed", count: 6 },
  { date: "Thu", count: 9 },
  { date: "Fri", count: 15 },
  { date: "Sat", count: 3 },
  { date: "Sun", count: 2 },
];
