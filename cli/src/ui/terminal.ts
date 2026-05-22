import chalk from "chalk";
import logUpdate from "log-update";
import type { AgentProgress, Finding, ReviewResult } from "../types.js";

const AGENT_ICONS: Record<string, string> = {
  "Code Reviewer": "R",
  "Security Scanner": "S",
  "Test Gap Analyzer": "T",
  "Deploy Gatekeeper": "G",
};

const STATUS_ICONS: Record<string, string> = {
  queued: "-",
  running: "*",
  done: "+",
  error: "!",
};

function progressBar(percent: number, width = 30): string {
  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;
  const bar = chalk.green("█".repeat(filled)) + chalk.gray("░".repeat(empty));
  return `${bar} ${String(percent).padStart(3)}%`;
}

function severityColor(severity: string): (text: string) => string {
  switch (severity) {
    case "critical":
      return chalk.red;
    case "warning":
      return chalk.yellow;
    default:
      return chalk.blue;
  }
}

function severityIcon(severity: string): string {
  switch (severity) {
    case "critical":
      return chalk.red("X");
    case "warning":
      return chalk.yellow("!");
    default:
      return chalk.blue("i");
  }
}

export class TerminalUI {
  private agentStates: Map<string, AgentProgress> = new Map();
  private findings: Finding[] = [];
  private startTime = Date.now();
  private command: string;
  private branch: string;

  constructor(command: string, branch: string) {
    this.command = command;
    this.branch = branch;
  }

  updateAgent(progress: AgentProgress): void {
    this.agentStates.set(progress.agent, progress);
    this.findings = Array.from(this.agentStates.values()).flatMap(
      (a) => a.findings
    );
    this.render();
  }

  private render(): void {
    const elapsed = ((Date.now() - this.startTime) / 1000).toFixed(1);
    const lines: string[] = [];

    // Header
    lines.push(
      chalk.cyan(
        `┌─ git-sentry ${this.command} ${"─".repeat(42)}┐`
      )
    );
    lines.push(
      chalk.cyan("│") +
        `  Branch: ${chalk.white.bold(this.branch)}` +
        " ".repeat(Math.max(0, 49 - this.branch.length)) +
        chalk.cyan("│")
    );
    lines.push(chalk.cyan(`├─ Agents ${"─".repeat(46)}┤`));

    // Agent progress
    for (const [name, state] of this.agentStates) {
      const icon = STATUS_ICONS[state.status] ?? "-";
      const statusColor =
        state.status === "done"
          ? chalk.green
          : state.status === "error"
            ? chalk.red
            : state.status === "running"
              ? chalk.yellow
              : chalk.gray;

      const line = `  ${statusColor(`[${icon}]`)} ${name.padEnd(20)} ${progressBar(state.progress)}`;
      lines.push(chalk.cyan("│") + line + chalk.cyan("│"));

      if (state.currentFile && state.status === "running") {
        lines.push(
          chalk.cyan("│") +
            chalk.gray(`      scanning: ${state.currentFile}`.padEnd(55)) +
            chalk.cyan("│")
        );
      }
    }

    // Findings
    if (this.findings.length > 0) {
      lines.push(chalk.cyan(`├─ Findings ${"─".repeat(44)}┤`));
      const recentFindings = this.findings.slice(-8);
      for (const f of recentFindings) {
        const loc = f.line ? `${f.file}:${f.line}` : f.file;
        const msg = `  ${severityIcon(f.severity)} ${loc} — ${f.message}`;
        lines.push(
          chalk.cyan("│") +
            severityColor(f.severity)(msg.slice(0, 55).padEnd(55)) +
            chalk.cyan("│")
        );
      }
      if (this.findings.length > 8) {
        lines.push(
          chalk.cyan("│") +
            chalk.gray(
              `  ... and ${this.findings.length - 8} more`.padEnd(55)
            ) +
            chalk.cyan("│")
        );
      }
    }

    // Footer
    lines.push(chalk.cyan(`├${"─".repeat(56)}┤`));
    const criticals = this.findings.filter(
      (f) => f.severity === "critical"
    ).length;
    const warnings = this.findings.filter(
      (f) => f.severity === "warning"
    ).length;
    lines.push(
      chalk.cyan("│") +
        `  ${chalk.red(`${criticals} critical`)}  ${chalk.yellow(`${warnings} warning`)}  ${chalk.gray(`${elapsed}s elapsed`)}`.padEnd(
          64
        ) +
        chalk.cyan("│")
    );
    lines.push(chalk.cyan(`└${"─".repeat(56)}┘`));

    logUpdate(lines.join("\n"));
  }

  showResults(results: ReviewResult[], overallScore: number, passed: boolean): void {
    logUpdate.done();

    console.log("");
    console.log(
      chalk.cyan(`┌─ Review Complete ${"─".repeat(38)}┐`)
    );

    for (const result of results) {
      const scoreColor =
        result.score >= 8
          ? chalk.green
          : result.score >= 6
            ? chalk.yellow
            : chalk.red;
      console.log(
        chalk.cyan("│") +
          `  ${(AGENT_ICONS[result.agent] ?? "?") + " " + result.agent.padEnd(22)} ${scoreColor(`${result.score}/10`)}  ${chalk.gray(`${(result.durationMs / 1000).toFixed(1)}s`)}`.padEnd(
            64
          ) +
          chalk.cyan("│")
      );
    }

    console.log(chalk.cyan(`├${"─".repeat(56)}┤`));

    const overallColor =
      overallScore >= 8
        ? chalk.green
        : overallScore >= 6
          ? chalk.yellow
          : chalk.red;
    const statusText = passed
      ? chalk.green.bold("PASS")
      : chalk.red.bold("BLOCK");

    console.log(
      chalk.cyan("│") +
        `  Overall: ${overallColor.bold(`${overallScore}/10`)}  Status: ${statusText}`.padEnd(
          64
        ) +
        chalk.cyan("│")
    );
    console.log(chalk.cyan(`└${"─".repeat(56)}┘`));

    // Print all findings grouped by severity
    const allFindings = results.flatMap((r) => r.findings);
    if (allFindings.length > 0) {
      console.log("");
      const criticals = allFindings.filter((f) => f.severity === "critical");
      const warnings = allFindings.filter((f) => f.severity === "warning");
      const infos = allFindings.filter((f) => f.severity === "info");

      if (criticals.length > 0) {
        console.log(chalk.red.bold(`  CRITICAL (${criticals.length}):`));
        for (const f of criticals) {
          const loc = f.line ? `${f.file}:${f.line}` : f.file;
          console.log(chalk.red(`    X ${loc}`));
          console.log(chalk.red(`      ${f.message}`));
          if (f.suggestion) {
            console.log(chalk.gray(`      -> ${f.suggestion}`));
          }
        }
      }

      if (warnings.length > 0) {
        console.log(chalk.yellow.bold(`\n  WARNINGS (${warnings.length}):`));
        for (const f of warnings) {
          const loc = f.line ? `${f.file}:${f.line}` : f.file;
          console.log(chalk.yellow(`    ! ${loc}`));
          console.log(chalk.yellow(`      ${f.message}`));
          if (f.suggestion) {
            console.log(chalk.gray(`      -> ${f.suggestion}`));
          }
        }
      }

      if (infos.length > 0) {
        console.log(chalk.blue.bold(`\n  INFO (${infos.length}):`));
        for (const f of infos) {
          const loc = f.line ? `${f.file}:${f.line}` : f.file;
          console.log(chalk.blue(`    i ${loc}: ${f.message}`));
        }
      }
    }

    console.log("");
  }
}
