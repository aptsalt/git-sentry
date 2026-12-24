import {
  writeFileSync,
  chmodSync,
  existsSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import chalk from "chalk";

const shellQuote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;

/** Shell lines pointing the hooks at the CLI that is running `install`. */
function launcher(): string {
  const toShellPath = (path: string) =>
    shellQuote(process.platform === "win32" ? path.replaceAll("\\", "/") : path);
  return `GIT_SENTRY_NODE=${toShellPath(process.execPath)}
[ -x "$GIT_SENTRY_NODE" ] || GIT_SENTRY_NODE=node
GIT_SENTRY_CLI=${toShellPath(realpathSync(process.argv[1]!))}`;
}

const prePushHook = () => `#!/bin/sh
# git-sentry pre-push hook
# Runs AI-powered code review before allowing push

echo ""
echo "git-sentry: Running pre-push AI review..."
echo ""

# Run git-sentry push review (without actually pushing)
${launcher()}
"$GIT_SENTRY_NODE" "$GIT_SENTRY_CLI" review-push

# If review fails, block push
if [ $? -ne 0 ]; then
  echo ""
  echo "git-sentry: Push blocked. Fix issues and try again."
  echo "Use 'git push --no-verify' to bypass."
  exit 1
fi
`;

const prepareCommitMsgHook = () => `#!/bin/sh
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
${launcher()}
"$GIT_SENTRY_NODE" "$GIT_SENTRY_CLI" review-add --quiet
echo ""
`;

/** Keeps a hook that is not ours; reinstalling must not overwrite that backup. */
function backUpForeignHook(hookPath: string): void {
  if (!existsSync(hookPath)) return;
  const existing = readFileSync(hookPath, "utf-8");
  if (existing.includes("git-sentry")) return;
  console.log(chalk.yellow(`${hookPath} already exists — backing up to ${hookPath}.bak`));
  writeFileSync(`${hookPath}.bak`, existing, { mode: 0o755 });
}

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
  backUpForeignHook(prePushPath);
  writeFileSync(prePushPath, prePushHook());
  try {
    chmodSync(prePushPath, "755");
  } catch {
    // Windows doesn't need chmod
  }
  console.log(chalk.green("+ Installed pre-push hook"));

  // Install prepare-commit-msg hook
  const prepareCommitPath = join(hooksDir, "prepare-commit-msg");
  backUpForeignHook(prepareCommitPath);
  writeFileSync(prepareCommitPath, prepareCommitMsgHook());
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
        const content = readFileSync(hookPath, "utf-8");
        if (content.includes("git-sentry")) {
          if (existsSync(backupPath)) {
            renameSync(backupPath, hookPath);
            console.log(chalk.green(`Restored ${hook} from backup`));
          } else {
            rmSync(hookPath);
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
