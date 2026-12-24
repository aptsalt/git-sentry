import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { commit, git, tempRepo } from "./repo.js";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

test("push passes arguments to git without a shell", () => {
  const { repo } = tempRepo();
  commit(repo, "a.txt", "a");
  const hostile = ["main; touch pwned", "$(touch pwned2)", "`touch pwned3`", "x && touch pwned4"];

  for (const argument of hostile) {
    const result = spawnSync(process.execPath, [cli, "push", "--force", "origin", argument], {
      cwd: repo,
      encoding: "utf-8",
    });
    assert.equal(result.status, 1, argument);
  }
  for (const name of ["pwned", "pwned2", "pwned3", "pwned4"]) {
    assert.equal(existsSync(join(repo, name)), false, name);
  }
});

test("push --force still pushes ordinary arguments", () => {
  const { repo, origin } = tempRepo();
  commit(repo, "a.txt", "a");

  const result = spawnSync(process.execPath, [cli, "push", "--force", "origin", "main"], { cwd: repo });

  assert.equal(result.status, 0);
  assert.equal(git(origin, "rev-parse", "main"), git(repo, "rev-parse", "HEAD"));
});
