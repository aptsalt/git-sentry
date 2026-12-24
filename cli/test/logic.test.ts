import assert from "node:assert/strict";
import { test } from "node:test";
import { ComplexityAnalyzer } from "../src/agents/complexity.js";
import { DeployGatekeeperAgent } from "../src/agents/gatekeeper.js";
import { OllamaClient } from "../src/llm/ollama.js";
import { DEFAULT_CONFIG, type DiffFile, type ReviewResult } from "../src/types.js";

const file = (path: string, additions: string): DiffFile => ({
  path,
  additions,
  deletions: "",
  patch: additions,
});

test("complexity analyzer marks auth code and skips plain code", () => {
  const markers = new ComplexityAnalyzer().analyze(
    [file("src/session.ts", "const token = readJwt();"), file("src/add.ts", "const sum = a + b;")],
    [],
  );

  assert.deepEqual(markers.map((m) => m.file), ["src/session.ts"]);
});

test("gatekeeper blocks on a critical finding even above the threshold", () => {
  const result: ReviewResult = {
    agent: "Code Reviewer",
    score: 9,
    summary: "",
    durationMs: 0,
    findings: [{ file: "a.ts", severity: "critical", message: "x", agent: "Code Reviewer" }],
  };
  const gatekeeper = new DeployGatekeeperAgent(new OllamaClient(DEFAULT_CONFIG), DEFAULT_CONFIG);

  assert.equal(gatekeeper.evaluate([result]).passed, false);
  assert.equal(gatekeeper.evaluate([{ ...result, findings: [] }]).passed, true);
});
