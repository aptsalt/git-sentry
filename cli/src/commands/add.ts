import { SentryOrchestrator } from "../orchestrator.js";

export async function addCommand(files: string[]): Promise<void> {
  const orchestrator = new SentryOrchestrator();
  await orchestrator.runAdd(files);
}
