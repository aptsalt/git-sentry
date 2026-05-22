import Database from "better-sqlite3";
import { join } from "path";
import { homedir } from "os";
import { existsSync } from "fs";
import type { ReviewSession, ReviewResult, Stats } from "./types";

const DB_PATH = join(homedir(), ".git-sentry", "reviews.db");

function getDb(): Database.Database | null {
  if (!existsSync(DB_PATH)) return null;
  const db = new Database(DB_PATH, { readonly: true });
  db.pragma("journal_mode = WAL");
  return db;
}

export function getReviews(limit = 20): ReviewSession[] {
  const db = getDb();
  if (!db) return [];

  try {
    const rows = db
      .prepare("SELECT * FROM reviews ORDER BY timestamp DESC LIMIT ?")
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
  } finally {
    db.close();
  }
}

export function getStats(): Stats {
  const db = getDb();
  if (!db) {
    return { totalReviews: 0, totalFindings: 0, blocked: 0, avgScore: 0, topIssue: "none" };
  }

  try {
    const total = (
      db.prepare("SELECT COUNT(*) as count FROM reviews").get() as { count: number }
    ).count;

    const blocked = (
      db.prepare("SELECT COUNT(*) as count FROM reviews WHERE passed = 0").get() as { count: number }
    ).count;

    const avg = (
      db.prepare("SELECT AVG(overall_score) as avg FROM reviews").get() as { avg: number | null }
    ).avg ?? 0;

    const rows = db.prepare("SELECT results FROM reviews").all() as Array<{ results: string }>;

    let totalFindings = 0;
    const issueCounts: Record<string, number> = {};

    for (const row of rows) {
      const results = JSON.parse(row.results) as ReviewResult[];
      for (const result of results) {
        totalFindings += result.findings.length;
        for (const finding of result.findings) {
          issueCounts[finding.severity] = (issueCounts[finding.severity] ?? 0) + 1;
        }
      }
    }

    const topIssue =
      Object.entries(issueCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? "none";

    return {
      totalReviews: total,
      totalFindings,
      blocked,
      avgScore: Math.round(avg * 10) / 10,
      topIssue,
    };
  } finally {
    db.close();
  }
}

export function getWeeklyActivity(): Array<{ date: string; count: number }> {
  const db = getDb();
  if (!db) return [];

  try {
    return db
      .prepare(`
        SELECT DATE(timestamp) as date, COUNT(*) as count
        FROM reviews
        WHERE timestamp >= datetime('now', '-7 days')
        GROUP BY DATE(timestamp)
        ORDER BY date
      `)
      .all() as Array<{ date: string; count: number }>;
  } finally {
    db.close();
  }
}
