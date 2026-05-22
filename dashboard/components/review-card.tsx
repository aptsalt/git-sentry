import type { ReviewSession } from "@/lib/types";

interface ReviewCardProps {
  review: ReviewSession;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const scoreColor =
    review.overallScore >= 8
      ? "var(--green-50)"
      : review.overallScore >= 6
        ? "#b28600"
        : "var(--red-60)";

  const totalFindings = review.results.reduce(
    (sum, r) => sum + r.findings.length,
    0
  );

  const timeAgo = getTimeAgo(review.timestamp);

  return (
    <div
      className="border p-5 mb-3 transition-shadow hover:shadow-md"
      style={{ background: "var(--white)", borderColor: "var(--gray-20)" }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <span
            className="text-xs px-3 py-0.5 rounded-full font-medium"
            style={{
              background: review.command === "push" ? "#e8daff" : "#d0e2ff",
              color: review.command === "push" ? "#6929c4" : "var(--blue-70)",
            }}
          >
            {review.command}
          </span>
          <span className="text-sm font-semibold" style={{ color: "var(--gray-100)" }}>
            {review.branch}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-2xl font-bold" style={{ color: scoreColor }}>
            {review.overallScore}
          </span>
          <span className="text-xs" style={{ color: "var(--gray-50)" }}>/10</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs" style={{ color: "var(--gray-50)" }}>
        <div className="flex gap-3">
          <span>{review.filesChanged.length} files</span>
          <span>{totalFindings} findings</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: review.passed ? "var(--green-50)" : "var(--red-60)" }}
          />
          <span style={{ color: review.passed ? "var(--green-50)" : "var(--red-60)", fontWeight: 600 }}>
            {review.passed ? "Passed" : "Blocked"}
          </span>
          <span>{timeAgo}</span>
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        {review.results.map((r) => {
          const agentColor =
            r.score >= 8 ? "var(--green-50)" : r.score >= 6 ? "#b28600" : "var(--red-60)";
          return (
            <div
              key={r.agent}
              className="flex-1 p-2 text-center border"
              style={{ borderColor: "var(--gray-20)" }}
            >
              <div className="text-[11px] mb-1" style={{ color: "var(--gray-50)" }}>
                {r.agent.split(" ")[0]}
              </div>
              <div className="text-sm font-bold" style={{ color: agentColor }}>
                {r.score}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
