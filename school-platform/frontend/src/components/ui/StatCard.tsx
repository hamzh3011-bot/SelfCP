import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  hint: ReactNode;
  icon: LucideIcon;
  tint: "blue" | "teal" | "amber" | "violet";
}

export function StatCard({ label, value, hint, icon: Icon, tint }: StatCardProps) {
  return (
    <article className="card stat-card">
      <div className="stat-card__top">
        <span className={`stat-card__icon tint-${tint}`}>
          <Icon size={21} strokeWidth={1.9} />
        </span>
      </div>
      <div className="stat-card__value num">{value}</div>
      <div className="stat-card__label">{label}</div>
      <div className="stat-card__hint">{hint}</div>
    </article>
  );
}
