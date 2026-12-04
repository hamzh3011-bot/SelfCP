import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { currentGroupTitle, findNavItem } from "../lib/nav";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  const item = findNavItem(user.role, location.pathname);
  const group = currentGroupTitle(user.role, location.pathname);
  const title = item?.label ?? "داشبورد";
  const subtitle = group
    ? `${group} • سامانه آموزشی مدرسه`
    : "سامانه آموزشی مدرسه حاجیه فاطمه شیرغلامی";

  return (
    <div className="app">
      <Sidebar open={open} onClose={close} />
      <div
        className={`sidebar-scrim ${open ? "is-visible" : ""}`}
        onClick={close}
        aria-hidden="true"
      />
      <div className="main">
        <Topbar title={title} subtitle={subtitle} onMenu={() => setOpen(true)} />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
