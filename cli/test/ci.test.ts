import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { commit, git, tempRepo } from "./repo.js";

const script = fileURLToPath(new URL("../src/ci-markers.ts", import.meta.url));
const workflow = fileURLToPath(new URL("../../.github/workflows/ci-agent.yml", import.meta.url));

/** The github-script body from the workflow, so the test runs what CI runs. */
function reviewScript(): string {
  const lines = readFileSync(workflow, "utf-8").split("\n");
  const start = lines.findIndex((line) => line.trim() === "script: |") + 1;
  const end = lines.findIndex((line, i) => i >= start && line !== "" && !line.startsWith(" ".repeat(12)));
  return lines.slice(start, end).map((line) => line.slice(12)).join("\n");
}

test("CI selects files itself and sends Claude only those", async () => {
  const { repo } = tempRepo();
  commit(repo, "README.md", "base");
  git(repo, "checkout", "-q", "-b", "feature");
  commit(repo, "src/auth/login.ts", "export const login = (token: string) => token;\n");
  commit(repo, "src/add.ts", "export const sum = (a: number, b: number) => a + b;\n");

  const selection = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), script, "main"], {
    cwd: repo,
    encoding: "utf-8",
  });
  assert.equal(selection.status, 0, selection.stderr);
  const markers = JSON.parse(readFileSync(path.join(repo, ".git-sentry/markers.json"), "utf-8"));
  assert.deepEqual(markers.complexFiles.map((f: { file: string }) => f.file), ["src/auth/login.ts"]);

  const diff = git(repo, "diff", "main...HEAD");
  let request = "";
  let comment = "";
  const fakeRequire = (name: string) =>
    name === "path"
      ? path
      : { ...fs, readFileSync: (file: string, enc: "utf-8") => (file === "/tmp/pr-diff.txt" ? diff : fs.readFileSync(file, enc)) };
  const fakeFetch = async (_url: string, init: { body: string }) => {
    request = JSON.parse(init.body).messages[0].content;
    return Response.json({ content: [{ type: "text", text: "ok" }], usage: { input_tokens: 1, output_tokens: 1 } });
  };
  const github = { rest: { issues: { createComment: async (c: { body: string }) => { comment = c.body; } } } };
  const AsyncFunction = (async () => {}).constructor as FunctionConstructor;
  const run = new AsyncFunction("require", "fetch", "github", "context", "core", "process", reviewScript());

  await run(fakeRequire, fakeFetch, github, { repo: {}, issue: {} }, { setFailed: assert.fail }, {
    cwd: () => repo,
    env: {},
  });

  assert.match(request, /b\/src\/auth\/login\.ts/);
  assert.doesNotMatch(request, /b\/src\/add\.ts/);
  assert.match(comment, /Smart Review Mode.*selected 1 of 2/);
});
