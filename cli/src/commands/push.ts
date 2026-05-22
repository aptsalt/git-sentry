import { SentryOrchestrator } from "../orchestrator.js";
import { execSync } from "node:child_process";
import chalk from "chalk";

export async function pushCommand(args: string[]): Promise<void> {
  const orchestrator = new SentryOrchestrator();
  const passed = await orchestrator.runPush();

  if (passed) {
    console.log(chalk.green("AI review passed. Pushing...\n"));
    try {
      const pushArgs = args.length > 0 ? args.join(" ") : "";
      execSync(`git push ${pushArgs}`, { stdio: "inherit" });
    } catch {
      console.error(chalk.red("Push failed"));
      process.exit(1);
    }
  } else {
    console.log(chalk.red("Push aborted by git-sentry.\n"));
    console.log(chalk.gray("Use --force to bypass: git sentry push --force"));
    process.exit(1);
  }
}
