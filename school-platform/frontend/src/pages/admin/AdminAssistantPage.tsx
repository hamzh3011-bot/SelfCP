import { PageHeader } from "../../components/ui/PageHeader";
import { AssistantChat } from "../../components/AssistantChat";
import { useAuth } from "../../context/AuthContext";

export function AdminAssistantPage() {
  const { user } = useAuth();
  return (
    <div className="page">
      <PageHeader title="دستیار هوشمند" subtitle="تحلیل عملکرد مدرسه و راهنمای برنامه‌ریزی آموزشی" />
      <AssistantChat
        greeting={`سلام ${user?.full_name ?? ""}! من دستیار آموزشی مدرسه هستم. می‌توانم میانگین نمرات، وضعیت کلاس‌ها و برنامه‌ریزی آموزشی را بررسی کنم. چه چیزی می‌خواهید بدانید؟`}
        suggestions={["میانگین نمرات مدرسه چقدر است؟", "برنامه مطالعه پیشنهاد بده", "گزارش حضور و غیاب"]}
      />
    </div>
  );
}
