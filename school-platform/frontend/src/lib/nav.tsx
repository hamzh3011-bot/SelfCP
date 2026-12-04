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
        items: [
          { label: "داشبورد", path: "/admin", icon: LayoutDashboard },
        ],
      },
      {
        title: "مدیریت مدرسه",
        items: [
          {
            label: "دانش‌آموزان",
            path: "/admin/students",
            icon: GraduationCap,
            stage: 2,
            description:
              "ثبت‌نام، پرونده تحصیلی، مشخصات پدر و مادر، انتقال کلاس و بایگانی پرونده دانش‌آموزان در این بخش انجام می‌شود.",
          },
          {
            label: "معلمان",
            path: "/admin/teachers",
            icon: Users,
            stage: 2,
            description:
              "افزودن معلم، تعیین دروس تخصصی، تخصیص کلاس و مشاهده برنامه تدریس در این بخش مدیریت می‌شود.",
          },
          {
            label: "کلاس‌ها",
            path: "/admin/classes",
            icon: School,
            stage: 2,
            description:
              "ایجاد کلاس برای پایه‌های هفتم، هشتم و نهم، تعیین ظرفیت، سال تحصیلی و مشاهده فهرست دانش‌آموزان هر کلاس.",
          },
          {
            label: "دروس",
            path: "/admin/subjects",
            icon: BookOpen,
            stage: 2,
            description:
              "تعریف درس، تعیین پایه، انتخاب معلم و تخصیص درس به کلاس در این بخش انجام می‌شود.",
          },
        ],
      },
      {
        title: "آموزش",
        items: [
          {
            label: "نمرات",
            path: "/admin/grades",
            icon: ClipboardList,
            stage: 3,
            description:
              "ثبت و ویرایش نمره با ثبت تاریخچه تغییر، مشاهده معدل، کارنامه نیم‌سال و سالانه و خروجی PDF و Excel.",
          },
          {
            label: "حضور و غیاب",
            path: "/admin/attendance",
            icon: CalendarCheck2,
            stage: 3,
            description:
              "ثبت حضور، غیبت و تأخیر و گزارش روزانه، ماهانه و گزارش اختصاصی هر دانش‌آموز و کلاس.",
          },
          {
            label: "تکالیف و آزمون‌ها",
            path: "/admin/assignments",
            icon: FileBarChart,
            stage: 3,
            description:
              "مدیریت تکالیف و آزمون‌ها، برنامه امتحانات، مشاهده پاسخ‌ها و گزارش عملکرد دانش‌آموزان.",
          },
        ],
      },
      {
        title: "ارتباطات",
        items: [
          {
            label: "سامانه پیامک",
            path: "/admin/sms",
            icon: MessageSquareText,
            stage: 5,
            description:
              "ارسال پیامک به پدر و مادر هر دانش‌آموز از طریق ملی‌پیامک، انتخاب رویدادها، قالب پیام و گزارش ارسال.",
          },
          {
            label: "اطلاعیه‌ها",
            path: "/admin/announcements",
            icon: Bell,
            stage: 3,
            description:
              "انتشار اطلاعیه برای دانش‌آموزان، والدین و معلمان و مدیریت اطلاعیه‌های سنجاق‌شده.",
          },
        ],
      },
      {
        title: "ابزارهای هوشمند",
        items: [
          {
            label: "دستیار هوشمند",
            path: "/admin/assistant",
            icon: Sparkles,
            stage: 5,
            description:
              "دستیار آموزشی هوشمند برای پاسخ به پرسش‌های درسی، تحلیل عملکرد و برنامه‌ریزی مطالعه با دسترسی مبتنی بر مجوز.",
          },
          {
            label: "کلاس آنلاین",
            path: "/admin/live",
            icon: Video,
            stage: 5,
            description:
              "کلاس زنده با تصویر معلم، فهرست حاضران، میکروفون، دوربین، چت و تخته سفید.",
          },
        ],
      },
      {
        title: "سیستم",
        items: [
          {
            label: "تنظیمات",
            path: "/admin/settings",
            icon: Settings,
            stage: 5,
            description:
              "تنظیمات سال تحصیلی، سطح دسترسی نقش‌ها و پیکربندی سامانه در این بخش قرار می‌گیرد.",
          },
        ],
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
          {
            label: "کلاس‌ها و دانش‌آموزان",
            path: "/teacher/classes",
            icon: School,
            stage: 4,
            description:
              "فهرست کلاس‌های تحت تدریس، دانش‌آموزان هر کلاس و برنامه هفتگی معلم در این بخش نمایش داده می‌شود.",
          },
          {
            label: "ثبت نمرات",
            path: "/teacher/grades",
            icon: ClipboardList,
            stage: 4,
            description:
              "ثبت نمره برای کلاس‌های مجاز معلم همراه با ثبت تاریخچه تغییر و دلیل ویرایش نمره.",
          },
          {
            label: "حضور و غیاب",
            path: "/teacher/attendance",
            icon: CalendarCheck2,
            stage: 4,
            description:
              "ثبت حضور، غیبت و تأخیر دانش‌آموزان کلاس‌های تحت تدریس معلم.",
          },
          {
            label: "تکالیف و آزمون",
            path: "/teacher/assignments",
            icon: ClipboardList,
            stage: 4,
            description:
              "ثبت تکلیف، طراحی آزمون، بررسی پاسخ‌ها و مشاهده گزارش عملکرد دانش‌آموزان.",
          },
          {
            label: "پیام‌ها",
            path: "/teacher/messages",
            icon: MessagesSquare,
            stage: 4,
            description: "ارتباط با والدین و پاسخ به پرسش‌های آموزشی دانش‌آموزان.",
          },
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
          {
            label: "برنامه هفتگی",
            path: "/student/schedule",
            icon: CalendarDays,
            stage: 4,
            description: "برنامه درسی هفتگی و ساعت‌های کلاس هر روز.",
          },
          {
            label: "تکالیف",
            path: "/student/assignments",
            icon: ClipboardList,
            stage: 4,
            description: "تکالیف درسی، مهلت تحویل و وضعیت انجام آن‌ها.",
          },
          {
            label: "نمرات و کارنامه",
            path: "/student/grades",
            icon: FileBarChart,
            stage: 4,
            description: "نمرات دروس، معدل و کارنامه نیم‌سال و سالانه.",
          },
          {
            label: "منابع آموزشی",
            path: "/student/resources",
            icon: Library,
            stage: 4,
            description: "فایل‌ها و منابع آموزشی منتشرشده توسط معلمان.",
          },
          {
            label: "دستیار هوشمند",
            path: "/student/assistant",
            icon: Sparkles,
            stage: 5,
            description:
              "گفت‌وگو با دستیار هوشمند برای توضیح مفاهیم، حل تمرین و برنامه‌ریزی مطالعه.",
          },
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
          {
            label: "نمرات و کارنامه",
            path: "/parent/grades",
            icon: FileBarChart,
            stage: 4,
            description: "مشاهده نمرات، معدل و کارنامه تحصیلی فرزند.",
          },
          {
            label: "حضور و غیاب",
            path: "/parent/attendance",
            icon: CalendarCheck2,
            stage: 4,
            description: "گزارش حضور، غیبت و تأخیر فرزند در طول سال تحصیلی.",
          },
          {
            label: "ارتباط با معلمان",
            path: "/parent/messages",
            icon: MessagesSquare,
            stage: 4,
            description: "گفت‌وگو با معلمان و پیگیری وضعیت آموزشی فرزند.",
          },
          {
            label: "وضعیت شهریه",
            path: "/parent/tuition",
            icon: Wallet,
            stage: 4,
            description: "مشاهده وضعیت پرداخت شهریه و سوابق مالی خانواده.",
          },
        ],
      },
    ],
  },
};

export function findNavItem(role: Role, pathname: string): NavItem | undefined {
  for (const group of navByRole[role].groups) {
    const item = group.items.find((entry) => entry.path === pathname);
    if (item) return item;
  }
  return undefined;
}

export function currentGroupTitle(role: Role, pathname: string): string | undefined {
  return navByRole[role].groups.find((group) =>
    group.items.some((entry) => entry.path === pathname)
  )?.title;
}

export const roleIcons: Record<Role, LucideIcon> = {
  admin: UserRound,
  teacher: Users,
  student: GraduationCap,
  parent: UserRound,
};
