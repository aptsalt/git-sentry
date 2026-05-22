"use client";

import { useWebSocket } from "@/lib/use-websocket";
import { useReviews } from "@/lib/use-data";
import { ScoreBadge } from "@/components/score-badge";
import type { AgentProgress, Finding } from "@/lib/types";

const AGENTS = [
  { name: "Code Reviewer", icon: "R", color: "#3b82f6", gradient: "from-blue-500 to-blue-600", desc: "Logic errors, anti-patterns, code smells", shortDesc: "Code quality" },
  { name: "Security Scanner", icon: "S", color: "#ef4444", gradient: "from-red-500 to-red-600", desc: "OWASP Top 10, secrets, injection flaws", shortDesc: "Security" },
  { name: "Test Gap Analyzer", icon: "T", color: "#f59e0b", gradient: "from-amber-500 to-amber-600", desc: "Untested code paths, missing edge cases", shortDesc: "Test coverage" },
  { name: "Deploy Gatekeeper", icon: "G", color: "#22c55e", gradient: "from-green-500 to-green-600", desc: "Aggregates scores, zero-tolerance gate", shortDesc: "Deploy gate" },
];

export default function LivePage() {
  const { connected, agents, activeReview, completedReview } = useWebSocket();
  const { reviews } = useReviews();

  const allFindings = Array.from(agents.values()).flatMap((a) => a.findings);
  const isActive = !!activeReview;
  const lastReview = completedReview ?? reviews[0];
  const recentReviews = reviews.slice(0, 6);

  const displayAgents: AgentProgress[] = agents.size > 0
    ? Array.from(agents.values())
    : AGENTS.map((a) => ({ agent: a.name, status: "queued" as const, progress: 0, findings: [] }));

  const totalProgress = Math.round(displayAgents.reduce((s, a) => s + a.progress, 0) / displayAgents.length);

  return (
    <div className="p-6 pb-8">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-gray-900">Live Review</h1>
          {isActive && (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 animate-scale-in">
              <div className="w-2 h-2 rounded-full bg-blue-500 pulse-dot" />
              <span className="text-[11px] font-semibold text-blue-700">{activeReview.branch}</span>
              <span className="text-[10px] text-blue-500">{activeReview.files.length} files</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isActive && (
            <div className="text-[12px] text-gray-500 font-mono tabular-nums">
              {totalProgress}%
            </div>
          )}
          <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium ${connected ? "bg-green-50 text-green-700 border border-green-200" : "bg-gray-100 text-gray-500 border border-gray-200"}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-green-500 pulse-dot" : "bg-gray-400"}`} />
            {connected ? "Live" : "Offline"}
          </div>
        </div>
      </div>

      {/* Completed banner */}
      {completedReview && (
        <div className={`rounded-xl border p-4 mb-5 flex items-center justify-between animate-scale-in ${completedReview.passed ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
          <div className="flex items-center gap-4">
            <ScoreBadge score={completedReview.overallScore} size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${completedReview.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {completedReview.passed ? "Passed" : "Blocked"}
                </span>
                <span className="text-[13px] font-semibold text-gray-900">{completedReview.branch}</span>
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">{completedReview.filesChanged.length} files &middot; {completedReview.results.reduce((s, r) => s + r.findings.length, 0)} findings &middot; {completedReview.results.reduce((s, r) => s + r.durationMs, 0) / 1000}s</div>
            </div>
          </div>
        </div>
      )}

      {/* Agent Pipeline — horizontal cards */}
      <div className="mb-5">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Agent Pipeline</div>
        <div className="grid grid-cols-4 gap-3">
          {AGENTS.map((meta, idx) => {
            const live = displayAgents.find((a) => a.agent === meta.name);
            const isRunning = live?.status === "running";
            const isDone = live?.status === "done";
            const isError = live?.status === "error";
            const critCount = live?.findings.filter((f) => f.severity === "critical").length ?? 0;
            const warnCount = live?.findings.filter((f) => f.severity === "warning").length ?? 0;

            return (
              <div
                key={meta.name}
                className={`relative rounded-xl border overflow-hidden transition-all duration-500 ${
                  isRunning ? "border-blue-300 shadow-lg animate-glow" : isDone ? "border-green-200 shadow-sm" : isError ? "border-red-200" : "border-gray-200 shadow-sm"
                }`}
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                {/* Top accent bar */}
                <div className="h-1 w-full" style={{ background: isDone ? meta.color : isRunning ? meta.color : "#e5e5e5" }}>
                  {isRunning && <div className="h-full animate-flow" />}
                </div>

                <div className={`p-4 ${isRunning ? "bg-white" : isDone ? "bg-white" : "bg-white"}`}>
                  {/* Icon + name */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${meta.gradient} flex items-center justify-center text-white text-[13px] font-bold shadow-sm`}>
                        {meta.icon}
                      </div>
                      <div>
                        <div className="text-[12px] font-semibold text-gray-900">{meta.name}</div>
                        <div className="text-[10px] text-gray-400">{meta.shortDesc}</div>
                      </div>
                    </div>
                    {/* Status indicator */}
                    <div>
                      {isRunning && (
                        <div className="w-7 h-7 rounded-full border-2 border-blue-200 flex items-center justify-center">
                          <div className="w-3 h-3 rounded-full border-2 border-blue-500 border-t-transparent animate-orbit" />
                        </div>
                      )}
                      {isDone && (
                        <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center animate-scale-in">
                          <svg className="w-4 h-4 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                        </div>
                      )}
                      {isError && (
                        <div className="w-7 h-7 rounded-full bg-red-100 flex items-center justify-center">
                          <svg className="w-4 h-4 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </div>
                      )}
                      {!isRunning && !isDone && !isError && (
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full bg-gray-300" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${isRunning ? "progress-animated" : ""}`}
                      style={{ width: `${live?.progress ?? 0}%`, background: meta.color }}
                    />
                  </div>

                  {/* Status text */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-400">
                      {isRunning && live?.currentFile ? (
                        <span className="font-mono truncate block max-w-[140px]">{live.currentFile}</span>
                      ) : isDone ? "Complete" : isRunning ? "Analyzing..." : isError ? "Failed" : "Waiting"}
                    </span>
                    <span className="text-[10px] font-medium tabular-nums" style={{ color: meta.color }}>
                      {(live?.progress ?? 0) > 0 ? `${live?.progress}%` : ""}
                    </span>
                  </div>

                  {/* Finding counts */}
                  {(critCount > 0 || warnCount > 0) && (
                    <div className="flex gap-2 mt-2 pt-2 border-t border-gray-100">
                      {critCount > 0 && <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded animate-slide-in">{critCount} critical</span>}
                      {warnCount > 0 && <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded animate-slide-in">{warnCount} warning</span>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pipeline connector arrows */}
        {isActive && (
          <div className="flex items-center justify-center gap-1 mt-2">
            {[0,1,2,3].map((i) => {
              const live = displayAgents[i];
              const isDone = live?.status === "done";
              const isRunning = live?.status === "running";
              return (
                <div key={i} className="flex items-center">
                  <div className={`w-16 h-0.5 rounded-full transition-all duration-500 ${isDone ? "bg-green-400" : isRunning ? "bg-blue-300 animate-flow" : "bg-gray-200"}`} />
                  {i < 3 && (
                    <svg width="8" height="8" viewBox="0 0 8 8" className={`${isDone ? "text-green-400" : "text-gray-300"} transition-colors duration-500`}>
                      <path d="M2 1l4 3-4 3" fill="currentColor" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom section: Findings + Context */}
      <div className="grid grid-cols-3 gap-5">
        {/* Findings stream — takes 2 cols */}
        <div className="col-span-2">
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">
            Findings Stream
            {allFindings.length > 0 && <span className="ml-1.5 text-gray-500">({allFindings.length})</span>}
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Summary bar */}
            {allFindings.length > 0 && (
              <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center gap-4">
                {[
                  { label: "Critical", count: allFindings.filter(f => f.severity === "critical").length, color: "text-red-600 bg-red-100" },
                  { label: "Warning", count: allFindings.filter(f => f.severity === "warning").length, color: "text-amber-700 bg-amber-100" },
                  { label: "Info", count: allFindings.filter(f => f.severity === "info").length, color: "text-blue-600 bg-blue-100" },
                ].filter(s => s.count > 0).map(s => (
                  <span key={s.label} className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${s.color}`}>{s.count} {s.label}</span>
                ))}
              </div>
            )}

            <div className="max-h-[360px] overflow-y-auto relative">
              {allFindings.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="relative w-16 h-16 mx-auto mb-4">
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-gray-200 animate-orbit" style={{ animationDuration: "12s" }} />
                    <div className="absolute inset-3 rounded-full bg-gray-100 flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" strokeWidth="1.5">
                        <path d="M12 2L2 7l10 5 10-5-10-5z" />
                        <path d="M2 17l10 5 10-5" />
                        <path d="M2 12l10 5 10-5" />
                      </svg>
                    </div>
                  </div>
                  <div className="text-[13px] font-medium text-gray-500">No findings yet</div>
                  <div className="text-[11px] text-gray-400 mt-1">
                    {isActive ? "Agents are scanning..." : "Run git-sentry to start a review"}
                  </div>
                </div>
              ) : (
                allFindings.map((finding, i) => (
                  <FindingRow key={`${finding.file}-${finding.line}-${i}`} finding={finding} index={i} />
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar: Last review + recent + how it works */}
        <div className="col-span-1 space-y-4">
          {/* Last review card */}
          {lastReview && (
            <div>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Last Review</div>
              <div className={`rounded-xl border p-4 ${lastReview.passed ? "bg-white border-gray-100" : "bg-red-50/50 border-red-100"}`}>
                <div className="flex items-center gap-3 mb-3">
                  <ScoreBadge score={lastReview.overallScore} size="md" />
                  <div>
                    <div className="text-[12px] font-semibold text-gray-900">{lastReview.branch}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-[9px] font-bold px-1.5 py-px rounded-full ${lastReview.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {lastReview.passed ? "PASS" : "BLOCK"}
                      </span>
                      <span className={`text-[9px] px-1.5 py-px rounded-full font-medium ${lastReview.command === "push" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
                        {lastReview.command}
                      </span>
                    </div>
                  </div>
                </div>
                {/* Agent mini scores */}
                <div className="grid grid-cols-2 gap-1.5">
                  {lastReview.results.map((r) => {
                    const c = r.score >= 8 ? "#22c55e" : r.score >= 6 ? "#f59e0b" : "#ef4444";
                    return (
                      <div key={r.agent} className="flex items-center justify-between bg-gray-50 rounded-lg px-2.5 py-1.5">
                        <span className="text-[9px] text-gray-500 truncate">{r.agent.split(" ")[0]}</span>
                        <span className="text-[11px] font-bold tabular-nums" style={{ color: c }}>{r.score}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Recent reviews */}
          {recentReviews.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Recent</div>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                {recentReviews.map((r) => {
                  const sc = r.overallScore >= 8 ? "#22c55e" : r.overallScore >= 6 ? "#f59e0b" : "#ef4444";
                  return (
                    <div key={r.id} className="flex items-center gap-2.5 px-3 py-2 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: r.passed ? "#22c55e" : "#ef4444" }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-medium text-gray-900 truncate">{r.branch}</div>
                      </div>
                      <span className="text-[12px] font-bold tabular-nums" style={{ color: sc }}>{r.overallScore}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Architecture mini */}
          <div>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Architecture</div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3.5">
              {[
                { label: "Model", value: "qwen2.5-coder:14b", icon: "🧠" },
                { label: "Runtime", value: "Ollama / RTX 4090", icon: "⚡" },
                { label: "Storage", value: "SQLite WAL", icon: "💾" },
                { label: "Realtime", value: "WebSocket :3301", icon: "📡" },
                { label: "Pattern", value: "Fan-out / Fan-in", icon: "🔀" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 py-1.5">
                  <span className="text-[12px]">{item.icon}</span>
                  <span className="text-[10px] text-gray-400 w-14">{item.label}</span>
                  <span className="text-[10px] font-medium text-gray-700">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Empty state — only if no reviews at all */}
      {!isActive && !completedReview && reviews.length === 0 && (
        <div className="mt-8 bg-white rounded-xl border border-gray-100 shadow-sm p-16 text-center animate-fade-in">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-gray-200 animate-orbit" style={{ animationDuration: "10s" }} />
            <div className="absolute inset-2 rounded-full border-2 border-dashed border-gray-150 animate-orbit" style={{ animationDuration: "15s", animationDirection: "reverse" }} />
            <div className="absolute inset-5 rounded-full bg-gray-900 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
          </div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Ready to scan</h2>
          <p className="text-[13px] text-gray-400 mb-5 max-w-sm mx-auto">
            git-sentry runs 4 AI agents in parallel to review your code before it ships
          </p>
          <div className="flex items-center justify-center gap-3">
            <code className="bg-gray-900 text-green-400 text-[12px] px-4 py-2 rounded-lg font-mono">$ git-sentry add src/</code>
            <span className="text-gray-400 text-[11px]">or</span>
            <code className="bg-gray-900 text-green-400 text-[12px] px-4 py-2 rounded-lg font-mono">$ git-sentry push</code>
          </div>
        </div>
      )}
    </div>
  );
}

function FindingRow({ finding, index }: { finding: Finding; index: number }) {
  const styles: Record<string, { bg: string; border: string; text: string; badge: string; badgeBg: string }> = {
    critical: { bg: "bg-red-50/70", border: "border-l-red-500", text: "text-red-700", badge: "CRIT", badgeBg: "bg-red-500" },
    warning: { bg: "bg-amber-50/70", border: "border-l-amber-500", text: "text-amber-700", badge: "WARN", badgeBg: "bg-amber-500" },
    info: { bg: "bg-blue-50/50", border: "border-l-blue-400", text: "text-blue-600", badge: "INFO", badgeBg: "bg-blue-400" },
  };
  const s = styles[finding.severity] ?? styles.info;

  return (
    <div
      className={`${s.bg} border-l-[3px] ${s.border} px-4 py-2.5 border-b border-gray-100/50 animate-slide-in hover:brightness-[0.98] transition-all`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start gap-2.5">
        <span className={`${s.badgeBg} text-white text-[8px] font-bold px-1.5 py-0.5 rounded mt-0.5 shrink-0`}>
          {s.badge}
        </span>
        <div className="min-w-0 flex-1">
          <div className={`text-[12px] font-medium ${s.text} leading-snug`}>{finding.message}</div>
          <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400">
            <span className="font-medium text-gray-500">{finding.agent}</span>
            <span>&middot;</span>
            <span className="font-mono">{finding.file}{finding.line ? `:${finding.line}` : ""}</span>
          </div>
          {finding.suggestion && (
            <div className="text-[10px] text-gray-500 mt-1 flex items-start gap-1">
              <span className="text-green-600 font-medium shrink-0">Fix:</span> {finding.suggestion}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
