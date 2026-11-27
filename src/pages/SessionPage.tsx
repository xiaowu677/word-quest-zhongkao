import { ArrowLeft, Check, Home, Sparkles, Trophy, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { words } from "../data/words";
import { MatchRound, QuestionRound } from "../components/Games";
import { FullscreenButton } from "../components/FullscreenButton";
import { ProgressBar } from "../components/Ui";
import { useApp } from "../lib/app-state";
import { preloadWordAudio } from "../lib/sounds";
import type { SessionPlan } from "../types";

export function SessionPage() {
  const navigate = useNavigate();
  const {
    state,
    ready,
    recordAnswer,
    completeRound,
    startDailySession
  } = useApp();
  const [finished, setFinished] = useState<SessionPlan | null>(null);
  const byId = useMemo(() => new Map(words.map((word) => [word.id, word])), []);
  const plan = state.activeSession;

  useEffect(() => {
    if (ready && !plan && !finished) startDailySession();
  }, [ready, plan, finished, startDailySession]);

  useEffect(() => {
    if (ready && plan && state.settings.speechEnabled) {
      preloadWordAudio(plan.uniqueWordIds);
    }
  }, [plan?.id, ready, state.settings.speechEnabled]);

  if (finished) {
    const accuracy =
      finished.uniqueWordIds.length > 0
        ? Math.round((finished.correctWords / finished.uniqueWordIds.length) * 100)
        : 0;
    return (
      <div className="page session-page">
        <section className="session-summary">
          <div className="summary-badge">
            <Trophy size={30} />
          </div>
          <span className="eyebrow">SESSION COMPLETE</span>
          <h1>这一局完成了</h1>
          <p>你处理了 {finished.uniqueWordIds.length} 个目标词。错词已进入复习队列。</p>
          <div className="summary-grid">
            <div>
              <strong>{accuracy}%</strong>
              <span>首答正确</span>
            </div>
            <div>
              <strong>{finished.incorrectWords}</strong>
              <span>需要回看</span>
            </div>
            <div>
              <strong>{finished.correctWords}</strong>
              <span>首次答对</span>
            </div>
          </div>
          <div className="button-row center">
            <Link className="button button-primary" to="/">
              <Home size={17} />
              回到今日
            </Link>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => navigate("/stats")}
            >
              查看统计
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="loading-stage">
        <Sparkles size={26} />
        <span>正在准备今天的练习…</span>
      </div>
    );
  }

  const round = plan.rounds[plan.currentRoundIndex];
  if (!round) {
    return (
      <div className="loading-stage">
        <span>正在整理复习进度…</span>
      </div>
    );
  }
  const word = byId.get(round.wordIds[0]);
  if (!word) return null;

  const complete = () => {
    if (plan.currentRoundIndex === plan.rounds.length - 1) {
      setFinished(plan);
    }
    completeRound();
  };

  const progress = Math.round(
    (plan.completedWordIds.length / plan.uniqueWordIds.length) * 100
  );
  const isRetry = round.id.startsWith("retry-");
  const wordToMeaning = plan.currentRoundIndex % 2 === 0;

  return (
    <div className="page session-page">
      <div className="session-top">
        <Link className="icon-link" to="/" aria-label="退出练习">
          <ArrowLeft size={20} />
        </Link>
        <div className="session-progress">
          <div>
            <span>本局覆盖</span>
            <strong>
              {plan.completedWordIds.length}/{plan.uniqueWordIds.length}
            </strong>
          </div>
          <ProgressBar value={progress} tone="gold" label="本局覆盖进度" />
        </div>
        <div className="session-tools">
          <span className="session-mode">{round.mode.toUpperCase()}</span>
          <FullscreenButton compact />
        </div>
      </div>

      {round.mode === "match" ? (
        <MatchRound
          key={`${plan.id}:${plan.currentRoundIndex}`}
          round={round}
          byId={byId}
          seed={`${plan.id}:${round.id}`}
          soundEnabled={state.settings.soundEnabled}
          onResult={(wordId, correct, usedHint) => {
            recordAnswer(wordId, correct, usedHint, "match");
          }}
          onComplete={complete}
        />
      ) : (
        <QuestionRound
          key={`${plan.id}:${plan.currentRoundIndex}`}
          round={round}
          word={word}
          words={words}
          speechEnabled={state.settings.speechEnabled}
          soundEnabled={state.settings.soundEnabled}
          isRetry={isRetry}
          wordToMeaning={wordToMeaning}
          onAnswer={(correct, usedHint, effectiveMode) => {
            recordAnswer(word.id, correct, usedHint, effectiveMode || round.mode);
          }}
          onComplete={complete}
        />
      )}
    </div>
  );
}
