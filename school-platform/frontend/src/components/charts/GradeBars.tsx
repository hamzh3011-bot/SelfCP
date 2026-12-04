import type { GradeStat } from "../../types";
import { faNumber, faScore } from "../../lib/format";

export function GradeBars({ stats }: { stats: GradeStat[] }) {
  return (
    <div className="grade-list">
      {stats.map((stat) => {
        const width = Math.min(100, Math.max(6, (stat.average / 20) * 100));
        return (
          <div className="grade-row" key={stat.grade}>
            <div className="grade-row__head">
              <span className="grade-row__name">پایه {stat.label}</span>
              <span className="grade-row__count">{faNumber(stat.students)} دانش‌آموز</span>
              <span className="grade-row__avg num">میانگین {faScore(stat.average)}</span>
            </div>
            <div className="track">
              <span className="track__fill" style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
