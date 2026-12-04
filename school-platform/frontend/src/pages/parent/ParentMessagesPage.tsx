import { PageHeader } from "../../components/ui/PageHeader";
import { MessagesView } from "../../components/MessagesView";

export function ParentMessagesPage() {
  return (
    <div className="page">
      <PageHeader title="ارتباط با معلمان" subtitle="پیگیری وضعیت آموزشی فرزند با دبیران" />
      <MessagesView />
    </div>
  );
}
