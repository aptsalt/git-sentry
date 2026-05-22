import { nanoid } from "nanoid";
import { OllamaClient } from "./llm/ollama.js";
import { GitHelper } from "./git.js";
import { ReviewStore } from "./store/db.js";
import { SentryWSServer } from "./server/ws.js";
import { TerminalUI } from "./ui/terminal.js";
import {
  CodeReviewerAgent,
  SecurityScannerAgent,
  TestGapAnalyzerAgent,
  DeployGatekeeperAgent,
} from "./agents/index.js";
import { ComplexityAnalyzer } from "./agents/complexity.js";
import type {
  SentryConfig,
  ReviewResult,
  ReviewSession,
  DiffFile,
} from "./types.js";
import { DEFAULT_CONFIG } from "./types.js";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import chalk from "chalk";

export class SentryOrchestrator {
  private config: SentryConfig;
  private git: GitHelper;
  private llm: OllamaClient;
  private store: ReviewStore;
  private ws: SentryWSServer;

  constructor(config: Partial<SentryConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.git = new GitHelper();
    this.llm = new OllamaClient(this.config);
    this.store = new ReviewStore();
    this.ws = new SentryWSServer(this.config);
  }

  async runAdd(files?: string[]): Promise<void> {
    // Verify we're in a git repo
    if (!(await this.git.isRepo())) {
      console.error(chalk.red("Not a git repository"));
      process.exit(1);
    }

    // Check Ollama
    const ollamaReady = await this.llm.isAvailable();
    if (!ollamaReady) {
      console.log(
        chalk.yellow(
          "Ollama not available — staging files without AI review"
        )
      );
      if (files?.length) {
        await this.git.stageFiles(files);
      }
      return;
    }

    // Stage files first
    if (files?.length) {
      await this.git.stageFiles(files);
    }

    const diff = await this.git.getStagedDiff();
    if (!diff) {
      console.log(chalk.yellow("No staged changes to review"));
      return;
    }

    const branch = await this.git.getCurrentBranch();
    const diffFiles = this.git.parseDiff(diff);
    const stagedFiles = await this.git.getStagedFiles();

    console.log(
      chalk.cyan(
        `\nReviewing ${stagedFiles.length} staged files with ${this.config.ollamaModel}...\n`
      )
    );

    // Start WS server for dashboard
    try {
      this.ws.start();
    } catch {
      // Dashboard not open — that's fine
    }

    const ui = new TerminalUI("add", branch);
    const sessionId = nanoid(10);

    this.ws.broadcast({
      type: "review:start",
      data: { id: sessionId, branch, files: stagedFiles },
    });

    // Run Code Reviewer and Security Scanner for add (lighter review)
    const reviewer = new CodeReviewerAgent(this.llm);
    const security = new SecurityScannerAgent(this.llm);

    // Set up progress callbacks
    for (const agent of [reviewer, security]) {
      agent.setProgressCallback((p) => {
        ui.updateAgent(p);
        this.ws.broadcast({ type: "agent:progress", data: p });
      });
    }

    // Initialize UI
    ui.updateAgent({
      agent: reviewer.name,
      status: "queued",
      progress: 0,
      findings: [],
    });
    ui.updateAgent({
      agent: security.name,
      status: "queued",
      progress: 0,
      findings: [],
    });

    // Run agents in parallel
    const results = await Promise.all([
      reviewer.review(diffFiles, diff),
      security.review(diffFiles, diff),
    ]);

    const overallScore =
      Math.round(
        (results.reduce((a, b) => a + b.score, 0) / results.length) * 10
      ) / 10;
    const passed = overallScore >= this.config.scoreThreshold;

    ui.showResults(results, overallScore, passed);

    // Save to DB
    const session: ReviewSession = {
      id: sessionId,
      timestamp: new Date().toISOString(),
      branch,
      command: "add",
      filesChanged: stagedFiles,
      results,
      overallScore,
      passed,
    };
    this.store.save(session);

    this.ws.broadcast({ type: "review:complete", data: session });
    this.ws.stop();
    this.store.close();
  }

