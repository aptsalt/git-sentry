export default function CICDGuidePage() {
  return (
    <div className="space-y-8 max-w-[720px]">
      <div>
        <h1 className="text-3xl font-light"><strong className="font-semibold">CI/CD Integration</strong></h1>
        <p className="text-sm mt-1" style={{ color: "var(--gray-70)" }}>How the cloud layer works with GitHub Actions.</p>
      </div>

      <div className="p-6 border" style={{ borderColor: "var(--gray-20)", background: "var(--gray-10)" }}>
        <div className="text-[11px] font-semibold uppercase tracking-widest mb-4" style={{ color: "var(--gray-50)" }}>Pipeline Flow</div>
        <div className="flex items-center gap-2 flex-wrap">
          {["PR Opened", "->", "AI Review (Claude)", "->", "Security Scan", "->", "Test Coverage", "->", "Merge Ready"].map((item, i) =>
            item === "->" ? (
              <span key={i} className="text-lg" style={{ color: "var(--gray-30)" }}>{">"}</span>
            ) : (
              <span key={i} className="px-3 py-2 border text-xs font-medium" style={{ borderColor: "var(--gray-20)", color: "var(--gray-80)" }}>{item}</span>
            )
          )}
        </div>
      </div>

      <Section title="The 3 CI Jobs">
        <Job title="Job 1: AI Review (Claude Sonnet)" color="var(--purple-60)">
          Sends PR diff to Claude API. Posts review as a PR comment with findings, suggestions, and score. In Smart Mode, a rule-based classifier run by the job selects the files to send; if it selects none, the whole diff is sent.
        </Job>
        <Job title="Job 2: Security Scan" color="var(--red-60)">
          Regex patterns for API keys (OpenAI, AWS, GitHub tokens, private keys). Plus npm audit for dependency vulnerabilities. Fails on any match.
        </Job>
        <Job title="Job 3: Test Coverage" color="var(--teal-50)">
          Auto-detects Vitest or Jest. Runs test suite with coverage reporting.
        </Job>
      </Section>

      <Section title="Setup">
        <pre className="text-[13px] p-4 border-l-[3px]" style={{ background: "var(--gray-100)", color: "#f4f4f4", borderColor: "var(--blue-60)" }}>
{`# 1. Copy workflow to your repo
cp ~/git-sentry/.github/workflows/ci-agent.yml .github/workflows/

# 2. Add API key to GitHub Secrets
gh secret set ANTHROPIC_API_KEY --body "sk-ant-api03-..."

# 3. Open a PR — CI triggers automatically
git-sentry push && gh pr create`}
        </pre>
      </Section>

      <div className="border-l-[3px] p-4" style={{ borderColor: "var(--blue-60)", background: "#edf5ff" }}>
        <div className="text-sm font-semibold mb-1" style={{ color: "var(--gray-100)" }}>No API key? No problem.</div>
        <div className="text-xs" style={{ color: "var(--gray-70)" }}>
          The AI Review job has <code className="px-1" style={{ background: "var(--gray-10)" }}>if: env.ANTHROPIC_API_KEY != {"''"}</code>. If no key is set, it silently skips. Security Scan and Test Coverage still run.
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pt-6 border-t" style={{ borderColor: "var(--gray-20)" }}>
      <h2 className="text-xl font-semibold mb-4" style={{ color: "var(--gray-100)" }}>{title}</h2>
      {children}
    </div>
  );
}

function Job({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="border-l-[3px] p-4 mb-3" style={{ borderColor: color, background: "var(--gray-10)" }}>
      <div className="text-sm font-semibold mb-1" style={{ color: "var(--gray-100)" }}>{title}</div>
      <div className="text-xs" style={{ color: "var(--gray-70)", lineHeight: 1.7 }}>{children}</div>
    </div>
  );
}
