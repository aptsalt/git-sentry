export default function GuidePage() {
  return (
    <div className="space-y-8 max-w-[720px]">
      <div>
        <h1 className="text-3xl font-light">
          <strong className="font-semibold">Usage Guide</strong>
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--gray-70)" }}>
          How to use git-sentry for local AI code review and CI/CD integration.
        </p>
      </div>

      <Section title="Installation">
        <Step n={1} title="Clone and build">
          <Code>{`git clone https://github.com/aptsalt/git-sentry.git
cd git-sentry && npm install
cd cli && npm run build && npm link`}</Code>
        </Step>
        <Step n={2} title="Verify Ollama">
          <Code>{`ollama list                    # check models
ollama pull qwen2.5-coder:14b  # if needed
git-sentry status              # verify connection`}</Code>
        </Step>
        <Step n={3} title="Install hooks in any repo">
          <Code>{`cd /path/to/your/project
git-sentry install`}</Code>
        </Step>
      </Section>

      <Section title="Daily Usage">
        <H3>git sentry add</H3>
        <P>Stages files + runs Code Reviewer and Security Scanner. Informational only -- never blocks staging.</P>
        <Code>{`git-sentry add src/auth.ts src/api/users.ts`}</Code>

        <H3>git sentry push</H3>
        <P>Runs all 4 agents. Blocks push if score &lt; 6/10 or any critical findings.</P>
        <Code>{`git-sentry push           # full review + push
git-sentry push --force   # bypass review`}</Code>
      </Section>

      <Section title="Severity Levels">
        <div className="space-y-3">
          <SeverityRow icon="X" label="CRITICAL" color="var(--red-60)" bg="#fff1f1" desc="Blocks push. SQL injection, hardcoded secrets, XSS." points="-2.0" />
          <SeverityRow icon="!" label="WARNING" color="#b28600" bg="#fcf4d6" desc="Counts against score. Missing tests, weak patterns." points="-1.0" />
          <SeverityRow icon="i" label="INFO" color="var(--blue-60)" bg="#edf5ff" desc="Suggestions only. Naming, minor optimizations." points="-0.3" />
        </div>
      </Section>

      <Section title="Pass / Block Rules">
        <Table
          headers={["Condition", "Result"]}
          rows={[
            ["Score >= 6 AND zero criticals", "PASS -- push proceeds"],
            ["Score < 6 OR any critical", "BLOCK -- push rejected"],
            ["--force flag", "BYPASS -- skips review"],
          ]}
        />
      </Section>

      <Section title="Commands Reference">
        <Table
          headers={["Command", "Description", "Agents"]}
          rows={[
            ["git-sentry add <files>", "Stage + quick review", "Reviewer, Scanner"],
            ["git-sentry push", "Full review + push", "All 4"],
            ["git-sentry push --force", "Skip review", "None"],
            ["git-sentry status", "Config + stats", "None"],
            ["git-sentry install", "Install git hooks", "None"],
            ["git-sentry uninstall", "Remove hooks", "None"],
            ["git-sentry dashboard", "Open web UI", "None"],
          ]}
        />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pt-8 border-t" style={{ borderColor: "var(--gray-20)" }}>
      <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--gray-100)" }}>{title}</h2>
      {children}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 mb-4 p-4 border-l-[3px]" style={{ borderColor: "var(--blue-60)", background: "var(--gray-10)" }}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0" style={{ background: "var(--blue-60)" }}>{n}</div>
      <div className="flex-1">
        <div className="font-semibold text-sm" style={{ color: "var(--gray-100)" }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="text-[13px] leading-relaxed mt-2 p-4 overflow-x-auto border-l-[3px]" style={{ background: "var(--gray-100)", color: "#f4f4f4", borderColor: "var(--blue-60)", borderRadius: 0 }}>
      {children}
    </pre>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-base font-semibold mt-6 mb-2" style={{ color: "var(--gray-90)" }}>{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm mb-3" style={{ color: "var(--gray-70)", lineHeight: 1.7 }}>{children}</p>;
}

function SeverityRow({ icon, label, color, bg, desc, points }: { icon: string; label: string; color: string; bg: string; desc: string; points: string }) {
  return (
    <div className="flex items-center gap-4 p-3 border-b" style={{ borderColor: "var(--gray-20)" }}>
      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{ background: color }}>{icon}</span>
      <div className="flex-1">
        <span className="font-semibold text-sm">{label}</span>
        <span className="text-xs ml-2" style={{ color: "var(--gray-50)" }}>{points}/finding</span>
        <div className="text-xs mt-0.5" style={{ color: "var(--gray-70)" }}>{desc}</div>
      </div>
    </div>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ background: "var(--gray-10)" }}>
          {headers.map((h) => (
            <th key={h} className="text-left p-3 text-[11px] font-semibold uppercase tracking-wider border-b-2" style={{ color: "var(--gray-70)", borderColor: "var(--gray-100)" }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="hover:bg-[var(--gray-10)]">
            {row.map((cell, j) => (
              <td key={j} className="p-3 border-b" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>
                {j === 0 ? <code className="text-xs px-1" style={{ background: "var(--gray-10)" }}>{cell}</code> : cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
