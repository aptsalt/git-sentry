interface ScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

export function ScoreBadge({ score, size = "md" }: ScoreBadgeProps) {
  const color = score >= 8 ? "#22c55e" : score >= 6 ? "#f59e0b" : "#ef4444";
  const dims = { sm: 36, md: 48, lg: 64 };
  const fonts = { sm: "text-xs", md: "text-sm", lg: "text-xl" };
  const strokes = { sm: 2.5, md: 3, lg: 3.5 };
  const d = dims[size];
  const r = (d - strokes[size] * 2) / 2;
  const circ = 2 * Math.PI * r;
  const progress = (score / 10) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute -rotate-90">
        <circle cx={d/2} cy={d/2} r={r} fill="none" stroke="#f0f0f0" strokeWidth={strokes[size]} />
        <circle cx={d/2} cy={d/2} r={r} fill="none" stroke={color} strokeWidth={strokes[size]}
          strokeDasharray={`${progress} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.6s ease" }} />
      </svg>
      <span className={`${fonts[size]} font-semibold`} style={{ color }}>{score}</span>
    </div>
  );
}
