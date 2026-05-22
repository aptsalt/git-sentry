import chalk from "chalk";
import { OllamaClient } from "../llm/ollama.js";
import { ReviewStore } from "../store/db.js";
import { DEFAULT_CONFIG } from "../types.js";

export async function statusCommand(): Promise<void> {
  const llm = new OllamaClient(DEFAULT_CONFIG);
  const store = new ReviewStore();

  console.log(chalk.cyan("\ngit-sentry status\n"));

  // Check Ollama
  const ollamaReady = await llm.isAvailable();
  console.log(
    ollamaReady
      ? chalk.green(`  Ollama:  online (${DEFAULT_CONFIG.ollamaUrl})`)
      : chalk.red(`  Ollama:  offline (${DEFAULT_CONFIG.ollamaUrl})`)
  );

  if (ollamaReady) {
    const models = await llm.getModels();
    const hasModel = models.some((m) =>
      m.includes(DEFAULT_CONFIG.ollamaModel.split(":")[0])
    );
    console.log(
      hasModel
        ? chalk.green(`  Model:   ${DEFAULT_CONFIG.ollamaModel} (available)`)
        : chalk.yellow(
            `  Model:   ${DEFAULT_CONFIG.ollamaModel} (not found — run: ollama pull ${DEFAULT_CONFIG.ollamaModel})`
          )
    );
  }

  // Stats
  const stats = store.getStats();
  console.log(chalk.cyan("\n  Review History:"));
  console.log(`    Total reviews:  ${stats.totalReviews}`);
  console.log(`    Issues found:   ${stats.totalFindings}`);
  console.log(`    Pushes blocked: ${stats.blocked}`);
  console.log(`    Avg score:      ${stats.avgScore}/10`);
  console.log(`    Top issue type: ${stats.topIssue}`);

  console.log(chalk.cyan("\n  Config:"));
  console.log(`    Score threshold: ${DEFAULT_CONFIG.scoreThreshold}/10`);
  console.log(`    Dashboard port:  ${DEFAULT_CONFIG.dashboardPort}`);
  console.log(`    WebSocket port:  ${DEFAULT_CONFIG.wsPort}`);

  console.log("");
  store.close();
}
