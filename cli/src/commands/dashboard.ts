import chalk from "chalk";
import { execSync } from "node:child_process";
import { DEFAULT_CONFIG } from "../types.js";

export function dashboardCommand(): void {
  const url = `http://localhost:${DEFAULT_CONFIG.dashboardPort}`;
  console.log(chalk.cyan(`\nOpening git-sentry dashboard: ${url}\n`));

  try {
    // Cross-platform open
    const platform = process.platform;
    if (platform === "win32") {
      execSync(`start ${url}`);
    } else if (platform === "darwin") {
      execSync(`open ${url}`);
    } else {
      execSync(`xdg-open ${url}`);
    }
  } catch {
    console.log(chalk.gray(`Open manually: ${url}`));
  }
}
