import type { TopStudent } from "../../types";
import { faNumber, faScore } from "../../lib/format";

const medal = ["rank-badge--gold", "rank-badge--silver", "rank-badge--bronze"];

export function TopStudents({ students }: { students: TopStudent[] }) {
  if (students.length === 0) {
    return (
      <div className="state">
        <p className="state__title">هنوز نمره‌ای ثبت نشده است</p>
        <p className="state__text">پس از ثبت نمرات، دانش‌آموزان برتر در این بخش معرفی می‌شوند.</p>
      </div>
    );
  }

  return (
    <div className="rank-list">
      {students.map((student, index) => (
        <div className="rank-row" key={student.name}>
          <span className={`rank-badge ${medal[index] ?? ""}`}>{faNumber(index + 1)}</span>
          <div>
            <div className="rank-row__name">{student.name}</div>
            <div className="rank-row__class">کلاس {student.class_name}</div>
          </div>
          <span className="rank-row__score num">{faScore(student.average)}</span>
        </div>
      ))}
    </div>
  );
}
