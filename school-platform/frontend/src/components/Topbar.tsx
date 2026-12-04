import { Info, Menu, Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { initials } from "../lib/format";
import { roleLabels } from "../lib/nav";

interface TopbarProps {
  title: string;
  subtitle: string;
  onMenu: () => void;
}

export function Topbar({ title, subtitle, onMenu }: TopbarProps) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="باز کردن منو">
        <Menu size={19} />
      </button>

      <div className="topbar__title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="topbar__actions">
        <span className="demo-pill">
          <Info size={12} />
          نسخه نمایشی
        </span>
        <button
          className="icon-btn"
          onClick={toggle}
          aria-label={theme === "dark" ? "فعال کردن حالت روشن" : "فعال کردن حالت تاریک"}
          title={theme === "dark" ? "حالت روشن" : "حالت تاریک"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {user && (
          <div className="user-chip">
            <span className="avatar avatar--sm">{initials(user.full_name)}</span>
            <div className="user-chip__text">
              <div className="user-chip__name">{user.full_name}</div>
              <div className="user-chip__role">{roleLabels[user.role]}</div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
