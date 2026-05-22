"use client";

import { useState, useEffect } from "react";
import type { ReviewSession, Stats } from "./types";

export function useReviews() {
  const [reviews, setReviews] = useState<ReviewSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => r.json())
      .then((data) => {
        setReviews(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { reviews, loading };
}

export function useStats() {
  const [stats, setStats] = useState<Stats>({
    totalReviews: 0,
    totalFindings: 0,
    blocked: 0,
    avgScore: 0,
    topIssue: "none",
  });
  const [weekly, setWeekly] = useState<Array<{ date: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((data) => {
        setStats(data.stats);
        setWeekly(data.weekly);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { stats, weekly, loading };
}
