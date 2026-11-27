import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import { contentVersion, words } from "../data/words";
import {
  applyAnswer,
  buildPracticeSession,
  buildSessionPlan,
  createDefaultState,
  createInitialProgress,
  enqueueRetryRound,
  todayKey
} from "../domain/learning";
import type {
  AppState,
  GameMode,
  SessionPlan,
  WordProgress
} from "../types";
import { clearAppState, loadAppState, saveAppState } from "./storage";
import { useClickSounds } from "./sounds";

interface StartPracticeOptions {
  chapterIndex: number;
  missionIndex?: number;
  mode: GameMode;
}

interface AppContextValue {
  state: AppState;
  ready: boolean;
  startDailySession: () => void;
  startPracticeSession: (options: StartPracticeOptions) => void;
  recordAnswer: (
    wordId: string,
    correct: boolean,
    usedHint: boolean,
    mode: GameMode
  ) => void;
  completeRound: () => void;
  setSpeechEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  resetProgress: () => Promise<void>;
  exportSnapshot: () => string;
  importSnapshot: (json: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const ADVANCED_MODES = ["listening", "cloze", "collocation"] as const;

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() =>
    createDefaultState(contentVersion)
  );
  const [ready, setReady] = useState(false);
  const hasLoaded = useRef(false);
  useClickSounds(ready && state.settings.soundEnabled);

  useEffect(() => {
    let mounted = true;
    loadAppState(contentVersion).then((loaded) => {
      if (!mounted) return;
      const validIds = new Set(words.map((word) => word.id));
      const progress = Object.fromEntries(
        Object.entries(loaded.progress).filter(([wordId]) => validIds.has(wordId))
      );
      const activeSession =
        loaded.activeSession &&
        loaded.activeSession.uniqueWordIds.every((wordId) => validIds.has(wordId)) &&
        loaded.activeSession.currentRoundIndex >= 0 &&
        loaded.activeSession.currentRoundIndex < loaded.activeSession.rounds.length
          ? loaded.activeSession
          : null;
      setState({ ...loaded, progress, activeSession });
      setReady(true);
      hasLoaded.current = true;
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !hasLoaded.current) return;
    void saveAppState(state).catch((error) => {
      console.error("Unable to save progress", error);
    });
  }, [ready, state]);

  const startDailySession = useCallback(() => {
    setState((previous) => {
      if (previous.activeSession) return previous;
      const today = todayKey();
      const sessionNumber = previous.sessionsCompleted;
      const plan = buildSessionPlan(words, previous, {
        today,
        seed: `${today}-${sessionNumber}`,
        advancedMode: ADVANCED_MODES[sessionNumber % ADVANCED_MODES.length]
      });
      return { ...previous, activeSession: plan };
    });
  }, []);

  const startPracticeSession = useCallback(
    ({ chapterIndex, missionIndex, mode }: StartPracticeOptions) => {
      setState((previous) => {
        const plan = buildPracticeSession(words, previous, {
          chapterIndex,
          missionIndex,
          mode,
          seed: `practice-${todayKey()}`
        });
        return { ...previous, activeSession: plan };
      });
    },
    []
  );

  const recordAnswer = useCallback(
    (wordId: string, correct: boolean, usedHint: boolean, mode: GameMode) => {
      setState((previous) => {
        const today = todayKey();
        const base =
          previous.progress[wordId] || createInitialProgress(wordId);
        const nextProgress = applyAnswer(base, {
          today,
          correct,
          usedHint,
          mode
        });
        let activeSession = previous.activeSession;

        if (activeSession) {
          const firstExposure = !activeSession.completedWordIds.includes(wordId);
          const completedWordIds = firstExposure
            ? [...activeSession.completedWordIds, wordId]
            : activeSession.completedWordIds;
          activeSession = {
            ...activeSession,
            completedWordIds,
            correctWords:
              activeSession.correctWords + (firstExposure && correct && !usedHint ? 1 : 0),
            incorrectWords:
              activeSession.incorrectWords + (firstExposure && !correct ? 1 : 0)
          };
          if (!correct && mode !== "match") {
            activeSession = enqueueRetryRound(activeSession, wordId, mode);
          }
        }

        const studyDays = Array.from(new Set([...previous.studyDays, today])).slice(-90);
        return {
          ...previous,
          progress: { ...previous.progress, [wordId]: nextProgress },
          totalAttempts: previous.totalAttempts + 1,
          correctAttempts: previous.correctAttempts + (correct ? 1 : 0),
          studyDays,
          activeSession
        };
      });
    },
    []
  );

  const completeRound = useCallback(() => {
    setState((previous) => {
      if (!previous.activeSession) return previous;
      const nextIndex = previous.activeSession.currentRoundIndex + 1;
      if (nextIndex < previous.activeSession.rounds.length) {
        return {
          ...previous,
          activeSession: {
            ...previous.activeSession,
            currentRoundIndex: nextIndex
          }
        };
      }
      return {
        ...previous,
        sessionsCompleted: previous.sessionsCompleted + 1,
        activeSession: null
      };
    });
  }, []);

  const setSpeechEnabled = useCallback((speechEnabled: boolean) => {
    setState((previous) => ({
      ...previous,
      settings: { ...previous.settings, speechEnabled }
    }));
  }, []);

  const setSoundEnabled = useCallback((soundEnabled: boolean) => {
    setState((previous) => ({
      ...previous,
      settings: { ...previous.settings, soundEnabled }
    }));
  }, []);

  const resetProgress = useCallback(async () => {
    const fresh = createDefaultState(contentVersion);
    setState(fresh);
    await clearAppState();
    await saveAppState(fresh);
  }, []);

  const exportSnapshot = useCallback(
    () => JSON.stringify(state, null, 2),
    [state]
  );

  const importSnapshot = useCallback((json: string) => {
    const parsed = JSON.parse(json) as AppState;
    if (parsed.schemaVersion !== 1 || typeof parsed.progress !== "object") {
      throw new Error("这不是有效的词途进度备份");
    }
    const validIds = new Set(words.map((word) => word.id));
    if (
      parsed.activeSession &&
      (!parsed.activeSession.uniqueWordIds.every((wordId) => validIds.has(wordId)) ||
        parsed.activeSession.currentRoundIndex < 0 ||
        parsed.activeSession.currentRoundIndex >= parsed.activeSession.rounds.length)
    ) {
      throw new Error("备份中的未完成练习与当前词表不兼容");
    }
    setState({ ...parsed, contentVersion });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      ready,
      startDailySession,
      startPracticeSession,
      recordAnswer,
      completeRound,
      setSpeechEnabled,
      setSoundEnabled,
      resetProgress,
      exportSnapshot,
      importSnapshot
    }),
    [
      state,
      ready,
      startDailySession,
      startPracticeSession,
      recordAnswer,
      completeRound,
      setSpeechEnabled,
      setSoundEnabled,
      resetProgress,
      exportSnapshot,
      importSnapshot
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}

export function progressFor(
  state: AppState,
  wordId: string
): WordProgress | undefined {
  return state.progress[wordId];
}

export function activeSessionRemaining(plan: SessionPlan): number {
  return Math.max(0, plan.uniqueWordIds.length - plan.completedWordIds.length);
}
