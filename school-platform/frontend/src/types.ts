export type Role = "admin" | "teacher" | "student" | "parent";

export interface User {
  id: number;
  username: string;
  role: Role;
  full_name: string;
  mobile: string;
}

export interface AttendanceStat {
  present: number;
  absent: number;
  late: number;
  total: number;
}

export interface GradeStat {
  grade: number;
  label: string;
  students: number;
  average: number;
}

export interface TrendPoint {
  month: string;
  average: number;
}

export interface Activity {
  id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  target: string;
  created_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  audience: string;
  author: string;
  pinned: boolean;
  created_at: string;
}

export interface TopStudent {
  name: string;
  class_name: string;
  average: number;
}

export interface DashboardData {
  school_name: string;
  school_level: string;
  academic_year: string;
  student_count: number;
  teacher_count: number;
  class_count: number;
  average_score: number;
  attendance: AttendanceStat;
  grade_stats: GradeStat[];
  trend: TrendPoint[];
  activities: Activity[];
  announcements: Announcement[];
  top_students: TopStudent[];
}

export interface Student {
  id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  grade: number;
  class_id: number | null;
  class_name: string;
  father_name: string;
  father_phone: string;
  mother_name: string;
  mother_phone: string;
  average: number;
  attendance_rate: number;
  is_archived: boolean;
}

export interface StudentInput {
  first_name: string;
  last_name: string;
  grade: number;
  class_id: number | null;
  student_code?: string;
  father_name: string;
  father_phone: string;
  mother_name: string;
  mother_phone: string;
}

export interface TeacherRow {
  id: number;
  full_name: string;
  specialty: string;
  phone: string;
  subject_count: number;
  class_count: number;
  weekly_hours: number;
  is_archived: boolean;
}

export interface ClassRow {
  id: number;
  name: string;
  grade: number;
  capacity: number;
  academic_year: string;
  homeroom_teacher_id: number | null;
  homeroom_teacher_name: string;
  student_count: number;
}

export interface SubjectRow {
  id: number;
  name: string;
  grade: number;
  class_id: number | null;
  class_name: string;
  teacher_id: number | null;
  teacher_name: string;
  weekly_hours: number;
}

export interface GradeRow {
  id: number;
  student_id: number;
  student_name: string;
  subject_id: number;
  subject_name: string;
  class_id: number | null;
  class_name: string;
  term: string;
  score: number;
}

export interface ReportRow {
  subject_id: number;
  subject: string;
  teacher: string;
  first_term: number | null;
  second_term: number | null;
  final: number | null;
}

export interface ReportCard {
  student_id: number;
  student_name: string;
  class_name: string;
  grade: number;
  student_code: string;
  rows: ReportRow[];
  average: number;
  rank: number;
  class_size: number;
}

export interface AttendanceDay {
  class_id: number;
  class_name: string;
  day: string;
  rows: { student_id: number; full_name: string; status: string | null }[];
}

export interface AttendanceSummaryRow {
  student_id: number;
  full_name: string;
  present: number;
  absent: number;
  late: number;
  rate: number;
}

export interface AssignmentRow {
  id: number;
  title: string;
  description: string;
  kind: string;
  subject_id: number;
  subject_name: string;
  class_id: number;
  class_name: string;
  due_date: string;
  max_score: number;
  submitted_count: number;
  total_students: number;
}

export interface SubmissionRow {
  id: number;
  student_id: number;
  student_name: string;
  status: string;
  score: number | null;
  note: string;
}

export interface ThreadRow {
  user_id: number;
  name: string;
  role: string;
  subtitle: string;
  last_message: string;
  last_at: string;
  unread: number;
}

export interface Contact {
  user_id: number;
  name: string;
  role: string;
  subtitle: string;
}

export interface MessageRow {
  id: number;
  body: string;
  created_at: string;
  mine: boolean;
}

export interface Thread {
  contact: Contact;
  messages: MessageRow[];
}

export interface TuitionRow {
  id: number;
  student_id: number;
  student_name: string;
  class_name: string;
  title: string;
  amount: number;
  paid_amount: number;
  remaining: number;
  due_date: string;
  status: string;
  paid_at: string | null;
  method: string;
}

export interface SmsLogRow {
  id: number;
  recipient_name: string;
  mobile: string;
  body: string;
  event: string;
  status: string;
  created_at: string;
}

export interface LiveSessionRow {
  id: number;
  title: string;
  class_id: number | null;
  class_name: string;
  subject_id: number | null;
  subject_name: string;
  teacher_name: string;
  starts_at: string;
  duration_minutes: number;
  status: string;
  join_code: string;
}

export interface ResourceRow {
  id: number;
  title: string;
  kind: string;
  subject_id: number | null;
  subject_name: string;
  class_id: number | null;
  class_name: string;
  teacher_name: string;
  url: string;
  created_at: string;
}

export interface AssistantReply {
  reply: string;
  suggestions: string[];
}

export interface ScheduleItem {
  day: number;
  day_label: string;
  period: number;
  period_label: string;
  subject: string;
  teacher: string;
}

export interface StudentAssignment {
  id: number;
  title: string;
  description: string;
  kind: string;
  subject: string;
  due_date: string;
  max_score: number;
  status: string;
  score: number | null;
  overdue: boolean;
}

export interface StudentPanel {
  student: {
    id: number;
    full_name: string;
    first_name: string;
    class_name: string;
    grade: number;
    student_code: string;
  };
  stats: {
    average: number;
    rank: number;
    class_size: number;
    attendance_rate: number;
    present: number;
    absent: number;
    late: number;
    tuition_remaining: number;
  };
  today_schedule: ScheduleItem[];
  upcoming: {
    id: number;
    title: string;
    kind: string;
    subject: string;
    due_date: string;
    status: string;
    overdue: boolean;
  }[];
  recent_grades: { subject: string; score: number; term: string }[];
  report_summary: { subject: string; final: number | null }[];
  announcements: Announcement[];
  next_session: { id: number; title: string; starts_at: string; join_code: string } | null;
  teachers?: { name: string; specialty: string; subject: string; user_id: number | null }[];
  tuition?: { total: number; paid: number; remaining: number; count: number };
}

export interface TeacherPanel {
  teacher: { id: number; full_name: string; specialty: string };
  stats: {
    classes: number;
    students: number;
    subjects: number;
    ungraded: number;
    today_lessons: number;
  };
  classes: { id: number; name: string; grade: number; student_count: number; subjects: string[] }[];
  today_schedule: { period: number; period_label: string; subject: string; class_name: string }[];
  recent_assignments: {
    id: number;
    title: string;
    kind: string;
    subject: string;
    class_name: string;
    due_date: string;
  }[];
  attendance_today: { present: number; absent: number; late: number };
  announcements: Announcement[];
}

export interface TeacherClassDetail {
  id: number;
  name: string;
  grade: number;
  student_count: number;
  subjects: { id: number; name: string; weekly_hours: number }[];
  students: Student[];
  schedule: ScheduleItem[];
}

export interface StudentAttendance {
  student_name: string;
  class_name: string;
  summary: { present: number; absent: number; late: number; total: number; rate: number };
  records: { day: string; status: string }[];
}

export interface ParentTuitionBill {
  id: number;
  title: string;
  amount: number;
  paid_amount: number;
  remaining: number;
  due_date: string;
  paid_at: string | null;
  status: string;
}
