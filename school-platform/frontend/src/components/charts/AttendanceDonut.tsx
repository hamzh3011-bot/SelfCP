import type { AttendanceStat } from "../../types";
import { faNumber, faPercent } from "../../lib/format";

export function AttendanceDonut({ attendance }: { attendance: AttendanceStat }) {
  const total = attendance.total;
  const size = 136;
  const stroke = 15;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: "present", label: "حاضر", value: attendance.present, color: "var(--success)" },
    { key: "late", label: "تأخیر", value: attendance.late, color: "var(--warning)" },
    { key: "absent", label: "غایب", value: attendance.absent, color: "var(--danger)" },
  ];

  const presentShare = total > 0 ? (attendance.present / total) * 100 : 0;
  let offset = 0;

  if (total === 0) {
    return (
      <div className="state">
        <p className="state__title">حضور و غیابی برای امروز ثبت نشده است</p>
        <p className="state__text">پس از تکمیل حضور و غیاب کلاس‌ها، آمار امروز در این بخش نمایش داده می‌شود.</p>
      </div>
    );
  }

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            className="donut__track"
          />
          {segments.map((segment) => {
            const length = (segment.value / total) * circumference;
            const dash = `${length} ${circumference - length}`;
            const element = (
              <circle
                key={segment.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={stroke}
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += length;
            return element;
          })}
        </svg>
        <div className="donut__center">
          <span className="donut__value num">{faPercent(presentShare)}</span>
          <span className="donut__label">حضور امروز</span>
        </div>
      </div>

      <div className="legend">
        {segments.map((segment) => (
          <div className="legend__row" key={segment.key}>
            <span className="legend__dot" style={{ background: segment.color }} />
            <span>{segment.label}</span>
            <span className="legend__value num">
              {faNumber(segment.value)}
              <span className="legend__share"> ({faPercent((segment.value / total) * 100)})</span>
            </span>
          </div>
        ))}
        <div className="legend__row">
          <span className="legend__dot" style={{ background: "var(--border-strong)" }} />
          <span>کل دانش‌آموزان</span>
          <span className="legend__value num">{faNumber(total)}</span>
        </div>
      </div>
    </div>
  );
}
