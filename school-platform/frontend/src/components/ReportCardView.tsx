import { Award, GraduationCap, Trophy } from "lucide-react";
import { faNumber, faScore, toPersianDigits } from "../lib/format";
import type { ReportCard } from "../types";

function Score({ value }: { value: number | null }) {
  if (value === null) return <span className="muted">—</span>;
  const tone = value >= 17 ? "is-high" : value >= 12 ? "is-mid" : "is-low";
  return <span className={`score ${tone}`}>{faScore(value)}</span>;
}

export function ReportCardView({ report }: { report: ReportCard }) {
  return (
    <div className="report">
      <header className="report__head">
        <div className="report__student">
          <span className="report__avatar">
            <GraduationCap size={20} />
          </span>
          <div>
            <strong>{report.student_name}</strong>
            <span>
              {report.class_name} • کد دانش‌آموزی {toPersianDigits(report.student_code)}
            </span>
          </div>
        </div>
        <div className="report__meta">
          <span>
            <Award size={14} />
            معدل کل <b>{faScore(report.average)}</b>
          </span>
          <span>
            <Trophy size={14} />
            رتبه <b>{faNumber(report.rank)}</b> از {faNumber(report.class_size)}
          </span>
        </div>
      </header>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>درس</th>
              <th>دبیر</th>
              <th style={{ textAlign: "center" }}>نیمسال اول</th>
              <th style={{ textAlign: "center" }}>نیمسال دوم</th>
              <th style={{ textAlign: "center" }}>نمره نهایی</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row) => (
              <tr key={row.subject_id}>
                <td className="strong">{row.subject}</td>
                <td className="muted">{row.teacher}</td>
                <td style={{ textAlign: "center" }}>
                  <Score value={row.first_term} />
                </td>
                <td style={{ textAlign: "center" }}>
                  <Score value={row.second_term} />
                </td>
                <td style={{ textAlign: "center" }}>
                  <Score value={row.final} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="report__note">
        نمره نهایی از میانگین نیمسال‌های ثبت‌شده محاسبه می‌شود. نمرات کمتر از ۱۰ نیازمند جبران است.
      </p>
    </div>
  );
}
