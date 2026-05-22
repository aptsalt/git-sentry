"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { WSEvent, AgentProgress, ReviewSession } from "./types";

const WS_URL = "ws://localhost:3301";

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [agents, setAgents] = useState<Map<string, AgentProgress>>(new Map());
  const [activeReview, setActiveReview] = useState<{
    id: string;
    branch: string;
    files: string[];
  } | null>(null);
  const [completedReview, setCompletedReview] =
    useState<ReviewSession | null>(null);

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(WS_URL);

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        // Reconnect after 3 seconds
        setTimeout(connect, 3000);
      };
      ws.onerror = () => ws.close();

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as WSEvent;

        switch (msg.type) {
          case "review:start":
            setActiveReview(msg.data);
            setAgents(new Map());
            setCompletedReview(null);
            break;
          case "agent:progress":
            setAgents((prev) => {
              const next = new Map(prev);
              next.set(msg.data.agent, msg.data);
              return next;
            });
            break;
          case "agent:complete":
            setAgents((prev) => {
              const next = new Map(prev);
              next.set(msg.data.agent, { ...msg.data, status: "done", progress: 100 });
              return next;
            });
            break;
          case "review:complete":
            setCompletedReview(msg.data);
            setActiveReview(null);
            break;
        }
      };

      wsRef.current = ws;
    } catch {
      setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
  }, [connect]);

  return { connected, agents, activeReview, completedReview };
}