  async runPush(): Promise<boolean> {
    if (!(await this.git.isRepo())) {
      console.error(chalk.red("Not a git repository"));
      process.exit(1);
    }

    const ollamaReady = await this.llm.isAvailable();
    if (!ollamaReady) {
      console.log(
        chalk.yellow("Ollama not available — pushing without AI review")
      );
      return true;
    }

    const diff = await this.git.getUnpushedDiff();
    if (!diff) {
      console.log(chalk.yellow("No unpushed changes to review"));
      return true;
    }

    const branch = await this.git.getCurrentBranch();
    const diffFiles = this.git.parseDiff(diff);
    const changedFiles = await this.git.getUnpushedFiles();

    console.log(
      chalk.cyan(
        `\nPre-push review: ${changedFiles.length} files with ${this.config.ollamaModel}...\n`
      )
    );

    try {
      this.ws.start();
    } catch {
      // Dashboard not open
    }

    const ui = new TerminalUI("push", branch);
    const sessionId = nanoid(10);

    this.ws.broadcast({
      type: "review:start",
      data: { id: sessionId, branch, files: changedFiles },
    });

    // Run all 4 agents for push (full review)
    const reviewer = new CodeReviewerAgent(this.llm);
    const security = new SecurityScannerAgent(this.llm);
    const testGap = new TestGapAnalyzerAgent(this.llm);
    const gatekeeper = new DeployGatekeeperAgent(this.llm, this.config);

    const agents = [reviewer, security, testGap];
    for (const agent of agents) {
      agent.setProgressCallback((p) => {
        ui.updateAgent(p);
        this.ws.broadcast({ type: "agent:progress", data: p });
      });
    }

    // Initialize UI for all agents
    for (const agent of [...agents, gatekeeper]) {
      ui.updateAgent({
        agent: agent.name,
        status: "queued",
        progress: 0,
        findings: [],
      });
    }

    // Run review agents in parallel
    const results = await Promise.all(
      agents.map((a) => a.review(diffFiles, diff))
    );

    // Gatekeeper evaluates
    ui.updateAgent({
      agent: gatekeeper.name,
      status: "running",
      progress: 50,
      findings: [],
    });

    const gate = gatekeeper.evaluate(results);

    ui.updateAgent({
      agent: gatekeeper.name,
      status: "done",
      progress: 100,
      findings: [],
    });

    // Add gatekeeper result
    const gateResult: ReviewResult = {
      agent: gatekeeper.name,
      score: gate.passed ? 10 : 0,
      findings: [],
      summary: gate.passed ? "Push approved" : "Push blocked",
      durationMs: 0,
    };
    results.push(gateResult);

    ui.showResults(results, gate.overallScore, gate.passed);

    // Save
    const session: ReviewSession = {
      id: sessionId,
      timestamp: new Date().toISOString(),
      branch,
      command: "push",
      filesChanged: changedFiles,
      results,
      overallScore: gate.overallScore,
      passed: gate.passed,
    };
    this.store.save(session);

    this.ws.broadcast({ type: "review:complete", data: session });
    this.ws.stop();
    this.store.close();

    if (!gate.passed) {
      console.log(
        chalk.red.bold(
          "\nPush blocked by git-sentry. Fix critical issues before pushing.\n"
        )
      );
    }

    // Generate complexity markers for CI — only complex files get Sonnet tokens
    if (gate.passed) {
      this.generateMarkers(diffFiles, results, branch);
    }

    return gate.passed;
  }

  private generateMarkers(
    diffFiles: DiffFile[],
    results: ReviewResult[],
    branch: string
  ): void {
    try {
      const analyzer = new ComplexityAnalyzer();
      const commit = execSync("git rev-parse HEAD", { encoding: "utf-8" }).trim();
      const markers = analyzer.generateMarkers(diffFiles, results, branch, commit);

      if (markers.complexFiles.length === 0) {
        console.log(
          chalk.green(
            `\n  CI optimization: All ${markers.totalFiles} files handled locally. Sonnet tokens: 0`
          )
        );
        return;
      }

      // Write markers to .git-sentry/ in the repo root
      const gitRoot = execSync("git rev-parse --show-toplevel", {
        encoding: "utf-8",
      }).trim();
      const sentryDir = join(gitRoot, ".git-sentry");
      if (!existsSync(sentryDir)) {
        mkdirSync(sentryDir, { recursive: true });
      }

      const markersPath = join(sentryDir, "markers.json");
      writeFileSync(markersPath, JSON.stringify(markers, null, 2));

      // Show summary
      console.log(chalk.cyan("\n  CI Complexity Markers:"));
      console.log(
        chalk.gray(
          `    ${markers.totalFiles} total files | ${markers.markedFiles} marked for Sonnet | ${markers.totalFiles - markers.markedFiles} skip`
        )
      );
      console.log(
        chalk.green(
          `    ~${markers.estimatedTokensSaved.toLocaleString()} tokens saved`
        )
      );

      for (const cf of markers.complexFiles) {
        const funcs = cf.functions?.length
          ? ` [${cf.functions.join(", ")}]`
          : "";
        console.log(
          chalk.yellow(`    -> ${cf.file} (${cf.score}/10)${funcs}`)
        );
        console.log(chalk.gray(`       ${cf.reason}`));
      }

      console.log(
        chalk.gray(`\n    Markers written to .git-sentry/markers.json`)
      );
    } catch {
      // Non-critical — don't block the push if markers fail
    }
  }
}
