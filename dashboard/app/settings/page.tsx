"use client";

export default function SettingsPage() {
  const settings = [
    { label: "Ollama URL", value: "http://localhost:11434" },
    { label: "Model", value: "qwen2.5-coder:14b" },
    { label: "Score Threshold", value: "6/10" },
    { label: "Dashboard Port", value: "3300" },
    { label: "WebSocket Port", value: "3301" },
    { label: "Cloud Review (Claude)", value: "Disabled" },
    { label: "Max File Size", value: "50,000 chars" },
  ];

  const agents = [
    { name: "Code Reviewer", desc: "Logic errors, bugs, anti-patterns", runOn: "add, push" },
    { name: "Security Scanner", desc: "OWASP Top 10, secrets, vulns", runOn: "add, push" },
    { name: "Test Gap Analyzer", desc: "Coverage gaps, missing tests", runOn: "push" },
    { name: "Deploy Gatekeeper", desc: "Score aggregation, pass/block", runOn: "push" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-light">
          <strong className="font-semibold">Settings</strong>
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--gray-70)" }}>
          Configure git-sentry behavior
        </p>
      </div>

      <div className="border" style={{ borderColor: "var(--gray-20)" }}>
        {settings.map((s, i) => (
          <div
            key={s.label}
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: i < settings.length - 1 ? "1px solid var(--gray-20)" : "none" }}
          >
            <span className="text-sm font-medium" style={{ color: "var(--gray-100)" }}>{s.label}</span>
            <code
              className="text-sm px-3 py-1"
              style={{ background: "var(--gray-100)", color: "#78a9ff", borderRadius: 0 }}
            >
              {s.value}
            </code>
          </div>
        ))}
      </div>

      <div>
        <h3
          className="text-[11px] font-semibold uppercase tracking-widest mb-3"
          style={{ color: "var(--gray-50)" }}
        >
          Agent Configuration
        </h3>
        <div className="grid grid-cols-2 gap-0">
          {agents.map((agent) => (
            <div key={agent.name} className="border p-5" style={{ borderColor: "var(--gray-20)" }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold" style={{ color: "var(--gray-100)" }}>
                  {agent.name}
                </span>
                <div className="w-2 h-2 rounded-full" style={{ background: "var(--green-50)" }} />
              </div>
              <div className="text-xs" style={{ color: "var(--gray-70)" }}>{agent.desc}</div>
              <div className="text-xs mt-2 font-medium" style={{ color: "var(--blue-60)" }}>
                Runs on: {agent.runOn}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3
          className="text-[11px] font-semibold uppercase tracking-widest mb-3"
          style={{ color: "var(--gray-50)" }}
        >
          CLI Commands
        </h3>
        <div className="border p-5 space-y-2 text-sm" style={{ background: "var(--gray-100)", borderColor: "var(--gray-20)" }}>
          {[
            ["git sentry add <files>", "Stage + AI review"],
            ["git sentry push", "Full review + push"],
            ["git sentry install", "Install git hooks"],
            ["git sentry uninstall", "Remove hooks"],
            ["git sentry status", "Show config + stats"],
            ["git sentry dashboard", "Open web UI"],
          ].map(([cmd, desc]) => (
            <div key={cmd} className="flex gap-4">
              <code style={{ color: "#78a9ff" }}>{cmd}</code>
              <span style={{ color: "var(--gray-30)" }}>{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
