"use client";

import type { AgentProgress } from "@/lib/types";

const STATUS_COLORS: Record<string, string> = {
  queued: "#a3a3a3",
  running: "#3b82f6",
  done: "#22c55e",
  error: "#ef4444",
};

const STATUS_BG: Record<string, string> = {
  queued: "bg-gray-50",
  running: "bg-blue-50",
  done: "bg-green-50",
  error: "bg-red-50",
};

export function AgentProgressBar({ agent }: { agent: AgentProgress }) {
  const color = STATUS_COLORS[agent.status] ?? "#a3a3a3";

  return (
    <div className={`${STATUS_BG[agent.status] ?? "bg-white"} rounded-xl border border-gray-100 p-4 mb-3 shadow-sm`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${agent.status === "running" ? "pulse-dot" : ""}`}
            style={{ background: color }}
          />
          <span className="text-[13px] font-semibold text-gray-900">{agent.agent}</span>
        </div>
        <span className="text-[11px] font-medium" style={{ color }}>
          {agent.status === "done" ? "Complete" : agent.status === "running" ? "Running..." : agent.status === "error" ? "Error" : "Queued"}
          {" "}{agent.progress}%
        </span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden bg-gray-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${agent.status === "running" ? "progress-animated" : ""}`}
          style={{ width: `${agent.progress}%`, background: color }}
        />
      </div>
      {agent.currentFile && agent.status === "running" && (
        <div className="text-[11px] text-gray-400 mt-2 font-mono truncate">
          Scanning: {agent.currentFile}
        </div>
      )}
      {agent.findings.length > 0 && (
        <div className="flex gap-3 mt-2 text-[11px]">
          {agent.findings.filter((f) => f.severity === "critical").length > 0 && (
            <span className="text-red-500 font-medium">
              {agent.findings.filter((f) => f.severity === "critical").length} critical
            </span>
          )}
          {agent.findings.filter((f) => f.severity === "warning").length > 0 && (
            <span className="text-amber-600 font-medium">
              {agent.findings.filter((f) => f.severity === "warning").length} warning
            </span>
          )}
        </div>
      )}
    </div>
  );
}
