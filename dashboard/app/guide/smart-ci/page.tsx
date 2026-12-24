export default function SmartCIPage() {
  const signals = [
    { signal: "Auth/security-critical code", weight: "+3", color: "var(--red-60)", bg: "#ffd7d9" },
    { signal: "Payment/financial code", weight: "+3", color: "var(--red-60)", bg: "#ffd7d9" },
    { signal: "Cryptographic code", weight: "+3", color: "var(--red-60)", bg: "#ffd7d9" },
    { signal: "Complex async patterns", weight: "+2", color: "#b28600", bg: "#fcf4d6" },
    { signal: "Database operations", weight: "+2", color: "#b28600", bg: "#fcf4d6" },
    { signal: "Concurrency patterns", weight: "+2", color: "#b28600", bg: "#fcf4d6" },
    { signal: "Security-sensitive path", weight: "+2", color: "#b28600", bg: "#fcf4d6" },
    { signal: "Large diff (100+ lines)", weight: "+2", color: "#b28600", bg: "#fcf4d6" },
    { signal: "Cross-module imports", weight: "+1", color: "var(--blue-60)", bg: "#d0e2ff" },
    { signal: "Single-agent finding", weight: "+1", color: "var(--blue-60)", bg: "#d0e2ff" },
  ];

  return (
    <div className="space-y-8 max-w-[720px]">
      <div>
        <h1 className="text-3xl font-light"><strong className="font-semibold">Smart Token Optimization</strong></h1>
        <p className="text-sm mt-1" style={{ color: "var(--gray-70)" }}>
          In CI, a rule-based classifier picks which changed files are sent to Claude. No saving has been measured.
        </p>
      </div>

      {/* Flow diagram */}
      <div className="p-6 border" style={{ borderColor: "var(--gray-20)", background: "var(--gray-10)" }}>
        <div className="text-[11px] font-semibold uppercase tracking-widest mb-4" style={{ color: "var(--gray-50)" }}>How it works</div>
        <div className="space-y-3">
          <FlowRow label="Pull request" items={["CI takes the PR diff", "Complexity Analyzer runs (no model)"]} />
          <div className="text-center text-lg" style={{ color: "var(--gray-30)" }}>|</div>
          <FlowRow label="markers.json" items={[
            { text: "Files scoring 3 or more", color: "var(--red-60)" },
            { text: "Other files left out", color: "var(--green-50)" },
          ]} />
          <div className="text-center text-lg" style={{ color: "var(--gray-30)" }}>|</div>
          <FlowRow label="CI (Claude)" items={[
            { text: "Reviews the selected files", color: "var(--blue-60)" },
            { text: "Whole diff if none are selected", color: "var(--gray-70)" },
          ]} />
        </div>
      </div>

      {/* Signals table */}
      <div className="pt-6 border-t" style={{ borderColor: "var(--gray-20)" }}>
        <h2 className="text-xl font-semibold mb-4">Complexity Signals</h2>
        <p className="text-sm mb-4" style={{ color: "var(--gray-70)" }}>
          Files scoring <strong>3 or above</strong> are marked for Sonnet review.
        </p>
        <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--gray-10)" }}>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Signal</th>
              <th className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ borderColor: "var(--gray-100)", color: "var(--gray-70)" }}>Weight</th>
            </tr>
          </thead>
          <tbody>
            {signals.map((s) => (
              <tr key={s.signal} className="hover:bg-[var(--gray-10)]">
                <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>{s.signal}</td>
                <td className="p-3 border-b" style={{ borderColor: "var(--gray-20)" }}>
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: s.bg, color: s.color }}>{s.weight}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-l-[3px] p-4" style={{ borderColor: "var(--blue-60)", background: "#edf5ff" }}>
        <div className="text-sm font-semibold mb-1">Interview talking point</div>
        <div className="text-xs" style={{ color: "var(--gray-70)", lineHeight: 1.7 }}>
          &quot;I built a rule-based router that looks for auth, crypto, concurrency and large diffs, and sends only those files to the cloud model. I have not measured what it saves or what it misses.&quot;
        </div>
      </div>
    </div>
  );
}

function FlowRow({ label, items }: { label: string; items: (string | { text: string; color: string })[] }) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-28 text-right text-[11px] font-semibold uppercase tracking-wider shrink-0" style={{ color: "var(--gray-50)" }}>{label}</div>
      <div className="flex gap-2 flex-wrap">
        {items.map((item, i) => {
          const text = typeof item === "string" ? item : item.text;
          const color = typeof item === "string" ? "var(--gray-80)" : item.color;
          return (
            <span key={i} className="px-3 py-2 border text-xs font-medium" style={{ borderColor: color, color }}>{text}</span>
          );
        })}
      </div>
    </div>
  );
}
