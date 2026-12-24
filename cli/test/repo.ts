import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** A throwaway repository with a bare `origin`, so no test touches this checkout. */
export function tempRepo(prefix = "git-sentry-"): { root: string; repo: string; origin: string } {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const repo = join(root, "work");
  const origin = join(root, "origin.git");
  execFileSync("git", ["init", "-q", "--bare", origin]);
  execFileSync("git", ["init", "-q", "-b", "main", repo]);
  for (const [key, value] of [["user.email", "test@example.com"], ["user.name", "Test"], ["commit.gpgsign", "false"]]) {
    git(repo, "config", key!, value!);
  }
  git(repo, "remote", "add", "origin", origin);
  return { root, repo, origin };
}

export const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf-8", stdio: "pipe" });

export function commit(repo: string, path: string, content: string): void {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
  git(repo, "add", path);
  git(repo, "commit", "-q", "-m", `add ${path}`);
}
