export default function DemoPlaybookPage() {
  return (
    <div className="p-8 max-w-[760px]">
      <h1 className="text-2xl font-semibold text-gray-900 mb-1">Demo Playbook</h1>
      <p className="text-sm text-gray-400 mb-8">Step-by-step live demo for interviews. 8-10 minutes.</p>

      {/* Pre-setup */}
      <Section title="Pre-Interview Setup" subtitle="5 min before">
        <Code>{`# Terminal 1: playground repo
cd ~/brainrot-index

# Terminal 2: dashboard
cd ~/git-sentry/dashboard && npm run dev

# Browser tabs:
#   localhost:3300          (Overview)
#   localhost:3300/reviews  (History)

# Verify
git-sentry status`}</Code>
        <Code>{`# Pre-create vulnerability file (don't commit)
cat > ~/brainrot-index/src/demo-vuln.ts << 'EOF'
import { db } from "./lib/db";
const API_KEY = "sk-proj-abc123def456ghi789";
export async function getUser(id: string) {
  return db.query(\`SELECT * FROM users WHERE id = '\${id}'\`);
}
export function render(input: string) {
  document.getElementById("app")!.innerHTML = input;
}
EOF`}</Code>
      </Section>

      {/* Act 1 */}
      <Act n={1} title="The Problem" time="30s" color="gray">
        <Quote>Every team has this problem. Code gets pushed, PR review happens hours later, and security issues slip through. I built git-sentry to solve this -- AI reviews your code the moment you stage it. Locally, for free, in 5 seconds.</Quote>
      </Act>

      {/* Act 2 */}
      <Act n={2} title="Live git sentry add" time="2 min" color="blue">
        <Code>{`git-sentry add src/demo-vuln.ts`}</Code>
        <p className="text-sm text-gray-500 mb-3">Terminal lights up: progress bars, agents scanning, then findings appear:</p>
        <div className="flex gap-2 flex-wrap mb-3">
          <Tag color="red">SQL injection</Tag>
          <Tag color="red">Hardcoded API key</Tag>
          <Tag color="red">XSS via innerHTML</Tag>
          <Tag color="amber">Score: 0.7/10 BLOCK</Tag>
        </div>
        <Quote>Three critical findings in 5 seconds. Zero cost -- Ollama runs on my RTX 4090. The code never left my machine.</Quote>
      </Act>

      {/* Act 3 */}
      <Act n={3} title="Dashboard Tour" time="1.5 min" color="purple">
        <p className="text-sm text-gray-500 mb-2">Switch to browser -- show Overview, then History.</p>
        <Checklist items={[
          "Score ring + stats from real SQLite data",
          "Expand a review -- agent scores, files, findings with file:line",
          "Show BLOCKED (red) vs PASSED (green) reviews",
        ]} />
        <Quote>Every review persists to SQLite. The dashboard connects via WebSocket for real-time progress.</Quote>
      </Act>

      {/* Act 4 */}
      <Act n={4} title="git sentry push with 4 agents" time="2 min" color="green">
        <Code>{`rm src/demo-vuln.ts
git-sentry add src/components/nav.tsx
git commit -m "feat: update nav"
git-sentry push`}</Code>
        <Quote>Push triggers all 4 agents in parallel: Code Reviewer, Security Scanner, Test Gap Analyzer, Deploy Gatekeeper. The Gatekeeper has a zero-tolerance rule -- even one critical finding blocks the push.</Quote>
      </Act>

      {/* Act 5 */}
      <Act n={5} title="Smart Token Optimization" time="2 min" color="amber">
        <p className="text-sm text-gray-500 mb-2">Open the Smart CI page in the dashboard.</p>
        <Quote>The local model is 14B params -- good but not perfect. When we push, a Complexity Analyzer scores each file. Auth code, payment logic, crypto get flagged in markers.json. In CI, Claude only reviews those complex files. Simple utilities? Already covered locally. This cuts API costs by 75%.</Quote>
      </Act>

      {/* Act 6 */}
      <Act n={6} title="CI/CD Pipeline" time="1 min" color="blue">
        <p className="text-sm text-gray-500 mb-2">Open CI/CD page.</p>
        <Quote>Three parallel GitHub Actions jobs: Claude deep review, secret scanning, test coverage. The AI review runs in smart mode -- only complex files, with local context passed to Claude.</Quote>
      </Act>

      {/* Act 7 */}
      <Act n={7} title="Close" time="30s" color="gray">
        <Quote>Two layers: local catches 80% for free, cloud catches the remaining 20% on complex code. Four specialized agents, real-time dashboard, smart token routing. TypeScript, Ollama, Next.js, GitHub Actions, Claude API.</Quote>
      </Act>

      {/* FAQ */}
      <div className="mt-10 pt-8 border-t border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">If They Ask...</h2>
        <div className="space-y-3">
          <FAQ q="How does scoring work?" a="Each agent starts at 10. -2/critical, -1/warning, -0.3/info. Zero-tolerance: 1 critical = blocked regardless of score." />
          <FAQ q="How do agents communicate?" a="They don't. Fan-out/fan-in. Orchestrator runs them in parallel with Promise.all, Gatekeeper aggregates. Independent failure." />
          <FAQ q="What if Ollama is down?" a="Graceful degradation. Files stage/push normally. Security Scanner Phase 1 (regex) still runs without LLM." />
          <FAQ q="How would you scale this?" a="Replace SQLite with Supabase. Shared config via .git-sentry.yml. GitHub App for auto-install. Team analytics." />
          <FAQ q="Why not just use Copilot?" a="Different layer. Copilot is a coding assistant. git-sentry is a review gate that blocks bad pushes and integrates into CI/CD." />
          <FAQ q="Cost at scale?" a="Local: $0. Smart CI: ~$0.005/review. 50 PRs/day = $7.50/month vs $30/month full mode." />
          <FAQ q="Show me the code" a="Open cli/src/orchestrator.ts -- the Promise.all fan-out. Open cli/src/agents/security.ts -- dual-phase detection." />
          <FAQ q="False positives?" a="Score threshold is configurable (default 6). --force bypasses. Dual-phase reduces FPs vs pure LLM." />
        </div>
      </div>

      {/* Cleanup */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">After Demo</h2>
        <Code>{`cd ~/brainrot-index
rm -f src/demo-vuln.ts
git checkout -- .`}</Code>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 pb-8 border-b border-gray-200">
      <div className="flex items-baseline gap-3 mb-3">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <span className="text-xs text-gray-400">{subtitle}</span>
      </div>
      {children}
    </div>
  );
}

function Act({ n, title, time, color, children }: { n: number; title: string; time: string; color: string; children: React.ReactNode }) {
  const colors: Record<string, string> = { blue: "#3b82f6", green: "#22c55e", red: "#ef4444", amber: "#f59e0b", purple: "#a855f7", gray: "#6b7280" };
  return (
    <div className="mb-6 pl-5 border-l-2" style={{ borderColor: colors[color] ?? "#e5e5e5" }}>
      <div className="flex items-center gap-3 mb-2">
        <span className="text-[11px] font-bold text-white px-2 py-0.5 rounded-md" style={{ background: colors[color] }}>
          ACT {n}
        </span>
        <span className="text-sm font-semibold text-gray-900">{title}</span>
        <span className="text-[11px] text-gray-400">{time}</span>
      </div>
      {children}
    </div>
  );
}

function Quote({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gray-50 rounded-lg px-4 py-3 text-[13px] text-gray-600 italic border-l-2 border-gray-300 mb-3">
      {children}
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="bg-gray-900 text-gray-100 text-[12px] leading-relaxed rounded-lg p-4 mb-3 overflow-x-auto font-mono">
      {children}
    </pre>
  );
}

function Tag({ children, color }: { children: React.ReactNode; color: "red" | "amber" | "green" | "blue" }) {
  const styles: Record<string, string> = { red: "bg-red-50 text-red-600", amber: "bg-amber-50 text-amber-700", green: "bg-green-50 text-green-700", blue: "bg-blue-50 text-blue-700" };
  return <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${styles[color]}`}>{children}</span>;
}

function Checklist({ items }: { items: string[] }) {
  return (
    <div className="space-y-1.5 mb-3">
      {items.map((item) => (
        <div key={item} className="flex items-start gap-2 text-[13px] text-gray-600">
          <span className="text-green-500 mt-0.5">+</span>
          {item}
        </div>
      ))}
    </div>
  );
}

function FAQ({ q, a }: { q: string; a: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 p-4 shadow-sm">
      <div className="text-[13px] font-semibold text-gray-900 mb-1">&ldquo;{q}&rdquo;</div>
      <div className="text-[12px] text-gray-500">{a}</div>
    </div>
  );
}
