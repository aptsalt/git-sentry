"use client";

import { useState } from "react";
import type { ReviewSession, Finding } from "@/lib/types";

export function ReviewDetail({ review }: { review: ReviewSession }) {
  const [expanded, setExpanded] = useState(false);

  const scoreColor =
    review.overallScore >= 8 ? "text-green-600" : review.overallScore >= 6 ? "text-amber-600" : "text-red-500";

  const allFindings = review.results.flatMap((r) => r.findings);
  const criticals = allFindings.filter((f) => f.severity === "critical");
  const warnings = allFindings.filter((f) => f.severity === "warning");
  const infos = allFindings.filter((f) => f.severity === "info");
  const totalDuration = review.results.reduce((s, r) => s + r.durationMs, 0);
  const timeStr = new Date(review.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm mb-2 overflow-hidden transition-shadow hover:shadow-md">
      {/* Compact row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-4 py-2.5 flex items-center gap-3 cursor-pointer"
      >
        <div
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ background: review.passed ? "#22c55e" : "#ef4444" }}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-gray-900 truncate">{review.branch}</span>
            <span
              className="text-[9px] px-1.5 py-px rounded-full font-medium shrink-0"
              style={{
                background: review.command === "push" ? "#f3e8ff" : "#dbeafe",
                color: review.command === "push" ? "#7c3aed" : "#2563eb",
              }}
            >
              {review.command}
            </span>
            {!review.passed && (
              <span className="text-[9px] px-1.5 py-px rounded-full font-medium bg-red-50 text-red-600 shrink-0">blocked</span>
            )}
          </div>
        </div>

        {/* Inline stats */}
        <div className="flex items-center gap-3 shrink-0 text-[10px] text-gray-400">
          <span>{review.filesChanged.length}f</span>
          {criticals.length > 0 && <span className="text-red-500 font-medium">{criticals.length}C</span>}
          {warnings.length > 0 && <span className="text-amber-600 font-medium">{warnings.length}W</span>}
          <span>{(totalDuration / 1000).toFixed(1)}s</span>
          <span>{timeStr}</span>
        </div>

        <div className={`text-base font-semibold ${scoreColor} tabular-nums w-8 text-right`}>
          {review.overallScore}
        </div>

        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className={`text-gray-300 transition-transform shrink-0 ${expanded ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100">
          {/* Agent scores — horizontal compact */}
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
            <div className="flex gap-2">
              {review.results.map((r) => {
                const c = r.score >= 8 ? "text-green-600" : r.score >= 6 ? "text-amber-600" : "text-red-500";
                const bg = r.score >= 8 ? "bg-green-50" : r.score >= 6 ? "bg-amber-50" : "bg-red-50";
                return (
                  <div key={r.agent} className={`flex-1 ${bg} rounded-lg px-3 py-2`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-medium text-gray-500">{r.agent}</span>
                      <span className={`text-sm font-semibold ${c}`}>{r.score}</span>
                    </div>
                    <div className="text-[9px] text-gray-400">{r.findings.length} findings &middot; {(r.durationMs / 1000).toFixed(1)}s</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Files — inline */}
          <div className="px-4 py-2.5 border-b border-gray-100">
            <div className="flex flex-wrap gap-1">
              {review.filesChanged.map((file) => {
                const hasIssue = allFindings.some((f) => f.file === file);
                return (
                  <span
                    key={file}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                    style={{
                      background: hasIssue ? "#fef2f2" : "#f5f5f5",
                      color: hasIssue ? "#dc2626" : "#525252",
                    }}
                  >
                    {file}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Findings — compact */}
          {allFindings.length > 0 && (
            <div className="px-4 py-2.5">
              {criticals.length > 0 && <FindingList label="Critical" findings={criticals} color="red" />}
              {warnings.length > 0 && <FindingList label="Warning" findings={warnings} color="amber" />}
              {infos.length > 0 && <FindingList label="Info" findings={infos} color="blue" collapsed />}
            </div>
          )}

          {/* Footer */}
          <div className="px-4 py-1.5 bg-gray-50 text-[9px] text-gray-400 flex items-center gap-3 border-t border-gray-100">
            <span>{review.id.slice(0, 12)}</span>
            <span>qwen2.5-coder:14b</span>
            <span>{new Date(review.timestamp).toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

const COLORS = {
  red: { bg: "bg-red-50", border: "border-red-200", text: "text-red-600", badge: "bg-red-100 text-red-700" },
  amber: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", badge: "bg-amber-100 text-amber-700" },
  blue: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-600", badge: "bg-blue-100 text-blue-700" },
};

function FindingList({ label, findings, color, collapsed }: { label: string; findings: Finding[]; color: "red" | "amber" | "blue"; collapsed?: boolean }) {
  const [show, setShow] = useState(!collapsed);
  const c = COLORS[color];

  return (
    <div className="mb-2 last:mb-0">
      <button onClick={() => setShow(!show)} className="flex items-center gap-1.5 mb-1.5 cursor-pointer">
        <span className={`text-[9px] font-semibold px-1.5 py-px rounded-full ${c.badge}`}>
          {label.toUpperCase()} ({findings.length})
        </span>
        {collapsed && <span className="text-[9px] text-gray-400">{show ? "hide" : "show"}</span>}
      </button>
      {show && findings.map((f, i) => (
        <div key={`${f.file}-${i}`} className={`${c.bg} border-l-2 ${c.border} rounded-r-md px-3 py-1.5 mb-1`}>
          <div className="flex items-center gap-2 text-[10px] text-gray-500">
            <span className="font-medium">{f.agent}</span>
            <span className="font-mono text-gray-400">{f.file}{f.line ? `:${f.line}` : ""}</span>
          </div>
          <div className={`text-[12px] font-medium ${c.text}`}>{f.message}</div>
          {f.suggestion && <div className="text-[10px] text-gray-500 mt-0.5">Fix: {f.suggestion}</div>}
        </div>
      ))}
    </div>
  );
}
