import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  LayoutDashboard,
  Library,
  MessageSquareText,
  MessagesSquare,
  School,
  Settings,
  Sparkles,
  UserRound,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import type { Role } from "../types";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  stage?: number;
  description?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface RoleNav {
  groups: NavGroup[];
}

export const roleLabels: Record<Role, string> = {
  admin: "مدیر مدرسه",
  teacher: "معلم",
  student: "دانش‌آموز",
  parent: "والدین",
};

export const roleHome: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
  parent: "/parent",
};

export const stageLabels: Record<number, string> = {
  1: "مرحله اول",
  2: "مرحله دوم",
  3: "مرحله سوم",
  4: "مرحله چهارم",
  5: "مرحله پنجم",
};

export const navByRole: Record<Role, RoleNav> = {
  admin: {
    groups: [
      {
        title: "عمومی",
        items: [{ label: "داشبورد", path: "/admin", icon: LayoutDashboard }],
      },
      {
        title: "مدیریت مدرسه",
        items: [
          { label: "دانش‌آموزان", path: "/admin/students", icon: GraduationCap },
          { label: "معلمان", path: "/admin/teachers", icon: Users },
          { label: "کلاس‌ها", path: "/admin/classes", icon: School },
          { label: "دروس", path: "/admin/subjects", icon: BookOpen },
        ],
      },
      {
        title: "آموزش",
        items: [
          { label: "نمرات", path: "/admin/grades", icon: ClipboardList },
          { label: "حضور و غیاب", path: "/admin/attendance", icon: CalendarCheck2 },
          { label: "تکالیف و آزمون‌ها", path: "/admin/assignments", icon: FileBarChart },
        ],
      },
      {
        title: "ارتباطات",
        items: [
          { label: "اطلاعیه‌ها", path: "/admin/announcements", icon: Bell },
          { label: "سامانه پیامک", path: "/admin/sms", icon: MessageSquareText },
        ],
      },
      {
        title: "مالی",
        items: [{ label: "شهریه", path: "/admin/tuition", icon: Wallet }],
      },
      {
        title: "ابزارهای هوشمند",
        items: [
          { label: "دستیار هوشمند", path: "/admin/assistant", icon: Sparkles },
          { label: "کلاس آنلاین", path: "/admin/live", icon: Video },
        ],
      },
      {
        title: "سیستم",
        items: [{ label: "تنظیمات", path: "/admin/settings", icon: Settings }],
      },
    ],
  },
  teacher: {
    groups: [
      {
        title: "عمومی",
        items: [{ label: "داشبورد", path: "/teacher", icon: LayoutDashboard }],
      },
      {
        title: "کلاس‌های من",
        items: [
          { label: "کلاس‌ها و دانش‌آموزان", path: "/teacher/classes", icon: School },
          { label: "ثبت نمرات", path: "/teacher/grades", icon: ClipboardList },
          { label: "حضور و غیاب", path: "/teacher/attendance", icon: CalendarCheck2 },
          { label: "تکالیف و آزمون", path: "/teacher/assignments", icon: FileBarChart },
          { label: "پیام‌ها", path: "/teacher/messages", icon: MessagesSquare },
          { label: "کلاس آنلاین", path: "/teacher/live", icon: Video },
        ],
      },
    ],
  },
  student: {
    groups: [
      {
        title: "عمومی",
        items: [{ label: "داشبورد", path: "/student", icon: LayoutDashboard }],
      },
      {
        title: "آموزش من",
        items: [
          { label: "برنامه هفتگی", path: "/student/schedule", icon: CalendarDays },
          { label: "تکالیف", path: "/student/assignments", icon: ClipboardList },
          { label: "نمرات و کارنامه", path: "/student/grades", icon: FileBarChart },
          { label: "منابع آموزشی", path: "/student/resources", icon: Library },
          { label: "کلاس آنلاین", path: "/student/live", icon: Video },
          { label: "دستیار هوشمند", path: "/student/assistant", icon: Sparkles },
        ],
      },
    ],
  },
  parent: {
    groups: [
      {
        title: "عمومی",
        items: [{ label: "داشبورد", path: "/parent", icon: LayoutDashboard }],
      },
      {
        title: "فرزند من",
        items: [
          { label: "نمرات و کارنامه", path: "/parent/grades", icon: FileBarChart },
          { label: "حضور و غیاب", path: "/parent/attendance", icon: CalendarCheck2 },
          { label: "ارتباط با معلمان", path: "/parent/messages", icon: MessagesSquare },
          { label: "وضعیت شهریه", path: "/parent/tuition", icon: Wallet },
        ],
      },
    ],
  },
};

export function findNavItem(role: Role, pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const group of navByRole[role].groups) {
    for (const item of group.items) {
      const matches = pathname === item.path || pathname.startsWith(`${item.path}/`);
      if (matches && (!best || item.path.length > best.path.length)) best = item;
    }
  }
  return best;
}

export function currentGroupTitle(role: Role, pathname: string): string | undefined {
  const active = findNavItem(role, pathname);
  if (!active) return undefined;
  return navByRole[role].groups.find((group) =>
    group.items.some((entry) => entry.path === active.path)
  )?.title;
}

export const roleIcons: Record<Role, LucideIcon> = {
  admin: UserRound,
  teacher: Users,
  student: GraduationCap,
  parent: UserRound,
};
