import { ArrowRight, Flame, RotateCcw, Sparkles, Target } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { words } from "../data/words";
import {
  coverageStats,
  getCurrentMissionIndex,
  todayKey
} from "../domain/learning";
import { activeSessionRemaining, useApp } from "../lib/app-state";
import { ActionRow, PageHeader, ProgressBar, StatTile } from "../components/Ui";

export function DashboardPage() {
  const navigate = useNavigate();
  const { state, ready, startDailySession } = useApp();
  const stats = coverageStats(words, state.progress);
  const missionIndex = getCurrentMissionIndex(words, state.progress);
  const chapterNumber = Math.floor(missionIndex / 5) + 1;
  const missionNumber = (missionIndex % 5) + 1;
  const missionWords = words.slice(missionIndex * 20, missionIndex * 20 + 20);
  const missionCovered = missionWords.filter(
    (word) => (state.progress[word.id]?.seenCount || 0) > 0
  ).length;
  const accuracy =
    state.totalAttempts > 0
      ? Math.round((state.correctAttempts / state.totalAttempts) * 100)
      : 0;
  const weak = Object.values(state.progress).filter(
    (item) => item.status === "leech" || item.lapseCount > 0
  ).length;

  const begin = () => {
    if (!state.activeSession) startDailySession();
    navigate("/session");
  };

  return (
    <div className="page dashboard-page">
      <PageHeader
        eyebrow={`1000 WORDS · ${todayKey()}`}
        title="今天，继续往前走。"
        description="短时练习，自动混合复习，不漏掉任何一个词。"
      />

      <section className="hero-card">
        <div className="hero-copy">
          <span className="hero-kicker">
            {state.activeSession ? "未完成练习" : "今日学习路线"}
          </span>
          <h2>
            第 {chapterNumber} 章 · 第 {missionNumber} 关
          </h2>
          <p>
            {state.activeSession
              ? `还剩 ${activeSessionRemaining(state.activeSession)} 个词，接着上次继续。`
              : missionCovered > 0
                ? `本关已完成 ${missionCovered}/20 个词，今天继续混入到期复习。`
                : "从认词、搭配到听音，一局约 5—8 分钟。"}
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="button button-primary button-light"
              onClick={begin}
              disabled={!ready}
            >
              {state.activeSession ? "继续练习" : "开始今日任务"}
              <ArrowRight size={18} />
            </button>
            <Link className="text-link light" to="/practice">
              自由练习
            </Link>
          </div>
        </div>

        <div className="hero-orbit" aria-label={`总覆盖率 ${stats.percent}%`}>
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="70" className="ring-track" />
            <circle
              cx="90"
              cy="90"
              r="70"
              className="ring-value"
              pathLength="100"
              strokeDasharray={`${stats.percent} 100`}
            />
          </svg>
          <div>
            <strong>{stats.percent}%</strong>
            <span>已见面</span>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <StatTile
          label="已见面"
          value={`${stats.covered}`}
          note={`共 ${stats.total} 词`}
          tone="green"
        />
        <StatTile
          label="今日待复习"
          value={stats.due}
          note="按间隔自动到期"
          tone="gold"
        />
        <StatTile
          label="已稳固"
          value={stats.stable}
          note="跨日期、跨题型答对"
        />
        <StatTile
          label="累计正确率"
          value={`${accuracy}%`}
          note={`${state.sessionsCompleted} 局已完成`}
          tone="coral"
        />
      </section>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">TODAY&apos;S MIX</span>
              <h2>今天练什么</h2>
            </div>
            <Sparkles size={21} />
          </div>
          <div className="mix-strip">
            <div>
              <strong>5</strong>
              <span>中英闪配</span>
            </div>
            <div>
              <strong>10</strong>
              <span>词义四选一</span>
            </div>
            <div>
              <strong>5</strong>
              <span>听音/语境/搭配</span>
            </div>
          </div>
          <p className="muted">
            轮换题按听音、补词、搭配循环；复习时优先换一种题型。
          </p>
          <div className="callout">
            <Target size={18} />
            <span>一局 20 个目标词，错词会自动回到队列。</span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">QUICK START</span>
              <h2>接下来</h2>
            </div>
          </div>
          <div className="action-list">
            <ActionRow
              icon={<RotateCcw size={19} />}
              title="错词与到期复习"
              detail={weak ? `${weak} 个薄弱词等你加固` : "暂无顽固错词"}
              onClick={begin}
            />
            <ActionRow
              icon={<Flame size={19} />}
              title="学习统计"
              detail={`累计学习 ${state.studyDays.length} 天`}
              onClick={() => navigate("/stats")}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
