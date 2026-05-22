#!/usr/bin/env node

import { Command } from "commander";
import { addCommand } from "./commands/add.js";
import { pushCommand } from "./commands/push.js";
import { installCommand, uninstallCommand } from "./commands/install.js";
import { dashboardCommand } from "./commands/dashboard.js";
import { statusCommand } from "./commands/status.js";

const program = new Command();

program
  .name("git-sentry")
  .description(
    "AI-powered git guardian — local LLM code review on every add/push"
  )
  .version("1.0.0");

program
  .command("add [files...]")
  .description("Stage files and run AI review on staged changes")
  .action(async (files: string[]) => {
    await addCommand(files);
  });

program
  .command("push [args...]")
  .description("Run full AI review and push if passed")
  .option("--force", "Bypass AI review and push directly")
  .action(async (args: string[], options: { force?: boolean }) => {
    if (options.force) {
      const { execSync } = await import("node:child_process");
      execSync(`git push ${args.join(" ")}`, { stdio: "inherit" });
      return;
    }
    await pushCommand(args);
  });

program
  .command("review-add")
  .description("Review staged changes (used by hooks)")
  .option("--quiet", "Minimal output")
  .action(async () => {
    const { SentryOrchestrator } = await import("./orchestrator.js");
    const orchestrator = new SentryOrchestrator();
    await orchestrator.runAdd();
  });

program
  .command("review-push")
  .description("Review unpushed changes (used by pre-push hook)")
  .action(async () => {
    const { SentryOrchestrator } = await import("./orchestrator.js");
    const orchestrator = new SentryOrchestrator();
    const passed = await orchestrator.runPush();
    process.exit(passed ? 0 : 1);
  });

program
  .command("install")
  .description("Install git hooks for automatic AI review")
  .action(() => {
    installCommand();
  });

program
  .command("uninstall")
  .description("Remove git-sentry hooks")
  .action(() => {
    uninstallCommand();
  });

program
  .command("dashboard")
  .description("Open the git-sentry web dashboard")
  .action(() => {
    dashboardCommand();
  });

program
  .command("status")
  .description("Show git-sentry status, config, and review history")
  .action(async () => {
    await statusCommand();
  });

program.parse();
