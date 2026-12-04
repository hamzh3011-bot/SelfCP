import { useEffect, useRef, useState } from "react";
import { MessageSquarePlus, MessagesSquare, Send, UserRound } from "lucide-react";
import { Card } from "./ui/Card";
import { Modal } from "./ui/Modal";
import { TextInput } from "./ui/Field";
import { useToast } from "./ui/Toast";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faRelative } from "../lib/format";

const ROLE_LABELS: Record<string, string> = {
  admin: "مدیر مدرسه",
  teacher: "معلم",
  student: "دانش‌آموز",
  parent: "والدین",
};

export function MessagesView() {
  const toast = useToast();
  const threads = useApi(() => api.messages.threads(), []);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const contacts = useApi(() => api.messages.contacts(), []);
  const thread = useApi(() => (activeId ? api.messages.thread(activeId) : Promise.resolve(null)), [activeId]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeId === null && threads.data && threads.data.length > 0) {
      setActiveId(threads.data[0].user_id);
    }
  }, [threads.data, activeId]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [thread.data]);

  const send = async () => {
    if (!activeId || !text.trim()) return;
    setSending(true);
    try {
      await api.messages.send(activeId, text.trim());
      setText("");
      thread.reload();
      threads.reload();
    } catch (error) {
      toast(errorMessage(error, "ارسال پیام انجام نشد."), "error");
    } finally {
      setSending(false);
    }
  };

  const startChat = (userId: number) => {
    setActiveId(userId);
    setContactsOpen(false);
    setContactSearch("");
  };

  const filteredContacts = (contacts.data ?? []).filter((contact) =>
    contact.name.includes(contactSearch.trim())
  );

  return (
    <Card title="پیام‌ها" subtitle="گفت‌وگوی مستقیم با معلمان، والدین و مدیریت مدرسه">
      <div className="chat">
        <aside className="chat__list">
          <div className="chat__list-head">
            <span>گفت‌وگوها</span>
            <button className="icon-btn icon-btn--sm" onClick={() => setContactsOpen(true)} aria-label="گفت‌وگوی جدید" type="button">
              <MessageSquarePlus size={16} />
            </button>
          </div>
          {threads.loading && <div className="chat__hint">در حال دریافت…</div>}
          {!threads.loading && (threads.data ?? []).length === 0 && (
            <div className="chat__hint">
              هنوز گفت‌وگویی ندارید. با دکمه بالا یک گفت‌وگوی جدید شروع کنید.
            </div>
          )}
          {(threads.data ?? []).map((item) => (
            <button
              key={item.user_id}
              type="button"
              className={`chat__item ${activeId === item.user_id ? "is-active" : ""}`}
              onClick={() => setActiveId(item.user_id)}
            >
              <span className="avatar avatar--sm">{item.name.slice(0, 1)}</span>
              <span className="chat__item-body">
                <span className="chat__item-top">
                  <strong>{item.name}</strong>
                  <small>{faRelative(item.last_at)}</small>
                </span>
                <span className="chat__item-sub">{item.last_message}</span>
              </span>
              {item.unread > 0 && <span className="chat__unread">{item.unread}</span>}
            </button>
          ))}
        </aside>

        <section className="chat__thread">
          {!activeId ? (
            <div className="chat__empty">
              <span className="chat__empty-icon">
                <MessagesSquare size={26} />
              </span>
              <strong>یک گفت‌وگو انتخاب کنید</strong>
              <p>پیام‌های شما با معلمان و اولیا در این بخش نگهداری می‌شود.</p>
            </div>
          ) : (
            <>
              <header className="chat__thread-head">
                <span className="avatar avatar--sm">{thread.data?.contact.name.slice(0, 1) ?? "؟"}</span>
                <div>
                  <strong>{thread.data?.contact.name ?? "در حال دریافت…"}</strong>
                  <span>
                    {ROLE_LABELS[thread.data?.contact.role ?? ""] ?? ""}
                    {thread.data?.contact.subtitle ? ` • ${thread.data.contact.subtitle}` : ""}
                  </span>
                </div>
              </header>
              <div className="chat__messages" ref={scrollRef}>
                {thread.data?.messages.length === 0 && (
                  <div className="chat__hint">هنوز پیامی رد و بدل نشده است. اولین پیام را بفرستید.</div>
                )}
                {(thread.data?.messages ?? []).map((message) => (
                  <div key={message.id} className={`bubble ${message.mine ? "bubble--mine" : ""}`}>
                    <p>{message.body}</p>
                    <span>{faRelative(message.created_at)}</span>
                  </div>
                ))}
              </div>
              <div className="chat__composer">
                <TextInput
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      send();
                    }
                  }}
                  placeholder="پیام خود را بنویسید…"
                  aria-label="متن پیام"
                />
                <button
                  className="btn btn--primary"
                  onClick={send}
                  disabled={sending || !text.trim()}
                  type="button"
                >
                  <Send size={16} />
                  ارسال
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <Modal
        open={contactsOpen}
        title="گفت‌وگوی جدید"
        subtitle="یکی از مخاطبان را انتخاب کنید"
        onClose={() => setContactsOpen(false)}
        size="sm"
      >
        <TextInput
          value={contactSearch}
          onChange={(event) => setContactSearch(event.target.value)}
          placeholder="جست‌وجوی نام…"
          aria-label="جست‌وجوی مخاطب"
        />
        <div className="contact-list">
          {filteredContacts.map((contact) => (
            <button key={contact.user_id} type="button" className="contact-row" onClick={() => startChat(contact.user_id)}>
              <span className="avatar avatar--sm">
                <UserRound size={15} />
              </span>
              <span>
                <strong>{contact.name}</strong>
                <small>{contact.subtitle}</small>
              </span>
            </button>
          ))}
          {filteredContacts.length === 0 && <p className="muted small">مخاطبی یافت نشد.</p>}
        </div>
      </Modal>
    </Card>
  );
}
