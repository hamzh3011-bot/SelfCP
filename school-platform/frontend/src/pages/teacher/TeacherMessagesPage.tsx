import { PageHeader } from "../../components/ui/PageHeader";
import { MessagesView } from "../../components/MessagesView";

export function TeacherMessagesPage() {
  return (
    <div className="page">
      <PageHeader title="پیام‌ها" subtitle="ارتباط با والدین و دانش‌آموزان کلاس‌های شما" />
      <MessagesView />
    </div>
  );
}
