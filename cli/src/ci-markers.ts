// Run by ci-agent.yml: picks the changed files Claude should review, using the rule-based
// classifier only (no local model). Usage: tsx cli/src/ci-markers.ts <base-ref>
import { mkdirSync, writeFileSync } from "node:fs";
import { ComplexityAnalyzer } from "./agents/complexity.js";
import { GitHelper } from "./git.js";

const base = process.argv[2];
if (!base) {
  console.error("Usage: ci-markers <base-ref>");
  process.exit(1);
}

const git = new GitHelper();
const files = git.parseDiff(await git.getDiffSince(base));
const markers = new ComplexityAnalyzer().generateMarkers(
  files,
  [],
  await git.getCurrentBranch(),
  await git.getHeadCommit(),
);

mkdirSync(".git-sentry", { recursive: true });
writeFileSync(".git-sentry/markers.json", JSON.stringify(markers, null, 2));
console.log(`${markers.markedFiles} of ${markers.totalFiles} changed files selected for review`);
