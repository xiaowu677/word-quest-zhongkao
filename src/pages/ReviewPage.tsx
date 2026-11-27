import { BookmarkX, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { words } from "../data/words";
import { todayKey } from "../domain/learning";
import { useApp } from "../lib/app-state";
import { EmptyState, PageHeader } from "../components/Ui";

export function ReviewPage() {
  const navigate = useNavigate();
  const { state, ready, startDailySession } = useApp();
  const wordMap = new Map(words.map((word) => [word.id, word]));
  const today = todayKey();
  const items = Object.values(state.progress)
    .filter(
      (item) =>
        item.seenCount > 0 &&
        (item.status === "leech" ||
          item.lapseCount > 0 ||
          (item.nextDueOn && item.nextDueOn <= today))
    )
    .sort(
      (a, b) =>
        b.lapseCount - a.lapseCount || a.nextDueOn.localeCompare(b.nextDueOn)
    )
    .map((item) => ({ item, word: wordMap.get(item.wordId) }))
    .filter((entry) => entry.word);

  const begin = () => {
    if (!state.activeSession) startDailySession();
    navigate("/session");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="REVIEW QUEUE"
        title="错词与到期复习"
        description="错误不会被藏起来：先立即重问，再在下一个复习周期回来。"
        action={
          <button
            type="button"
            className="button button-primary"
            onClick={begin}
            disabled={!ready}
          >
            <RotateCcw size={18} />
            开始复习
          </button>
        }
      />

      {items.length ? (
        <div className="word-list">
          {items.map(({ item, word }) => (
            <article className="word-row" key={item.wordId}>
              <div>
                <strong>{word!.word}</strong>
                <span>{word!.meaningShort}</span>
              </div>
              <div className="word-row-meta">
                <span>{item.lapseCount} 次失误</span>
                <span>
                  {item.nextDueOn && item.nextDueOn <= today
                    ? "今日到期"
                    : `到期 ${item.nextDueOn || "待安排"}`}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<BookmarkX size={28} />}
          title="暂时没有待复习词"
          description="完成今日练习后，这里会自动收集错词和到期词。"
        />
      )}
    </div>
  );
}
