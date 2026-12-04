import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  Copy,
  Mic,
  MicOff,
  Send,
  Users,
  Video as VideoIcon,
  VideoOff,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { TextInput } from "../components/ui/Field";
import { useToast } from "../components/ui/Toast";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import { faDate, faNumber } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import type { Student } from "../types";

interface ChatLine {
  id: number;
  author: string;
  text: string;
  mine: boolean;
}

export function LiveRoomPage({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const sessionId = Number(id);
  const sessions = useApi(() => api.live.list(), []);
  const session = (sessions.data ?? []).find((item) => item.id === sessionId);
  const canSeeStudents = user?.role === "admin" || user?.role === "teacher";
  const members = useApi(
    () => (canSeeStudents && session?.class_id ? api.classes.students(session.class_id) : Promise.resolve([])),
    [session?.class_id, canSeeStudents]
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [chat, setChat] = useState<ChatLine[]>([
    { id: 1, author: "مدیریت کلاس", text: "به کلاس آنلاین خوش آمدید. میکروفون خود را در صورت نیاز فعال کنید.", mine: false },
  ]);
  const [text, setText] = useState("");
  const participantCount = (canSeeStudents ? members.data?.length ?? 0 : 1) + 1;

  useEffect(() => {
    let active: MediaStream | null = null;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStreamError("مرورگر شما از دوربین پشتیبانی نمی‌کند. می‌توانید بدون تصویر در کلاس حاضر شوید.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((media) => {
        active = media;
        setStream(media);
        if (videoRef.current) videoRef.current.srcObject = media;
      })
      .catch(() => {
        setStreamError("دسترسی به دوربین و میکروفون داده نشد. می‌توانید بدون تصویر در کلاس حاضر شوید.");
      });
    return () => {
      active?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    stream?.getVideoTracks().forEach((track) => {
      track.enabled = camOn;
    });
  }, [camOn, stream]);

  useEffect(() => {
    stream?.getAudioTracks().forEach((track) => {
      track.enabled = micOn;
    });
  }, [micOn, stream]);

  const sendChat = () => {
    if (!text.trim()) return;
    setChat((current) => [
      ...current,
      { id: Date.now(), author: user?.full_name ?? "من", text: text.trim(), mine: true },
    ]);
    setText("");
  };

  const copyCode = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.join_code);
      toast("کد ورود کپی شد.");
    } catch {
      toast("کپی کد ورود ممکن نشد.", "error");
    }
  };

  if (sessions.loading) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 480 }} />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="page">
        <Card>
          <div className="state">
            <span className="state__icon">
              <VideoOff size={22} />
            </span>
            <p className="state__title">جلسه یافت نشد</p>
            <p className="state__text">این جلسه حذف شده یا دسترسی به آن برای شما مجاز نیست.</p>
            <Link className="btn btn--primary" to={basePath}>
              بازگشت به فهرست جلسات
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="live-head">
        <Link className="btn btn--ghost btn--sm" to={basePath}>
          <ArrowRight size={15} />
          بازگشت
        </Link>
        <div>
          <h2>{session.title}</h2>
          <p>
            {session.subject_name} • {session.class_name} • {faDate(session.starts_at)} •{" "}
            {faNumber(session.duration_minutes)} دقیقه
          </p>
        </div>
        <button className="btn btn--soft btn--sm" onClick={copyCode} type="button">
          <Copy size={14} />
          کد ورود: <span className="ltr">{session.join_code}</span>
        </button>
      </div>

      <div className="live-grid">
        <section className="live-stage">
          <video ref={videoRef} autoPlay playsInline muted className={camOn && !streamError ? "is-visible" : ""} />
          {(!camOn || streamError) && (
            <div className="live-stage__placeholder">
              <span className="live-stage__avatar">{user?.full_name.slice(0, 1) ?? "؟"}</span>
              <strong>{user?.full_name}</strong>
              <span>{streamError ?? "دوربین شما خاموش است"}</span>
            </div>
          )}
          <div className="live-stage__bar">
            <button
              className={`live-control ${micOn ? "" : "is-off"}`}
              onClick={() => setMicOn((value) => !value)}
              type="button"
              aria-label={micOn ? "قطع میکروفون" : "روشن کردن میکروفون"}
            >
              {micOn ? <Mic size={17} /> : <MicOff size={17} />}
            </button>
            <button
              className={`live-control ${camOn ? "" : "is-off"}`}
              onClick={() => setCamOn((value) => !value)}
              type="button"
              aria-label={camOn ? "قطع دوربین" : "روشن کردن دوربین"}
            >
              {camOn ? <VideoIcon size={17} /> : <VideoOff size={17} />}
            </button>
            <span className="live-stage__badge">
              <span className="live-dot" />
              {session.status}
            </span>
          </div>
        </section>

        <aside className="live-side">
          <Card title="حاضران" subtitle={`${faNumber(participantCount)} نفر`} action={<Users size={15} />}>
            <ul className="participant-list">
              <li>
                <span className="avatar avatar--sm">{session.teacher_name.slice(0, 1)}</span>
                <div>
                  <strong>{session.teacher_name}</strong>
                  <small>دبیر کلاس</small>
                </div>
                <span className="badge badge--success">میزبان</span>
              </li>
              {(members.data ?? []).slice(0, 8).map((student: Student) => (
                <li key={student.id}>
                  <span className="avatar avatar--sm">{student.first_name.slice(0, 1)}</span>
                  <div>
                    <strong>{student.full_name}</strong>
                    <small>دانش‌آموز</small>
                  </div>
                </li>
              ))}
              {!canSeeStudents && (
                <li>
                  <span className="avatar avatar--sm">{user?.full_name.slice(0, 1)}</span>
                  <div>
                    <strong>{user?.full_name}</strong>
                    <small>شما</small>
                  </div>
                </li>
              )}
            </ul>
          </Card>

          <Card title="گفت‌وگوی کلاس" subtitle="پیام‌ها در این نسخه نمایشی محلی است">
            <div className="live-chat">
              {chat.map((line) => (
                <div key={line.id} className={`live-chat__line ${line.mine ? "is-mine" : ""}`}>
                  <strong>{line.author}</strong>
                  <p>{line.text}</p>
                </div>
              ))}
            </div>
            <div className="live-chat__composer">
              <TextInput
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") sendChat();
                }}
                placeholder="پیام به کلاس…"
                aria-label="پیام کلاس"
              />
              <button className="btn btn--primary btn--sm" onClick={sendChat} type="button" aria-label="ارسال">
                <Send size={15} />
              </button>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
