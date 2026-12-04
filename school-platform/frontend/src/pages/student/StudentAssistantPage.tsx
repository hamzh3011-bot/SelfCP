import { PageHeader } from "../../components/ui/PageHeader";
import { AssistantChat } from "../../components/AssistantChat";
import { useAuth } from "../../context/AuthContext";

export function StudentAssistantPage() {
  const { user } = useAuth();
  return (
    <div className="page">
      <PageHeader title="دستیار هوشمند" subtitle="توضیح مفاهیم درسی و برنامه‌ریزی مطالعه" />
      <AssistantChat
        greeting={`سلام ${user?.full_name ?? ""}! من دستیار آموزشی مدرسه هستم. می‌توانم معدل، حضور و غیاب، تکالیف و روش مطالعه‌ات را بررسی کنم. چه چیزی می‌خواهی بدانی؟`}
        suggestions={["معدل من چقدر است؟", "تکالیف این هفته چیست؟", "برنامه مطالعه پیشنهاد بده"]}
      />
    </div>
  );
}
