import type {
  Announcement,
  AssignmentRow,
  AssistantReply,
  AttendanceDay,
  AttendanceSummaryRow,
  ClassRow,
  Contact,
  DashboardData,
  GradeRow,
  LiveSessionRow,
  MessageRow,
  ParentTuitionBill,
  ReportCard,
  ResourceRow,
  SmsLogRow,
  Student,
  StudentAssignment,
  StudentAttendance,
  StudentInput,
  StudentPanel,
  SubjectRow,
  SubmissionRow,
  TeacherClassDetail,
  TeacherPanel,
  TeacherRow,
  Thread,
  ThreadRow,
  TuitionRow,
  User,
} from "../types";

const TOKEN_KEY = "hf_token";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError("ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی کنید.", 0);
  }

  if (!response.ok) {
    let detail = "خطایی رخ داد. لطفاً دوباره تلاش کنید.";
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      /* ignore malformed error bodies */
    }
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

function body(data: unknown): RequestInit {
  return { method: "POST", body: JSON.stringify(data) };
}

function patch(data: unknown): RequestInit {
  return { method: "PATCH", body: JSON.stringify(data) };
}

export const api = {
  login(username: string, password: string) {
    return request<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },
  me() {
    return request<User>("/auth/me");
  },
  adminDashboard() {
    return request<DashboardData>("/dashboard/admin");
  },

  students: {
    list(params: { search?: string; grade?: number | null; class_id?: number | null } = {}) {
      return request<Student[]>(`/students${qs(params)}`);
    },
    create(input: StudentInput) {
      return request<Student>("/students", body(input));
    },
    update(id: number, input: Partial<StudentInput>) {
      return request<Student>(`/students/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/students/${id}`, { method: "DELETE" });
    },
  },

  teachers: {
    list(search = "") {
      return request<TeacherRow[]>(`/teachers${qs({ search })}`);
    },
    create(input: { full_name: string; specialty: string; phone: string }) {
      return request<TeacherRow>("/teachers", body(input));
    },
    update(id: number, input: Partial<{ full_name: string; specialty: string; phone: string }>) {
      return request<TeacherRow>(`/teachers/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/teachers/${id}`, { method: "DELETE" });
    },
  },

  classes: {
    list(grade?: number | null) {
      return request<ClassRow[]>(`/classes${qs({ grade })}`);
    },
    students(id: number) {
      return request<Student[]>(`/classes/${id}/students`);
    },
    create(input: {
      name: string;
      grade: number;
      capacity: number;
      academic_year?: string;
      homeroom_teacher_id?: number | null;
    }) {
      return request<ClassRow>("/classes", body(input));
    },
    update(id: number, input: Partial<{ name: string; grade: number; capacity: number; homeroom_teacher_id: number | null }>) {
      return request<ClassRow>(`/classes/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/classes/${id}`, { method: "DELETE" });
    },
  },

  subjects: {
    list(params: { grade?: number | null; class_id?: number | null; teacher_id?: number | null } = {}) {
      return request<SubjectRow[]>(`/subjects${qs(params)}`);
    },
    create(input: {
      name: string;
      grade: number;
      class_id: number | null;
      teacher_id: number | null;
      weekly_hours: number;
    }) {
      return request<SubjectRow>("/subjects", body(input));
    },
    update(id: number, input: Partial<{ name: string; class_id: number | null; teacher_id: number | null; weekly_hours: number }>) {
      return request<SubjectRow>(`/subjects/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/subjects/${id}`, { method: "DELETE" });
    },
  },

  grades: {
    list(params: { class_id?: number | null; subject_id?: number | null; term?: string; student_id?: number | null }) {
      return request<GradeRow[]>(`/grades${qs(params)}`);
    },
    saveBulk(subject_id: number, term: string, entries: { student_id: number; score: number | null }[]) {
      return request<{ saved: number; cleared: number }>("/grades/bulk", body({ subject_id, term, entries }));
    },
    report(studentId: number) {
      return request<ReportCard>(`/grades/report/${studentId}`);
    },
  },

  attendance: {
    day(class_id: number, day: string) {
      return request<AttendanceDay>(`/attendance${qs({ class_id, day })}`);
    },
    save(class_id: number, day: string, entries: { student_id: number; status: string }[]) {
      return request<{ saved: number }>("/attendance/bulk", body({ class_id, day, entries }));
    },
    summary(class_id: number, days = 30) {
      return request<AttendanceSummaryRow[]>(`/attendance/summary${qs({ class_id, days })}`);
    },
  },

  assignments: {
    list(params: { class_id?: number | null; subject_id?: number | null; kind?: string } = {}) {
      return request<AssignmentRow[]>(`/assignments${qs(params)}`);
    },
    create(input: {
      title: string;
      description: string;
      kind: string;
      subject_id: number;
      class_id: number;
      due_date: string;
      max_score: number;
    }) {
      return request<AssignmentRow>("/assignments", body(input));
    },
    update(id: number, input: Partial<{ title: string; description: string; kind: string; due_date: string; max_score: number }>) {
      return request<AssignmentRow>(`/assignments/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/assignments/${id}`, { method: "DELETE" });
    },
    submissions(id: number) {
      return request<SubmissionRow[]>(`/assignments/${id}/submissions`);
    },
    gradeSubmission(id: number, input: { status?: string; score?: number | null; note?: string }) {
      return request<SubmissionRow>(`/assignments/submissions/${id}`, patch(input));
    },
    submit(id: number) {
      return request<{ ok: boolean; status: string }>(`/assignments/${id}/submit`, { method: "POST" });
    },
  },

  announcements: {
    list() {
      return request<Announcement[]>("/announcements");
    },
    create(input: { title: string; body: string; audience: string; pinned: boolean }) {
      return request<Announcement>("/announcements", body(input));
    },
    update(id: number, input: Partial<{ title: string; body: string; audience: string; pinned: boolean }>) {
      return request<Announcement>(`/announcements/${id}`, patch(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/announcements/${id}`, { method: "DELETE" });
    },
  },

  messages: {
    threads() {
      return request<ThreadRow[]>("/messages/threads");
    },
    contacts() {
      return request<Contact[]>("/messages/contacts");
    },
    thread(userId: number) {
      return request<Thread>(`/messages/threads/${userId}`);
    },
    send(userId: number, text: string) {
      return request<MessageRow>(`/messages/threads/${userId}`, body({ recipient_user_id: userId, body: text }));
    },
  },

  tuition: {
    list(search = "") {
      return request<TuitionRow[]>(`/tuition${qs({ search })}`);
    },
    create(input: { student_id: number; title: string; amount: number; due_date: string }) {
      return request<TuitionRow>("/tuition", body(input));
    },
    pay(id: number) {
      return request<TuitionRow>(`/tuition/${id}/pay`, { method: "POST" });
    },
  },

  sms: {
    logs() {
      return request<SmsLogRow[]>("/sms/logs");
    },
    send(input: { event: string; body: string; class_id?: number | null; grade?: number | null }) {
      return request<{ sent: number; skipped: number }>("/sms/send", body(input));
    },
  },

  live: {
    list() {
      return request<LiveSessionRow[]>("/live");
    },
    create(input: {
      title: string;
      class_id: number | null;
      subject_id: number | null;
      starts_at: string;
      duration_minutes: number;
    }) {
      return request<LiveSessionRow>("/live", body(input));
    },
    remove(id: number) {
      return request<{ ok: boolean }>(`/live/${id}`, { method: "DELETE" });
    },
  },

  resources: {
    list() {
      return request<ResourceRow[]>("/resources");
    },
    create(input: { title: string; kind: string; subject_id: number | null; class_id?: number | null; url: string }) {
      return request<ResourceRow>("/resources", body(input));
    },
  },

  assistant: {
    chat(message: string) {
      return request<AssistantReply>("/assistant/chat", body({ message }));
    },
  },

  settings: {
    get() {
      return request<Record<string, string>>("/settings");
    },
    save(values: Record<string, string>) {
      return request<Record<string, string>>("/settings", { method: "PUT", body: JSON.stringify(values) });
    },
  },

  panels: {
    teacher() {
      return request<TeacherPanel>("/panels/teacher");
    },
    teacherClasses() {
      return request<TeacherClassDetail[]>("/panels/teacher/classes");
    },
    student() {
      return request<StudentPanel>("/panels/student");
    },
    studentSchedule() {
      return request<{ class_name: string; days: { day: number; label: string; items: StudentPanel["today_schedule"] }[] }>(
        "/panels/student/schedule"
      );
    },
    studentAssignments() {
      return request<StudentAssignment[]>("/panels/student/assignments");
    },
    studentAttendance() {
      return request<StudentAttendance>("/panels/student/attendance");
    },
    studentReport() {
      return request<ReportCard>("/panels/student/report");
    },
    parent() {
      return request<StudentPanel>("/panels/parent");
    },
    parentReport() {
      return request<ReportCard>("/panels/parent/report");
    },
    parentAttendance() {
      return request<StudentAttendance>("/panels/parent/attendance");
    },
    parentTuition() {
      return request<ParentTuitionBill[]>("/panels/parent/tuition");
    },
  },
};
