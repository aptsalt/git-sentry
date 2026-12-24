import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { commit, tempRepo } from "./repo.js";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

test("installed hooks run the local CLI, and uninstall restores the old hook", () => {
  // The space and quote in the path check the shell quoting in the hooks.
  const { root, repo } = tempRepo("git sentry's ");
  // Make Ollama look unavailable so the hooks never reach a real model.
  const offline = join(root, "offline.mjs");
  writeFileSync(offline, `globalThis.fetch = async () => { throw new Error("offline"); };`);
  const env = { ...process.env, HOME: root, NODE_OPTIONS: `--import=${pathToFileURL(offline).href}` };
  const run = (command: string, args: string[]) =>
    spawnSync(command, args, { cwd: repo, env, encoding: "utf-8" });
  const prePush = join(repo, ".git", "hooks", "pre-push");
  writeFileSync(prePush, "#!/bin/sh\necho original\n");
  chmodSync(prePush, 0o755);

  assert.equal(run(process.execPath, [cli, "install"]).status, 0);
  assert.equal(run(process.execPath, [cli, "install"]).status, 0);
  assert.doesNotMatch(readFileSync(prePush, "utf-8"), /npx/);

  commit(repo, "a.txt", "a");
  const push = run("git", ["push", "origin", "main"]);
  assert.equal(push.status, 0, push.stderr);
  assert.match(push.stdout + push.stderr, /Ollama not available/);

  assert.equal(run(process.execPath, [cli, "uninstall"]).status, 0);
  assert.match(readFileSync(prePush, "utf-8"), /echo original/);
  assert.equal(existsSync(join(repo, ".git", "hooks", "prepare-commit-msg")), false);
});
