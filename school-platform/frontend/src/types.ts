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
