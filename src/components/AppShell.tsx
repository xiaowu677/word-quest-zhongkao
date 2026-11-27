import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Gamepad2,
  Layers3,
  RotateCcw,
  Settings
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { words } from "../data/words";
import { useApp } from "../lib/app-state";
import { useWordAudioPack } from "../lib/audio-pack";
import { AudioPackStatus } from "./AudioPackStatus";

const navigation = [
  { to: "/", label: "今日任务", icon: CalendarCheck, end: true },
  { to: "/chapters", label: "章节", icon: Layers3 },
  { to: "/practice", label: "自由练习", icon: Gamepad2 },
  { to: "/review", label: "错词本", icon: RotateCcw },
  { to: "/stats", label: "统计", icon: BarChart3 },
  { to: "/settings", label: "设置", icon: Settings }
];
const allWordIds = words.map((word) => word.id);

export function AppShell() {
  const { state, ready } = useApp();
  const audioPack = useWordAudioPack(
    allWordIds,
    ready && state.settings.speechEnabled
  );

  return (
    <div className="app-frame">
      <aside className="side-nav">
        <div className="brand">
          <div className="brand-mark">
            <BookOpen size={25} strokeWidth={2.4} />
          </div>
          <div>
            <strong>词途</strong>
            <span>中考英语高频词</span>
          </div>
        </div>

        <nav className="desktop-nav" aria-label="主导航">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            >
              <Icon size={20} />
              <span>{label}</span>
              {to === "/review" && state.activeSession ? (
                <i className="nav-dot" aria-label="有未完成练习" />
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div className="side-note">
          <span>1000 WORDS</span>
          <strong>每天一小步，词量看得见。</strong>
        </div>
      </aside>

      <main className="main-area">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="移动端主导航">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `bottom-nav-item${isActive ? " active" : ""}`}
          >
            <Icon size={19} />
            <span>{label.replace("自由", "")}</span>
          </NavLink>
        ))}
      </nav>
      <AudioPackStatus progress={audioPack} />
    </div>
  );
}
