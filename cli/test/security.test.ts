import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SecurityScannerAgent } from "../src/agents/security.js";
import { GitHelper } from "../src/git.js";
import type { OllamaClient } from "../src/llm/ollama.js";
import { commit, git, tempRepo } from "./repo.js";

const scannerReplying = (reply: string) =>
  new SecurityScannerAgent({ generate: async () => reply } as unknown as OllamaClient);

const CLEAN = "INFO|general|No security vulnerabilities detected";

async function reviewStaged(before: string[], after: string[], reply = CLEAN) {
  const { repo } = tempRepo();
  commit(repo, "src/app.ts", before.join("\n") + "\n");
  writeFileSync(join(repo, "src/app.ts"), after.join("\n") + "\n");
  git(repo, "add", ".");
  const helper = new GitHelper(repo);
  const diff = await helper.getStagedDiff();
  return scannerReplying(reply).review(helper.parseDiff(diff), diff);
}

const lines = Array.from({ length: 40 }, (_, i) => `const v${i + 1} = ${i + 1};`);

test("static findings point at the line in the file, across several hunks", async () => {
  const changed = [...lines];
  changed[9] = "eval(input);";
  changed.splice(20, 2);
  changed[34] = "el.innerHTML = input;";

  const { findings } = await reviewStaged(lines, changed);

  assert.deepEqual(
    findings.map((f) => [f.file, f.line, f.severity]),
    [
      ["src/app.ts", 10, "critical"],
      ["src/app.ts", 35, "warning"],
    ],
  );
});

test("added lines that look like diff headers are still scanned", async () => {
  const { findings } = await reviewStaged(lines, [...lines, "++count; eval(input);", "// diff --git a/x b/x", "eval(again);"]);

  assert.deepEqual(findings.map((f) => f.line), [41, 43]);
});

test("a vulnerable line that is only removed is not reported", async () => {
  const { findings, score } = await reviewStaged([...lines, "eval(input);"], lines);

  assert.deepEqual(findings, []);
  assert.equal(score, 10);
});

test("the model's all-clear line is not a finding, a real one is", async () => {
  const changed = [...lines, "const ok = true;"];

  assert.equal((await reviewStaged(lines, changed)).score, 10);

  const { findings, score } = await reviewStaged(lines, changed, "WARNING|src/app.ts:41|Missing check|Add one\nsome chatter");
  assert.equal(score, 9);
  assert.deepEqual(findings.map((f) => [f.line, f.message, f.suggestion]), [[41, "Missing check", "Add one"]]);
});
