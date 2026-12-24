import { SentryOrchestrator } from "../orchestrator.js";
import { execFileSync } from "node:child_process";
import chalk from "chalk";

/** Runs `git push` without a shell, so arguments are never interpreted. */
export function gitPush(args: string[]): void {
  try {
    execFileSync("git", ["push", ...args], { stdio: "inherit" });
  } catch {
    console.error(chalk.red("Push failed"));
    process.exit(1);
  }
}

export async function pushCommand(args: string[]): Promise<void> {
  const orchestrator = new SentryOrchestrator();
  const passed = await orchestrator.runPush();

  if (passed) {
    console.log(chalk.green("AI review passed. Pushing...\n"));
    gitPush(args);
  } else {
    console.log(chalk.red("Push aborted by git-sentry.\n"));
    console.log(chalk.gray("Use --force to bypass: git sentry push --force"));
    process.exit(1);
  }
}
