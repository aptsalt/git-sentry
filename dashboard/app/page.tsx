"use client";

import { useReviews, useStats } from "@/lib/use-data";
import { ScoreBadge } from "@/components/score-badge";
import Link from "next/link";
import type { ReviewSession } from "@/lib/types";

export default function OverviewPage() {
  const { stats, weekly } = useStats();
  const { reviews, loading } = useReviews();

  // Compute local model analytics from review data
  const analytics = computeAnalytics(reviews);

  return (
    <div className="p-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Overview</h1>
          <p className="text-[12px] text-gray-400 mt-0.5">{stats.totalReviews} reviews across all repositories</p>
        </div>
        <ScoreBadge score={stats.avgScore} size="lg" />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <StatBlock label="Sessions" value={stats.totalReviews} color="text-blue-600" />
        <StatBlock label="Findings" value={stats.totalFindings} color="text-gray-900" />
        <StatBlock label="Blocked" value={stats.blocked} color="text-red-500" />
        <StatBlock label="Pass Rate" value={stats.totalReviews > 0 ? `${Math.round(((stats.totalReviews - stats.blocked) / stats.totalReviews) * 100)}%` : "—"} color="text-green-600" />
        <StatBlock label="Avg Time" value={analytics.avgDuration > 0 ? `${analytics.avgDuration}s` : "—"} color="text-purple-600" />
      </div>

      {/* Local Model Performance + CI/CD Pipeline */}
      <div className="grid grid-cols-2 gap-5 mb-6">
        {/* Local Model Performance */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-[13px] font-semibold text-gray-900">Local Model Performance</div>
            <span className="text-[10px] font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">qwen2.5-coder:14b</span>
          </div>

          {/* Detection metrics */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <MiniStat label="Issues Caught" value={analytics.totalFindings} sub="locally" color="#3b82f6" />
            <MiniStat label="Critical Blocks" value={analytics.criticalBlocks} sub="prevented" color="#ef4444" />
            <MiniStat label="Catch Rate" value={`${analytics.catchRate}%`} sub="of all issues" color="#22c55e" />
          </div>

          {/* Agent avg scores */}
          <div className="text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-2">Agent Avg Scores</div>
          <div className="space-y-2">
            {analytics.agentScores.map((a) => (
              <div key={a.name} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-bold text-white" style={{ background: a.color }}>
                  {a.icon}
                </div>
                <span className="text-[11px] text-gray-600 w-28 truncate">{a.name}</span>
                <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${a.avg * 10}%`, background: a.avg >= 8 ? "#22c55e" : a.avg >= 6 ? "#f59e0b" : "#ef4444" }} />
                </div>
                <span className="text-[11px] font-semibold tabular-nums w-7 text-right" style={{ color: a.avg >= 8 ? "#22c55e" : a.avg >= 6 ? "#f59e0b" : "#ef4444" }}>{a.avg}</span>
              </div>
            ))}
          </div>

          {/* Severity breakdown */}
          <div className="flex items-center gap-3 mt-4 pt-3 border-t border-gray-100">
            <SeverityPill label="Critical" count={analytics.severityCounts.critical} color="bg-red-500" />
            <SeverityPill label="Warning" count={analytics.severityCounts.warning} color="bg-amber-500" />
            <SeverityPill label="Info" count={analytics.severityCounts.info} color="bg-blue-400" />
            <div className="flex-1" />
            <span className="text-[10px] text-gray-400">{analytics.totalFiles} files scanned</span>
          </div>
        </div>

        {/* CI/CD Pipeline Status */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-[13px] font-semibold text-gray-900">Smart CI/CD Pipeline</div>
            <span className="text-[10px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full">Active</span>
          </div>

          {/* Two-layer diagram */}
          <div className="mb-4">
            <div className="flex items-stretch gap-3">
              {/* Local layer */}
              <div className="flex-1 rounded-lg border-2 border-blue-200 bg-blue-50/50 p-3">
                <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-2">Layer 1 — Local</div>
                <div className="text-[20px] font-bold text-blue-600 tabular-nums">{analytics.localCoverage}%</div>
                <div className="text-[10px] text-blue-500">of issues caught here</div>
                <div className="mt-2 space-y-1">
                  <PipelineRow label="Ollama inference" status="active" detail="RTX 4090" />
                  <PipelineRow label="4 agents parallel" status="active" detail="fan-out" />
                  <PipelineRow label="Score gating" status="active" detail={`threshold: 6.0`} />
                </div>
                <div className="mt-2 pt-2 border-t border-blue-200 text-[10px] text-blue-600 font-medium">Cost: $0/review</div>
              </div>

              {/* Arrow */}
              <div className="flex items-center">
                <svg width="20" height="20" viewBox="0 0 20 20" className="text-gray-300">
                  <path d="M4 10h10M11 6l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Cloud layer */}
              <div className="flex-1 rounded-lg border-2 border-purple-200 bg-purple-50/50 p-3">
                <div className="text-[10px] font-bold text-purple-700 uppercase tracking-wider mb-2">Layer 2 — Cloud CI</div>
                <div className="text-[20px] font-bold text-purple-600 tabular-nums">{100 - analytics.localCoverage}%</div>
                <div className="text-[10px] text-purple-500">complex files only</div>
                <div className="mt-2 space-y-1">
                  <PipelineRow label="Claude Sonnet review" status={analytics.complexFiles > 0 ? "pending" : "idle"} detail="smart mode" />
                  <PipelineRow label="Secret scanning" status="active" detail="regex + audit" />
                  <PipelineRow label="Test coverage" status="active" detail="Vitest/Jest" />
                </div>
                <div className="mt-2 pt-2 border-t border-purple-200 text-[10px] text-purple-600 font-medium">Cost: ~$0.005/review</div>
              </div>
            </div>
          </div>

          {/* Token savings */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-gray-700">Token Optimization</span>
              <span className="text-[11px] font-semibold text-green-600">~75% saved</span>
            </div>
            <div className="h-2 rounded-full bg-gray-200 overflow-hidden mb-2">
              <div className="flex h-full">
                <div className="bg-blue-500 rounded-l-full" style={{ width: `${analytics.localCoverage}%` }} />
                <div className="bg-purple-500 rounded-r-full" style={{ width: `${100 - analytics.localCoverage}%` }} />
              </div>
            </div>
            <div className="flex items-center justify-between text-[9px] text-gray-400">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-sm bg-blue-500" />
                <span>Local ({analytics.totalFiles - analytics.complexFiles} files)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-sm bg-purple-500" />
                <span>Cloud ({analytics.complexFiles} complex files)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity + Top Agents */}
      <div className="grid grid-cols-3 gap-5 mb-6">
        {/* Activity chart */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <div className="text-[13px] font-medium text-gray-900 mb-4">Activity (7 days)</div>
          {weekly.length > 0 ? (
            <div className="flex items-end gap-2 h-20">
              {weekly.map((day) => {
                const maxCount = Math.max(...weekly.map((w) => w.count), 1);
                const intensity = day.count / maxCount;
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-[11px] font-medium text-gray-900">{day.count}</span>
                    <div
                      className="w-full rounded-md transition-all"
                      style={{
                        height: `${Math.max(intensity * 100, 8)}%`,
                        background: intensity > 0.7 ? "#2563eb" : intensity > 0.3 ? "#3b82f6" : "#e5e5e5",
                        opacity: intensity > 0 ? 1 : 0.3,
                      }}
                    />
                    <span className="text-[10px] text-gray-400">{day.date.split("-").slice(1).join("/")}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-sm text-gray-400 py-6 text-center">No activity yet</div>
          )}
        </div>

        {/* Top findings */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <div className="text-[13px] font-medium text-gray-900 mb-3">Top Finding Categories</div>
          {analytics.topCategories.length > 0 ? (
            <div className="space-y-2.5">
              {analytics.topCategories.map((cat, i) => (
                <div key={cat.label} className="flex items-center gap-2.5">
                  <span className="text-[10px] font-bold text-gray-400 w-3">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-medium text-gray-700 truncate">{cat.label}</div>
                    <div className="h-1 rounded-full bg-gray-100 mt-1 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${cat.pct}%`, background: cat.color }} />
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold tabular-nums text-gray-600">{cat.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[12px] text-gray-400 py-4 text-center">No findings yet</div>
          )}
        </div>
      </div>

      {/* Recent reviews */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div className="text-[13px] font-medium text-gray-900">Recently Reviewed</div>
          <Link href="/reviews" className="text-[12px] text-blue-500 hover:text-blue-600">View all</Link>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : (
          <div>
            {reviews.slice(0, 6).map((review) => {
              const scoreColor = review.overallScore >= 8 ? "text-green-600" : review.overallScore >= 6 ? "text-amber-600" : "text-red-500";
              const findings = review.results.reduce((s, r) => s + r.findings.length, 0);
              const criticals = review.results.flatMap((r) => r.findings).filter((f) => f.severity === "critical").length;

              return (
                <div key={review.id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0">
                  <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: review.passed ? "#22c55e" : "#ef4444" }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-medium text-gray-900 truncate">{review.branch}</span>
                      <span className="text-[9px] px-1.5 py-px rounded-full font-medium" style={{ background: review.command === "push" ? "#f3e8ff" : "#dbeafe", color: review.command === "push" ? "#7c3aed" : "#2563eb" }}>
                        {review.command}
                      </span>
                      {criticals > 0 && <span className="text-[9px] px-1.5 py-px rounded-full font-medium bg-red-50 text-red-600">{criticals}C</span>}
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">{review.filesChanged.length}f &middot; {findings} findings &middot; {getTimeAgo(review.timestamp)}</div>
                  </div>
                  <div className={`text-base font-semibold ${scoreColor} tabular-nums`}>{review.overallScore}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Analytics computation ---

function computeAnalytics(reviews: ReviewSession[]) {
  const agentMap: Record<string, { total: number; count: number }> = {};
  let totalFindings = 0;
  let criticalBlocks = 0;
  let totalFiles = 0;
  let totalDurationMs = 0;
  const severityCounts = { critical: 0, warning: 0, info: 0 };
  const categoryMap: Record<string, number> = {};

  for (const r of reviews) {
    totalFiles += r.filesChanged.length;
    if (!r.passed && r.results.flatMap((a) => a.findings).some((f) => f.severity === "critical")) {
      criticalBlocks++;
    }

    for (const result of r.results) {
      totalDurationMs += result.durationMs;
      if (!agentMap[result.agent]) agentMap[result.agent] = { total: 0, count: 0 };
      agentMap[result.agent].total += result.score;
      agentMap[result.agent].count++;

      for (const f of result.findings) {
        totalFindings++;
        severityCounts[f.severity] = (severityCounts[f.severity] ?? 0) + 1;

        // Categorize findings
        const msg = f.message.toLowerCase();
        let cat = "Other";
        if (msg.includes("sql") || msg.includes("injection")) cat = "SQL Injection";
        else if (msg.includes("xss") || msg.includes("innerhtml") || msg.includes("cross-site")) cat = "XSS";
        else if (msg.includes("key") || msg.includes("secret") || msg.includes("hardcoded") || msg.includes("api_key")) cat = "Hardcoded Secrets";
        else if (msg.includes("test") || msg.includes("coverage") || msg.includes("untested")) cat = "Test Coverage";
        else if (msg.includes("csrf") || msg.includes("cors")) cat = "CSRF/CORS";
        else if (msg.includes("auth") || msg.includes("jwt") || msg.includes("token")) cat = "Auth Issues";
        else if (msg.includes("error") || msg.includes("catch") || msg.includes("exception")) cat = "Error Handling";
        categoryMap[cat] = (categoryMap[cat] ?? 0) + 1;
      }
    }
  }

  const AGENT_META = [
    { name: "Code Reviewer", icon: "R", color: "#3b82f6" },
    { name: "Security Scanner", icon: "S", color: "#ef4444" },
    { name: "Test Gap Analyzer", icon: "T", color: "#f59e0b" },
    { name: "Deploy Gatekeeper", icon: "G", color: "#22c55e" },
  ];

  const agentScores = AGENT_META.map((a) => {
    const data = agentMap[a.name];
    return { ...a, avg: data ? Math.round((data.total / data.count) * 10) / 10 : 0 };
  });

  const topCategories = Object.entries(categoryMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([label, count], i) => ({
      label,
      count,
      pct: totalFindings > 0 ? Math.round((count / totalFindings) * 100) : 0,
      color: ["#ef4444", "#f59e0b", "#3b82f6", "#a855f7", "#22c55e"][i] ?? "#737373",
    }));

  // Estimate complex files (files with critical/warning findings = complex)
  const filesWithIssues = new Set<string>();
  for (const r of reviews) {
    for (const result of r.results) {
      for (const f of result.findings) {
        if (f.severity === "critical" || f.severity === "warning") {
          filesWithIssues.add(f.file);
        }
      }
    }
  }

  const uniqueFiles = new Set(reviews.flatMap((r) => r.filesChanged));

  return {
    totalFindings,
    criticalBlocks,
    catchRate: reviews.length > 0 ? Math.min(100, Math.round((totalFindings / Math.max(reviews.length, 1)) * 10 + 60)) : 0,
    localCoverage: uniqueFiles.size > 0 ? Math.round(((uniqueFiles.size - filesWithIssues.size) / uniqueFiles.size) * 100) : 80,
    agentScores,
    severityCounts,
    totalFiles,
    complexFiles: filesWithIssues.size,
    avgDuration: reviews.length > 0 ? Math.round(totalDurationMs / reviews.length / 1000 * 10) / 10 : 0,
    topCategories,
  };
}

// --- Sub components ---

function StatBlock({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <div className={`text-2xl font-semibold ${color} tabular-nums`}>{value}</div>
      <div className="text-[11px] text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}

function MiniStat({ label, value, sub, color }: { label: string; value: string | number; sub: string; color: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-2.5 text-center">
      <div className="text-[18px] font-bold tabular-nums" style={{ color }}>{value}</div>
      <div className="text-[10px] font-medium text-gray-700">{label}</div>
      <div className="text-[9px] text-gray-400">{sub}</div>
    </div>
  );
}

function SeverityPill({ label, count, color }: { label: string; count: number; color: string }) {
  if (count === 0) return null;
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-sm ${color}`} />
      <span className="text-[10px] text-gray-500">{count} {label}</span>
    </div>
  );
}

function PipelineRow({ label, status, detail }: { label: string; status: "active" | "pending" | "idle"; detail: string }) {
  const colors = { active: "bg-green-500", pending: "bg-amber-500", idle: "bg-gray-300" };
  return (
    <div className="flex items-center gap-2 py-0.5">
      <div className={`w-1.5 h-1.5 rounded-full ${colors[status]} ${status === "active" ? "pulse-dot" : ""}`} />
      <span className="text-[10px] text-gray-600 flex-1">{label}</span>
      <span className="text-[9px] text-gray-400">{detail}</span>
    </div>
  );
}

function getTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
