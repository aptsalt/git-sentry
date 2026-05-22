import { writeFileSync, chmodSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import chalk from "chalk";

const PRE_PUSH_HOOK = `#!/bin/sh
# git-sentry pre-push hook
# Runs AI-powered code review before allowing push

echo ""
echo "git-sentry: Running pre-push AI review..."
echo ""

# Run git-sentry push review (without actually pushing)
npx @git-sentry/cli review-push

# If review fails, block push
if [ $? -ne 0 ]; then
  echo ""
  echo "git-sentry: Push blocked. Fix issues and try again."
  echo "Use 'git push --no-verify' to bypass."
  exit 1
fi
`;

const PREPARE_COMMIT_MSG_HOOK = `#!/bin/sh
# git-sentry prepare-commit-msg hook
# Suggests improvements on staged changes before commit

COMMIT_MSG_FILE=$1
COMMIT_SOURCE=$2

# Skip for merge commits, amend, etc.
if [ "$COMMIT_SOURCE" != "" ]; then
  exit 0
fi

echo ""
echo "git-sentry: Quick review of staged changes..."
npx @git-sentry/cli review-add --quiet
echo ""
`;

export function installCommand(): void {
  // Find git root
  let gitRoot: string;
  try {
    gitRoot = execSync("git rev-parse --show-toplevel", { encoding: "utf-8" }).trim();
  } catch {
    console.error(chalk.red("Not a git repository"));
    process.exit(1);
  }

  const hooksDir = join(gitRoot, ".git", "hooks");

  // Install pre-push hook
  const prePushPath = join(hooksDir, "pre-push");
  if (existsSync(prePushPath)) {
    console.log(chalk.yellow("pre-push hook already exists — backing up to pre-push.bak"));
    const existing = execSync(`cat "${prePushPath}"`, { encoding: "utf-8" });
    writeFileSync(`${prePushPath}.bak`, existing);
  }
  writeFileSync(prePushPath, PRE_PUSH_HOOK);
  try {
    chmodSync(prePushPath, "755");
  } catch {
    // Windows doesn't need chmod
  }
  console.log(chalk.green("+ Installed pre-push hook"));

  // Install prepare-commit-msg hook
  const prepareCommitPath = join(hooksDir, "prepare-commit-msg");
  if (existsSync(prepareCommitPath)) {
    console.log(chalk.yellow("prepare-commit-msg hook already exists — backing up"));
    const existing = execSync(`cat "${prepareCommitPath}"`, { encoding: "utf-8" });
    writeFileSync(`${prepareCommitPath}.bak`, existing);
  }
  writeFileSync(prepareCommitPath, PREPARE_COMMIT_MSG_HOOK);
  try {
    chmodSync(prepareCommitPath, "755");
  } catch {
    // Windows
  }
  console.log(chalk.green("+ Installed prepare-commit-msg hook"));

  console.log("");
  console.log(chalk.cyan("git-sentry hooks installed successfully!"));
  console.log(chalk.gray("  Pre-push: AI review before every push"));
  console.log(chalk.gray("  Prepare-commit-msg: Quick review before commit"));
  console.log("");
  console.log(chalk.gray("To uninstall: git sentry uninstall"));
}

export function uninstallCommand(): void {
  let gitRoot: string;
  try {
    gitRoot = execSync("git rev-parse --show-toplevel", { encoding: "utf-8" }).trim();
  } catch {
    console.error(chalk.red("Not a git repository"));
    process.exit(1);
  }

  const hooksDir = join(gitRoot, ".git", "hooks");

  for (const hook of ["pre-push", "prepare-commit-msg"]) {
    const hookPath = join(hooksDir, hook);
    const backupPath = `${hookPath}.bak`;

    if (existsSync(hookPath)) {
      try {
        const content = execSync(`cat "${hookPath}"`, { encoding: "utf-8" });
        if (content.includes("git-sentry")) {
          if (existsSync(backupPath)) {
            execSync(`mv "${backupPath}" "${hookPath}"`);
            console.log(chalk.green(`Restored ${hook} from backup`));
          } else {
            execSync(`rm "${hookPath}"`);
            console.log(chalk.green(`Removed ${hook} hook`));
          }
        }
      } catch {
        console.log(chalk.yellow(`Could not remove ${hook}`));
      }
    }
  }

  console.log(chalk.cyan("\ngit-sentry hooks uninstalled."));
}
