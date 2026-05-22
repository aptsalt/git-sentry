// Seed the SQLite DB with realistic, varied review data
import Database from "better-sqlite3";
import { join } from "path";
import { homedir } from "os";
import { mkdirSync, existsSync } from "fs";
import { randomUUID } from "crypto";

const DIR = join(homedir(), ".git-sentry");
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });

const db = new Database(join(DIR, "reviews.db"));
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    branch TEXT NOT NULL,
    command TEXT NOT NULL,
    files_changed TEXT NOT NULL,
    results TEXT NOT NULL,
    overall_score REAL NOT NULL,
    passed INTEGER NOT NULL
  );
`);

// Clear old data
db.exec("DELETE FROM reviews");

interface Finding {
  file: string;
  line?: number;
  severity: "critical" | "warning" | "info";
  message: string;
  suggestion?: string;
  agent: string;
}

interface ReviewResult {
  agent: string;
  score: number;
  findings: Finding[];
  summary: string;
  durationMs: number;
}

function id() { return randomUUID().slice(0, 10); }

function ts(hoursAgo: number) {
  return new Date(Date.now() - hoursAgo * 3600000).toISOString();
}

const reviews: Array<{
  id: string; timestamp: string; branch: string; command: "add" | "push";
  filesChanged: string[]; results: ReviewResult[]; overallScore: number; passed: boolean;
}> = [
  // 1. BLOCKED — SQL injection in auth (push)
  {
    id: id(), timestamp: ts(0.5), branch: "feat/user-auth", command: "push",
    filesChanged: ["src/auth/login.ts", "src/auth/session.ts", "src/middleware/auth.ts", "src/db/queries.ts"],
    results: [
      { agent: "Code Reviewer", score: 4.0, findings: [
        { file: "src/db/queries.ts", line: 23, severity: "critical", message: "SQL injection via string concatenation in user query", suggestion: "Use parameterized queries: db.query('SELECT * FROM users WHERE id = ?', [userId])", agent: "Code Reviewer" },
        { file: "src/auth/login.ts", line: 45, severity: "critical", message: "Password compared with === instead of timing-safe comparison", suggestion: "Use crypto.timingSafeEqual() to prevent timing attacks", agent: "Code Reviewer" },
        { file: "src/middleware/auth.ts", line: 12, severity: "warning", message: "JWT token not verified before extracting claims", agent: "Code Reviewer" },
      ], summary: "Reviewed 4 files. Found 3 critical auth issues.", durationMs: 4200 },
      { agent: "Security Scanner", score: 2.0, findings: [
        { file: "src/db/queries.ts", line: 23, severity: "critical", message: "SQL injection vulnerability — user input directly in query template literal", suggestion: "Use parameterized queries or an ORM", agent: "Security Scanner" },
        { file: "src/auth/session.ts", line: 8, severity: "critical", message: "Session secret hardcoded in source code", suggestion: "Move to environment variable", agent: "Security Scanner" },
        { file: "src/auth/login.ts", line: 3, severity: "critical", message: "Hardcoded API key detected: sk-proj-abc...", suggestion: "Remove from code, use env vars", agent: "Security Scanner" },
        { file: "src/middleware/auth.ts", line: 30, severity: "warning", message: "Missing CSRF protection on auth endpoints", agent: "Security Scanner" },
      ], summary: "4 critical security vulnerabilities found.", durationMs: 3100 },
      { agent: "Test Gap Analyzer", score: 3.0, findings: [
        { file: "src/auth/login.ts", severity: "warning", message: "No test file for authentication logic", suggestion: "Add src/auth/login.test.ts", agent: "Test Gap Analyzer" },
        { file: "src/middleware/auth.ts", severity: "warning", message: "Middleware has 0% test coverage", suggestion: "Add auth middleware tests", agent: "Test Gap Analyzer" },
        { file: "src/db/queries.ts", severity: "critical", message: "Database query functions untested — high risk for SQL injection regression", agent: "Test Gap Analyzer" },
      ], summary: "0 test files for 4 source files. Critical gap.", durationMs: 2800 },
      { agent: "Deploy Gatekeeper", score: 0, findings: [], summary: "Push blocked — 5 critical findings", durationMs: 0 },
    ],
    overallScore: 3.0, passed: false,
  },

  // 2. PASSED — Clean payment integration (push)
  {
    id: id(), timestamp: ts(2), branch: "feat/stripe-payments", command: "push",
    filesChanged: ["src/payments/checkout.ts", "src/payments/webhook.ts", "src/lib/stripe.ts", "src/payments/checkout.test.ts"],
    results: [
      { agent: "Code Reviewer", score: 8.5, findings: [
        { file: "src/payments/webhook.ts", line: 34, severity: "warning", message: "Missing error handling for webhook signature verification failure", suggestion: "Add try-catch around Stripe.webhooks.constructEvent()", agent: "Code Reviewer" },
      ], summary: "Reviewed 4 files. 1 minor issue.", durationMs: 3500 },
      { agent: "Security Scanner", score: 9.0, findings: [
        { file: "src/lib/stripe.ts", line: 5, severity: "info", message: "Stripe key loaded from env — good practice", agent: "Security Scanner" },
      ], summary: "Clean. API keys properly externalized.", durationMs: 2200 },
      { agent: "Test Gap Analyzer", score: 8.0, findings: [
        { file: "src/payments/webhook.ts", severity: "warning", message: "Webhook handler missing integration test", suggestion: "Add webhook.test.ts with mock Stripe events", agent: "Test Gap Analyzer" },
      ], summary: "3/4 files have tests. 1 gap.", durationMs: 1900 },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 8.5, passed: true,
  },

  // 3. PASSED — Dashboard components (add)
  {
    id: id(), timestamp: ts(4), branch: "feat/dashboard-v2", command: "add",
    filesChanged: ["src/components/chart.tsx", "src/components/stat-card.tsx", "src/components/sidebar.tsx"],
    results: [
      { agent: "Code Reviewer", score: 9.5, findings: [
        { file: "src/components/chart.tsx", line: 18, severity: "info", message: "Consider memoizing chart data to prevent unnecessary re-renders", agent: "Code Reviewer" },
      ], summary: "Clean React components.", durationMs: 2100 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No security issues.", durationMs: 1000 },
    ],
    overallScore: 9.8, passed: true,
  },

  // 4. BLOCKED — XSS vulnerability (push)
  {
    id: id(), timestamp: ts(6), branch: "feat/user-profiles", command: "push",
    filesChanged: ["src/components/profile.tsx", "src/api/users.ts", "src/lib/sanitize.ts"],
    results: [
      { agent: "Code Reviewer", score: 5.0, findings: [
        { file: "src/components/profile.tsx", line: 42, severity: "critical", message: "User bio rendered with dangerouslySetInnerHTML without sanitization", suggestion: "Use DOMPurify.sanitize() before rendering user content", agent: "Code Reviewer" },
        { file: "src/api/users.ts", line: 18, severity: "warning", message: "User input not validated before database insert", suggestion: "Add Zod schema validation", agent: "Code Reviewer" },
      ], summary: "XSS vulnerability in profile rendering.", durationMs: 2800 },
      { agent: "Security Scanner", score: 3.0, findings: [
        { file: "src/components/profile.tsx", line: 42, severity: "critical", message: "XSS vulnerability — dangerouslySetInnerHTML with unsanitized user input", suggestion: "Sanitize with DOMPurify or use textContent instead", agent: "Security Scanner" },
        { file: "src/api/users.ts", line: 28, severity: "critical", message: "User-controlled data passed directly to database query", suggestion: "Use parameterized queries", agent: "Security Scanner" },
      ], summary: "2 critical XSS/injection vulnerabilities.", durationMs: 2400 },
      { agent: "Test Gap Analyzer", score: 5.0, findings: [
        { file: "src/components/profile.tsx", severity: "warning", message: "No XSS test cases for user-generated content rendering", agent: "Test Gap Analyzer" },
        { file: "src/lib/sanitize.ts", severity: "warning", message: "Sanitize utility has no tests", agent: "Test Gap Analyzer" },
      ], summary: "Missing security-focused tests.", durationMs: 1600 },
      { agent: "Deploy Gatekeeper", score: 0, findings: [], summary: "Push blocked — XSS critical", durationMs: 0 },
    ],
    overallScore: 4.3, passed: false,
  },

  // 5. PASSED — API refactor (push)
  {
    id: id(), timestamp: ts(8), branch: "refactor/api-routes", command: "push",
    filesChanged: ["src/api/score/route.ts", "src/api/leaderboard/route.ts", "src/lib/validation.ts", "src/api/score/route.test.ts"],
    results: [
      { agent: "Code Reviewer", score: 9.0, findings: [
        { file: "src/api/leaderboard/route.ts", line: 15, severity: "info", message: "Consider adding cache-control headers for leaderboard endpoint", agent: "Code Reviewer" },
      ], summary: "Clean API refactor with proper error handling.", durationMs: 3200 },
      { agent: "Security Scanner", score: 9.5, findings: [
        { file: "src/lib/validation.ts", severity: "info", message: "Zod schemas properly validate all input — good practice", agent: "Security Scanner" },
      ], summary: "Input validation properly implemented.", durationMs: 1800 },
      { agent: "Test Gap Analyzer", score: 9.0, findings: [
        { file: "src/api/leaderboard/route.ts", severity: "info", message: "Leaderboard route could benefit from edge case tests", agent: "Test Gap Analyzer" },
      ], summary: "Good test coverage. Minor suggestions.", durationMs: 1500 },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 9.2, passed: true,
  },

  // 6. PASSED — Styling update (add)
  {
    id: id(), timestamp: ts(12), branch: "fix/dark-mode", command: "add",
    filesChanged: ["src/app/globals.css", "src/components/theme-toggle.tsx", "tailwind.config.ts"],
    results: [
      { agent: "Code Reviewer", score: 9.7, findings: [], summary: "Clean CSS changes.", durationMs: 1200 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No issues in styling files.", durationMs: 800 },
    ],
    overallScore: 9.9, passed: true,
  },

  // 7. PASSED — Performance fix (add)
  {
    id: id(), timestamp: ts(18), branch: "fix/n-plus-one", command: "add",
    filesChanged: ["src/lib/db.ts", "src/api/score/route.ts"],
    results: [
      { agent: "Code Reviewer", score: 8.0, findings: [
        { file: "src/lib/db.ts", line: 45, severity: "warning", message: "Consider adding an index on scores.user_id for the JOIN query", suggestion: "CREATE INDEX idx_scores_user ON scores(user_id)", agent: "Code Reviewer" },
        { file: "src/api/score/route.ts", line: 22, severity: "info", message: "Good: N+1 query replaced with single JOIN — significant performance improvement", agent: "Code Reviewer" },
      ], summary: "N+1 fix looks good. Index suggestion.", durationMs: 1800 },
      { agent: "Security Scanner", score: 9.7, findings: [], summary: "No security concerns.", durationMs: 900 },
    ],
    overallScore: 8.9, passed: true,
  },

  // 8. PASSED — Component library (add)
  {
    id: id(), timestamp: ts(24), branch: "feat/ui-components", command: "add",
    filesChanged: ["src/components/button.tsx", "src/components/input.tsx", "src/components/modal.tsx", "src/components/toast.tsx"],
    results: [
      { agent: "Code Reviewer", score: 9.0, findings: [
        { file: "src/components/modal.tsx", line: 8, severity: "info", message: "Add aria-labelledby for accessibility", agent: "Code Reviewer" },
        { file: "src/components/toast.tsx", line: 22, severity: "info", message: "Consider auto-dismiss timeout for success toasts", agent: "Code Reviewer" },
      ], summary: "Well-structured components. Minor a11y notes.", durationMs: 2400 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No issues.", durationMs: 1100 },
    ],
    overallScore: 9.5, passed: true,
  },

  // 9. PASSED — Error handling (push)
  {
    id: id(), timestamp: ts(30), branch: "feat/error-boundaries", command: "push",
    filesChanged: ["src/components/error-boundary.tsx", "src/app/error.tsx", "src/lib/logger.ts", "src/components/error-boundary.test.tsx"],
    results: [
      { agent: "Code Reviewer", score: 9.0, findings: [
        { file: "src/lib/logger.ts", line: 15, severity: "info", message: "Consider structured logging with JSON format for production", agent: "Code Reviewer" },
      ], summary: "Solid error handling implementation.", durationMs: 2600 },
      { agent: "Security Scanner", score: 9.5, findings: [
        { file: "src/app/error.tsx", severity: "info", message: "Error details hidden from users in production — good practice", agent: "Security Scanner" },
      ], summary: "Error messages don't leak internals.", durationMs: 1400 },
      { agent: "Test Gap Analyzer", score: 9.0, findings: [
        { file: "src/lib/logger.ts", severity: "info", message: "Logger could use unit tests for format validation", agent: "Test Gap Analyzer" },
      ], summary: "Error boundary has tests. Logger doesn't.", durationMs: 1200 },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 9.2, passed: true,
  },

  // 10. PASSED — Quick bugfix (add)
  {
    id: id(), timestamp: ts(48), branch: "fix/score-rounding", command: "add",
    filesChanged: ["src/lib/dimensions.ts", "src/components/score-card.tsx"],
    results: [
      { agent: "Code Reviewer", score: 10, findings: [], summary: "Simple, correct bugfix.", durationMs: 900 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No issues.", durationMs: 600 },
    ],
    overallScore: 10, passed: true,
  },

  // 11. PASSED — Navigation (add)
  {
    id: id(), timestamp: ts(72), branch: "feat/breadcrumbs", command: "add",
    filesChanged: ["src/components/nav.tsx", "src/components/breadcrumb.tsx", "src/app/layout.tsx"],
    results: [
      { agent: "Code Reviewer", score: 9.4, findings: [
        { file: "src/components/breadcrumb.tsx", line: 12, severity: "info", message: "Add aria-current='page' to last breadcrumb item", agent: "Code Reviewer" },
      ], summary: "Clean navigation components.", durationMs: 1600 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No issues.", durationMs: 700 },
    ],
    overallScore: 9.7, passed: true,
  },

  // 12. PASSED — Mobile responsive (push)
  {
    id: id(), timestamp: ts(96), branch: "feat/mobile-responsive", command: "push",
    filesChanged: ["src/app/globals.css", "src/components/nav.tsx", "src/components/input-form.tsx", "src/app/page.tsx", "src/components/score-card.tsx"],
    results: [
      { agent: "Code Reviewer", score: 8.5, findings: [
        { file: "src/components/nav.tsx", line: 28, severity: "warning", message: "Hamburger menu doesn't trap focus — keyboard navigation issue", suggestion: "Add focus trap for mobile menu overlay", agent: "Code Reviewer" },
        { file: "src/app/page.tsx", line: 55, severity: "info", message: "Consider lazy-loading below-fold components on mobile", agent: "Code Reviewer" },
      ], summary: "Good responsive work. Accessibility note.", durationMs: 3800 },
      { agent: "Security Scanner", score: 10, findings: [], summary: "No security concerns in UI changes.", durationMs: 1200 },
      { agent: "Test Gap Analyzer", score: 7.0, findings: [
        { file: "src/components/nav.tsx", severity: "warning", message: "Mobile menu interaction needs E2E tests", suggestion: "Add Playwright test for mobile nav", agent: "Test Gap Analyzer" },
        { file: "src/components/input-form.tsx", severity: "warning", message: "Form doesn't have mobile viewport tests", agent: "Test Gap Analyzer" },
      ], summary: "Missing mobile-specific tests.", durationMs: 1800 },
      { agent: "Deploy Gatekeeper", score: 10, findings: [], summary: "Push approved", durationMs: 0 },
    ],
    overallScore: 8.5, passed: true,
  },
];

// Insert all
const stmt = db.prepare(`
  INSERT INTO reviews (id, timestamp, branch, command, files_changed, results, overall_score, passed)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const r of reviews) {
  stmt.run(r.id, r.timestamp, r.branch, r.command, JSON.stringify(r.filesChanged), JSON.stringify(r.results), r.overallScore, r.passed ? 1 : 0);
}

db.close();
console.log(`Seeded ${reviews.length} reviews.`);
