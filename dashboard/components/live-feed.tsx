"use client";

import type { Finding } from "@/lib/types";

const SEVERITY_STYLES: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  critical: { bg: "bg-red-50", border: "border-red-200", text: "text-red-600", badge: "bg-red-500" },
  warning: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", badge: "bg-amber-500" },
  info: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-600", badge: "bg-blue-500" },
};

export function LiveFeed({ findings }: { findings: Finding[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
        <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
          Live Findings ({findings.length})
        </span>
      </div>
      <div className="max-h-[400px] overflow-y-auto">
        {findings.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-gray-400">
            No findings yet — waiting for agents...
          </div>
        ) : (
          findings.map((finding, i) => {
            const s = SEVERITY_STYLES[finding.severity] ?? SEVERITY_STYLES.info;
            return (
              <div
                key={`${finding.file}-${finding.line}-${i}`}
                className={`${s.bg} border-l-2 ${s.border} px-4 py-3 border-b border-gray-50`}
              >
                <div className="flex items-center gap-2 text-[11px] text-gray-500 mb-0.5">
                  <span className={`${s.badge} text-white text-[9px] font-bold px-1.5 py-0.5 rounded`}>
                    {finding.severity === "critical" ? "CRIT" : finding.severity === "warning" ? "WARN" : "INFO"}
                  </span>
                  <span className="font-medium">{finding.agent}</span>
                  <span className="font-mono text-gray-400 truncate">
                    {finding.file}{finding.line ? `:${finding.line}` : ""}
                  </span>
                </div>
                <div className={`text-[13px] font-medium ${s.text}`}>{finding.message}</div>
                {finding.suggestion && (
                  <div className="text-[11px] text-gray-500 mt-1">Fix: {finding.suggestion}</div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
