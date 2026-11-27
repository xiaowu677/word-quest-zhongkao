import { ArrowRight, Check, Circle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { words } from "../data/words";
import { chapterStats } from "../domain/learning";
import { useApp } from "../lib/app-state";
import { PageHeader, ProgressBar } from "../components/Ui";

export function ChaptersPage() {
  const navigate = useNavigate();
  const { state, ready, startPracticeSession } = useApp();
  const chapters = chapterStats(words, state.progress);

  const openChapter = (chapterIndex: number, missionIndex?: number) => {
    startPracticeSession({ chapterIndex, missionIndex, mode: "choice" });
    navigate("/session");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="10 CHAPTERS · 50 MISSIONS"
        title="章节地图"
        description="每章100词，每关20词。每关完整覆盖后才算通过。"
      />

      <div className="chapter-grid">
        {chapters.map((chapter) => (
          <article className="chapter-card" key={chapter.index}>
            <div className="chapter-top">
              <span className="chapter-number">
                {String(chapter.number).padStart(2, "0")}
              </span>
              <span className="chapter-percent">{chapter.percent}%</span>
            </div>
            <h2>第 {chapter.number} 章</h2>
            <p>
              已见面 {chapter.covered}/100 · 已稳固 {chapter.stable}
            </p>
            <ProgressBar
              value={chapter.percent}
              tone={chapter.percent === 100 ? "green" : "gold"}
              label={`第${chapter.number}章覆盖率`}
            />
            <div className="mission-row">
              {chapter.missions.map((mission) => (
                <button
                  type="button"
                  className={`mission-dot${mission.complete ? " complete" : ""}`}
                  key={mission.index}
                  title={`第${mission.index + 1}关：${mission.covered}/20`}
                  aria-label={`练习第${mission.index + 1}关`}
                  onClick={() => openChapter(chapter.index, mission.index)}
                  disabled={!ready}
                >
                  {mission.complete ? <Check size={13} /> : <Circle size={10} />}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="button button-ghost button-full"
              onClick={() =>
                openChapter(
                  chapter.index,
                  chapter.percent === 100
                    ? undefined
                    : chapter.missions.find((mission) => !mission.complete)?.index
                )
              }
              disabled={!ready}
            >
              {chapter.percent === 100 ? "章节检查" : "进入练习"}
              <ArrowRight size={17} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
