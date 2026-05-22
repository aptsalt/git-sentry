interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  color?: string;
}

export function StatCard({ label, value, subtext, color = "var(--blue-60)" }: StatCardProps) {
  return (
    <div
      className="border p-5"
      style={{ background: "var(--white)", borderColor: "var(--gray-20)" }}
    >
      <div
        className="text-[11px] font-semibold uppercase tracking-widest mb-2"
        style={{ color: "var(--gray-50)" }}
      >
        {label}
      </div>
      <div className="text-3xl font-bold" style={{ color }}>
        {value}
      </div>
      {subtext && (
        <div className="text-xs mt-1" style={{ color: "var(--gray-50)" }}>
          {subtext}
        </div>
      )}
    </div>
  );
}
