import { CalendarCheck2, CalendarX2, Clock3, Percent } from "lucide-react";
import { faNumber, faPercent, faShortDate } from "../lib/format";
import type { StudentAttendance } from "../types";

const LABELS: Record<string, string> = { present: "حاضر", absent: "غایب", late: "تأخیر" };

export function AttendanceCalendar({ data }: { data: StudentAttendance }) {
  return (
    <div className="attendance-view">
      <div className="mini-stats">
        <div className="mini-stat">
          <span className="mini-stat__icon tint-teal">
            <CalendarCheck2 size={17} />
          </span>
          <div>
            <b>{faNumber(data.summary.present)}</b>
            <span>روز حاضر</span>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat__icon tint-amber">
            <Clock3 size={17} />
          </span>
          <div>
            <b>{faNumber(data.summary.late)}</b>
            <span>روز تأخیر</span>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat__icon tint-violet">
            <CalendarX2 size={17} />
          </span>
          <div>
            <b>{faNumber(data.summary.absent)}</b>
            <span>روز غیبت</span>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat__icon tint-blue">
            <Percent size={17} />
          </span>
          <div>
            <b>{faPercent(data.summary.rate)}</b>
            <span>نرخ حضور</span>
          </div>
        </div>
      </div>

      <div className="attendance-grid">
        {data.records.map((record) => (
          <div className={`attendance-chip attendance-chip--${record.status}`} key={record.day}>
            <span className="attendance-chip__date">{faShortDate(record.day)}</span>
            <span className="attendance-chip__status">{LABELS[record.status] ?? record.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
