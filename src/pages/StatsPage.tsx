import { Award, CalendarDays, Target } from "lucide-react";
import { words } from "../data/words";
import { chapterStats, coverageStats, todayKey } from "../domain/learning";
import { useApp } from "../lib/app-state";
import { PageHeader, ProgressBar, StatTile } from "../components/Ui";

function currentStreak(days: Set<string>): number {
  const cursor = new Date(`${todayKey()}T12:00:00`);
  let streak = 0;
  while (true) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    const day = String(cursor.getDate()).padStart(2, "0");
    if (!days.has(`${year}-${month}-${day}`)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function StatsPage() {
  const { state } = useApp();
  const stats = coverageStats(words, state.progress);
  const chapters = chapterStats(words, state.progress);
  const accuracy =
    state.totalAttempts > 0
      ? Math.round((state.correctAttempts / state.totalAttempts) * 100)
      : 0;
  const streak = currentStreak(new Set(state.studyDays));
  const untouched = stats.total - stats.covered;

  return (
    <div className="page">
      <PageHeader
        eyebrow="LEARNING REPORT"
        title="学习统计"
        description="覆盖率说明词表走了多远；稳固率说明真正记住了多少。"
      />

      <section className="stats-grid stats-wide">
        <StatTile label="总覆盖率" value={`${stats.percent}%`} note={`${stats.covered}/1000`} tone="green" />
        <StatTile label="已稳固" value={stats.stable} note="至少跨3天、2种题型" tone="gold" />
        <StatTile label="累计正确率" value={`${accuracy}%`} note={`${state.totalAttempts} 次作答`} tone="coral" />
        <StatTile label="连续学习" value={`${streak}天`} note={`${state.sessionsCompleted} 局完成`} />
      </section>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">MASTERY</span>
              <h2>词库状态</h2>
            </div>
            <Target size={21} />
          </div>
          <div className="legend-list">
            <div>
              <span className="legend-dot untouched" />
              <span>未覆盖</span>
              <strong>{untouched}</strong>
            </div>
            <div>
              <span className="legend-dot learning" />
              <span>学习中</span>
              <strong>{stats.learning}</strong>
            </div>
            <div>
              <span className="legend-dot stable" />
              <span>已稳固</span>
              <strong>{stats.stable}</strong>
            </div>
            <div>
              <span className="legend-dot leech" />
              <span>顽固词</span>
              <strong>{stats.leech}</strong>
            </div>
          </div>
          <ProgressBar value={stats.percent} tone="green" label="总覆盖率" />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">HABIT</span>
              <h2>学习节奏</h2>
            </div>
            <CalendarDays size={21} />
          </div>
          <div className="week-row">
            {Array.from({ length: 7 }, (_, offset) => {
              const date = new Date();
              date.setDate(date.getDate() - (6 - offset));
              const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const active = state.studyDays.includes(key);
              return (
                <span className={active ? "day active" : "day"} key={key}>
                  {["日", "一", "二", "三", "四", "五", "六"][date.getDay()]}
                </span>
              );
            })}
          </div>
          <div className="callout">
            <Award size={18} />
            <span>连续学习按“当天完成至少一局”计算，不以登录天数计算。</span>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">CHAPTER COVERAGE</span>
            <h2>章节热力图</h2>
          </div>
        </div>
        <div className="heatmap">
          {chapters.map((chapter) => (
            <div
              key={chapter.index}
              className="heat-cell"
              style={{ "--heat": `${Math.max(0.08, chapter.percent / 100)}` } as React.CSSProperties}
              title={`第${chapter.number}章：${chapter.covered}/100`}
            >
              <strong>{chapter.number}</strong>
              <span>{chapter.percent}%</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
