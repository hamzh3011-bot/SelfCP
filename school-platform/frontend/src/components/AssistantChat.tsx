import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Card } from "./ui/Card";
import { TextInput } from "./ui/Field";
import { api } from "../lib/api";
import { errorMessage } from "../lib/useApi";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
}

export function AssistantChat({ greeting, suggestions }: { greeting: string; suggestions: string[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, role: "assistant", text: greeting },
  ]);
  const [chips, setChips] = useState<string[]>(suggestions);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy]);

  const send = async (value?: string) => {
    const content = (value ?? text).trim();
    if (!content || busy) return;
    setText("");
    setMessages((current) => [...current, { id: Date.now(), role: "user", text: content }]);
    setBusy(true);
    try {
      const reply = await api.assistant.chat(content);
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: reply.reply }]);
      setChips(reply.suggestions);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { id: Date.now() + 2, role: "assistant", text: errorMessage(error, "پاسخ‌دهی دستیار ممکن نشد.") },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="دستیار هوشمند آموزشی"
      subtitle="پاسخ به پرسش‌های درسی و تحلیل وضعیت تحصیلی"
      action={
        <span className="badge badge--accent">
          <Sparkles size={12} />
          نسخه نمایشی
        </span>
      }
    >
      <div className="assistant">
        <div className="assistant__log" ref={scrollRef}>
          {messages.map((message) => (
            <div key={message.id} className={`bubble ${message.role === "user" ? "bubble--mine" : "bubble--bot"}`}>
              <p>{message.text}</p>
            </div>
          ))}
          {busy && (
            <div className="bubble bubble--bot bubble--typing">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>

        <div className="assistant__chips">
          {chips.map((chip) => (
            <button key={chip} type="button" className="chip" onClick={() => send(chip)} disabled={busy}>
              {chip}
            </button>
          ))}
        </div>

        <div className="assistant__composer">
          <TextInput
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            placeholder="سؤال خود را بنویسید…"
            aria-label="متن پرسش"
          />
          <button className="btn btn--primary" type="button" onClick={() => send()} disabled={busy || !text.trim()}>
            <Send size={16} />
            ارسال
          </button>
        </div>
        <p className="assistant__note">
          پاسخ‌ها بر اساس داده‌های همین سامانه و راهنمای مطالعه تهیه می‌شود و جای مشاوره تخصصی را نمی‌گیرد.
        </p>
      </div>
    </Card>
  );
}
