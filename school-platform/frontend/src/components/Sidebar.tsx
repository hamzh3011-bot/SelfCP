import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { initials } from "../lib/format";
import { navByRole, roleLabels, stageLabels } from "../lib/nav";
import { BrandMark } from "./BrandMark";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [current, setCurrent] = useState(location.pathname);

  useEffect(() => {
    setCurrent(location.pathname);
    onClose();
  }, [location.pathname, onClose]);

  if (!user) return null;

  const nav = navByRole[user.role];

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`} aria-label="منوی اصلی">
      <div className="sidebar__brand">
        <BrandMark size="sm" />
        <div className="sidebar__brand-text">
          <div className="sidebar__school">حاجیه فاطمه شیرغلامی</div>
          <div className="sidebar__sub">سامانه آموزشی • متوسطه اول</div>
        </div>
      </div>

      <nav className="side-nav">
        {nav.groups.map((group) => (
          <div className="nav-group" key={group.title}>
            <div className="nav-group__title">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = current === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={`nav-link ${active ? "is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={onClose}
                >
                  <Icon className="nav-link__icon" size={18} strokeWidth={1.9} />
                  <span>{item.label}</span>
                  {item.stage && (
                    <span
                      className="nav-link__soon"
                      title={`در ${stageLabels[item.stage] ?? "مرحله بعد"} فعال می‌شود`}
                    />
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="user-card">
          <span className="avatar">{initials(user.full_name)}</span>
          <div className="user-card__meta">
            <div className="user-card__name">{user.full_name}</div>
            <div className="user-card__role">{roleLabels[user.role]}</div>
          </div>
          <button className="logout-btn" onClick={logout} aria-label="خروج از حساب" title="خروج از حساب">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
