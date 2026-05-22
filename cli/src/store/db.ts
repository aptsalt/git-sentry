import Database from "better-sqlite3";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync, existsSync } from "node:fs";
import type { ReviewSession, ReviewResult, Finding } from "../types.js";

const SENTRY_DIR = join(homedir(), ".git-sentry");
const DB_PATH = join(SENTRY_DIR, "reviews.db");

function ensureDir(): void {
  if (!existsSync(SENTRY_DIR)) {
    mkdirSync(SENTRY_DIR, { recursive: true });
  }
}

export class ReviewStore {
  private db: Database.Database;

  constructor() {
    ensureDir();
    this.db = new Database(DB_PATH);
    this.db.pragma("journal_mode = WAL");
    this.init();
  }

  private init(): void {
    this.db.exec(`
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

      CREATE INDEX IF NOT EXISTS idx_reviews_timestamp ON reviews(timestamp);
      CREATE INDEX IF NOT EXISTS idx_reviews_branch ON reviews(branch);
    `);
  }

  save(session: ReviewSession): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO reviews (id, timestamp, branch, command, files_changed, results, overall_score, passed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      session.id,
      session.timestamp,
      session.branch,
      session.command,
      JSON.stringify(session.filesChanged),
      JSON.stringify(session.results),
      session.overallScore,
      session.passed ? 1 : 0
    );
  }

  getRecent(limit = 20): ReviewSession[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM reviews ORDER BY timestamp DESC LIMIT ?"
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: row.id as string,
      timestamp: row.timestamp as string,
      branch: row.branch as string,
      command: row.command as "add" | "push",
      filesChanged: JSON.parse(row.files_changed as string) as string[],
      results: JSON.parse(row.results as string) as ReviewResult[],
      overallScore: row.overall_score as number,
      passed: (row.passed as number) === 1,
    }));
  }

  getById(id: string): ReviewSession | null {
    const row = this.db
      .prepare("SELECT * FROM reviews WHERE id = ?")
      .get(id) as Record<string, unknown> | undefined;

    if (!row) return null;

    return {
      id: row.id as string,
      timestamp: row.timestamp as string,
      branch: row.branch as string,
      command: row.command as "add" | "push",
      filesChanged: JSON.parse(row.files_changed as string) as string[],
      results: JSON.parse(row.results as string) as ReviewResult[],
      overallScore: row.overall_score as number,
      passed: (row.passed as number) === 1,
    };
  }

  getStats(): {
    totalReviews: number;
    totalFindings: number;
    blocked: number;
    avgScore: number;
    topIssue: string;
  } {
    const total = (
      this.db
        .prepare("SELECT COUNT(*) as count FROM reviews")
        .get() as { count: number }
    ).count;

    const blocked = (
      this.db
        .prepare("SELECT COUNT(*) as count FROM reviews WHERE passed = 0")
        .get() as { count: number }
    ).count;

    const avg = (
      this.db
        .prepare("SELECT AVG(overall_score) as avg FROM reviews")
        .get() as { avg: number | null }
    ).avg ?? 0;

    // Count all findings
    const rows = this.db
      .prepare("SELECT results FROM reviews")
      .all() as Array<{ results: string }>;

    let totalFindings = 0;
    const issueCounts: Record<string, number> = {};

    for (const row of rows) {
      const results = JSON.parse(row.results) as ReviewResult[];
      for (const result of results) {
        totalFindings += result.findings.length;
        for (const finding of result.findings) {
          const key = finding.severity;
          issueCounts[key] = (issueCounts[key] ?? 0) + 1;
        }
      }
    }

    const topIssue =
      Object.entries(issueCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ??
      "none";

    return {
      totalReviews: total,
      totalFindings,
      blocked,
      avgScore: Math.round(avg * 10) / 10,
      topIssue,
    };
  }

  getWeeklyActivity(): Array<{ date: string; count: number }> {
    const rows = this.db
      .prepare(`
        SELECT DATE(timestamp) as date, COUNT(*) as count
        FROM reviews
        WHERE timestamp >= datetime('now', '-7 days')
        GROUP BY DATE(timestamp)
        ORDER BY date
      `)
      .all() as Array<{ date: string; count: number }>;

    return rows;
  }

  close(): void {
    this.db.close();
  }
}
