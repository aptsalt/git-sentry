"use client";

import { useState } from "react";
import { ReviewDetail } from "@/components/review-detail";
import { useReviews } from "@/lib/use-data";
import type { ReviewSession } from "@/lib/types";

export default function ReviewsPage() {
  const { reviews, loading } = useReviews();
  const [filter, setFilter] = useState<"all" | "push" | "add">("all");

  const filtered = filter === "all" ? reviews : reviews.filter((r) => r.command === filter);

  // Group by date
  const grouped = groupByDate(filtered);
  const passCount = reviews.filter((r) => r.passed).length;

  return (
    <div className="p-8 max-w-[960px]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">History</h1>
          <p className="text-[12px] text-gray-400 mt-0.5">
            {reviews.length} reviews &middot; {passCount} passed &middot; {reviews.length - passCount} blocked
          </p>
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
          {(["all", "push", "add"] as const).map((tab) => {
            const count = tab === "all" ? reviews.length : reviews.filter((r) => r.command === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className="px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer"
                style={{
                  background: filter === tab ? "white" : "transparent",
                  color: filter === tab ? "var(--gray-900)" : "var(--gray-500)",
                  boxShadow: filter === tab ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-gray-400 py-12 text-center">Loading...</div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <div key={date} className="mb-4">
            <div className="text-[11px] font-medium text-gray-400 mb-1.5 px-1">{date}</div>
            {items.map((review) => (
              <ReviewDetail key={review.id} review={review} />
            ))}
          </div>
        ))
      )}
    </div>
  );
}

function groupByDate(reviews: ReviewSession[]) {
  const groups: Record<string, typeof reviews> = {};
  const now = new Date();

  for (const review of reviews) {
    const d = new Date(review.timestamp);
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);

    let label: string;
    if (diffDays === 0) label = "Today";
    else if (diffDays === 1) label = "Yesterday";
    else label = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

    if (!groups[label]) groups[label] = [];
    groups[label].push(review);
  }
  return groups;
}
