export default function AgentsGuidePage() {
  const agents = [
    { name: "Code Reviewer", tag: "add + push", color: "var(--blue-60)", bg: "#d0e2ff", desc: "Logic errors, bugs, anti-patterns, N+1 queries, incorrect async/await, performance issues, confusing naming." },
    { name: "Security Scanner", tag: "add + push", color: "var(--red-60)", bg: "#ffd7d9", desc: "Dual-phase: instant regex (secrets, eval, innerHTML, SQL concat) + LLM deep analysis (OWASP Top 10, auth gaps, SSRF)." },
    { name: "Test Gap Analyzer", tag: "push only", color: "var(--purple-60)", bg: "#e8daff", desc: "Identifies source files changed without corresponding test files. Flags untested code paths, missing edge case coverage." },
    { name: "Deploy Gatekeeper", tag: "push only", color: "var(--green-50)", bg: "#defbe6", desc: "Aggregates all agent scores. Blocks if score < threshold OR any critical findings. Final pass/block decision." },
  ];

  return (
    <div className="space-y-8 max-w-[720px]">
      <div>
        <h1 className="text-3xl font-light"><strong className="font-semibold">The 4 Agents</strong></h1>
        <p className="text-sm mt-1" style={{ color: "var(--gray-70)" }}>Each agent has a focused role, runs in parallel, reports independently.</p>
      </div>

      <div className="grid grid-cols-2 gap-0">
        {agents.map((a) => (
          <div key={a.name} className="border p-5" style={{ borderColor: "var(--gray-20)" }}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm" style={{ color: "var(--gray-100)" }}>{a.name}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-medium" style={{ background: a.bg, color: a.color }}>{a.tag}</span>
            </div>
            <p className="text-xs" style={{ color: "var(--gray-70)", lineHeight: 1.6 }}>{a.desc}</p>
          </div>
        ))}
      </div>

      <div className="pt-6 border-t" style={{ borderColor: "var(--gray-20)" }}>
        <h2 className="text-xl font-semibold mb-4">Security Scanner: Dual-Phase</h2>
        <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--gray-10)" }}>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Phase</th>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Method</th>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Speed</th>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Catches</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)" }}><span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: "#defbe6", color: "#0e6027" }}>Phase 1</span></td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>Static regex</td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>&lt;100ms</td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>API keys, tokens, eval(), innerHTML, SQL concat</td>
            </tr>
            <tr>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)" }}><span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: "#d0e2ff", color: "var(--blue-70)" }}>Phase 2</span></td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>LLM analysis</td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>2-4s</td>
              <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>Auth gaps, SSRF, business logic, context-dependent vulns</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="pt-6 border-t" style={{ borderColor: "var(--gray-20)" }}>
        <h2 className="text-xl font-semibold mb-4">Scoring Algorithm</h2>
        <div className="border-l-[3px] p-4" style={{ borderColor: "var(--red-60)", background: "#fff1f1" }}>
          <div className="text-sm font-semibold mb-1">Zero-tolerance for critical findings</div>
          <div className="text-xs" style={{ color: "var(--gray-70)" }}>
            Even if the average score is 9.5/10, a single CRITICAL finding blocks the push. This prevents high quality scores from masking security vulnerabilities.
          </div>
        </div>
      </div>
    </div>
  );
}
