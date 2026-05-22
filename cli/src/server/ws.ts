import { WebSocketServer, WebSocket } from "ws";
import type { AgentProgress, ReviewSession, SentryConfig } from "../types.js";

export type WSEvent =
  | { type: "agent:progress"; data: AgentProgress }
  | { type: "agent:complete"; data: AgentProgress }
  | { type: "review:start"; data: { id: string; branch: string; files: string[] } }
  | { type: "review:complete"; data: ReviewSession }
  | { type: "finding"; data: { agent: string; file: string; line?: number; severity: string; message: string } };

export class SentryWSServer {
  private wss: WebSocketServer | null = null;
  private port: number;

  constructor(config: SentryConfig) {
    this.port = config.wsPort;
  }

  start(): void {
    if (this.wss) return;

    this.wss = new WebSocketServer({ port: this.port });
  }

  broadcast(event: WSEvent): void {
    if (!this.wss) return;

    const payload = JSON.stringify(event);
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  stop(): void {
    this.wss?.close();
    this.wss = null;
  }
}
