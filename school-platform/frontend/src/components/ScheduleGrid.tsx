import { CalendarDays, UserRound } from "lucide-react";
import type { ScheduleItem } from "../types";

export function ScheduleGrid({ days }: { days: { day: number; label: string; items: ScheduleItem[] }[] }) {
  return (
    <div className="schedule-grid">
      {days.map((day) => (
        <div className="schedule-day" key={day.day}>
          <div className="schedule-day__head">
            <CalendarDays size={14} />
            {day.label}
          </div>
          <div className="schedule-day__body">
            {day.items.length === 0 ? (
              <span className="schedule-day__empty">کلاسی ثبت نشده</span>
            ) : (
              day.items.map((item) => (
                <article className="lesson-card" key={`${day.day}-${item.period}`}>
                  <span className="lesson-card__period">{item.period_label}</span>
                  <strong>{item.subject}</strong>
                  <span className="lesson-card__teacher">
                    <UserRound size={11} />
                    {item.teacher}
                  </span>
                </article>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
