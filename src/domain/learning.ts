import type {
  AppState,
  CoverageStats,
  GameMode,
  SessionBuildOptions,
  SessionPlan,
  WordEntry,
  WordProgress
} from "../types";

export const MISSION_SIZE = 20;
export const CHAPTER_SIZE = 100;
export const SESSION_SIZE = 20;
export const REVIEW_INTERVALS = [0, 1, 3, 7, 14, 30] as const;

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(date: string, days: number): string {
  const next = parseLocalDate(date);
  next.setDate(next.getDate() + days);
  return dateKey(next);
}

export function todayKey(date = new Date()): string {
  return dateKey(date);
}

export function createInitialProgress(wordId: string): WordProgress {
  return {
    wordId,
    status: "new",
    reviewStep: 0,
    nextDueOn: "",
    seenCount: 0,
    correctFirstTry: 0,
    correctTotal: 0,
    lapseCount: 0,
    modesSeen: [],
    correctDays: []
  };
}

export function applyAnswer(
  progress: WordProgress,
  result: {
    today: string;
    correct: boolean;
    usedHint: boolean;
    mode: GameMode;
  }
): WordProgress {
  const modesSeen = Array.from(
    new Set([...progress.modesSeen, result.mode])
  ) as GameMode[];
  const correctDays = result.correct
    ? Array.from(new Set([...progress.correctDays, result.today])).slice(-10)
    : progress.correctDays;

  if (result.correct) {
    const advances = !result.usedHint;
    const reviewStep = advances
      ? Math.min(5, Math.max(1, progress.reviewStep + 1))
      : progress.reviewStep;
    const dueDays = result.usedHint ? 1 : REVIEW_INTERVALS[reviewStep] || 30;
    const stable =
      reviewStep >= 3 &&
      correctDays.length >= 3 &&
      modesSeen.length >= 2;

    return {
      ...progress,
      status: stable ? "stable" : reviewStep > 0 ? "review" : "learning",
      reviewStep,
      nextDueOn: addDays(result.today, dueDays),
      seenCount: progress.seenCount + 1,
      correctFirstTry:
        progress.correctFirstTry + (result.usedHint ? 0 : 1),
      correctTotal: progress.correctTotal + 1,
      modesSeen,
      correctDays,
      lastSeenAt: new Date().toISOString(),
      lastResult: "correct"
    };
  }

  const lapseCount = progress.lapseCount + 1;
  return {
    ...progress,
    status: lapseCount >= 3 ? "leech" : "learning",
    reviewStep: Math.max(0, progress.reviewStep - 2),
    nextDueOn: addDays(result.today, 1),
    seenCount: progress.seenCount + 1,
    lapseCount,
    modesSeen,
    correctDays,
    lastSeenAt: new Date().toISOString(),
    lastResult: "wrong"
  };
}

export function createDefaultState(contentVersion: string): AppState {
  return {
    schemaVersion: 1,
    contentVersion,
    progress: {},
    sessionsCompleted: 0,
    totalAttempts: 0,
    correctAttempts: 0,
    studyDays: [],
    settings: {
      speechEnabled: true,
      soundEnabled: true
    },
    activeSession: null
  };
}

export function isMissionComplete(
  words: WordEntry[],
  progress: Record<string, WordProgress>,
  missionIndex: number
): boolean {
  const mission = words.slice(
    missionIndex * MISSION_SIZE,
    (missionIndex + 1) * MISSION_SIZE
  );
  return mission.length === MISSION_SIZE && mission.every((word) => (progress[word.id]?.seenCount || 0) > 0);
}

export function getCurrentMissionIndex(
  words: WordEntry[],
  progress: Record<string, WordProgress>
): number {
  const missionCount = Math.ceil(words.length / MISSION_SIZE);
  for (let missionIndex = 0; missionIndex < missionCount; missionIndex += 1) {
    if (!isMissionComplete(words, progress, missionIndex)) return missionIndex;
  }
  return Math.max(0, missionCount - 1);
}

export function coverageStats(
  words: WordEntry[],
  progress: Record<string, WordProgress>,
  today = todayKey()
): CoverageStats {
  let covered = 0;
  let due = 0;
  let stable = 0;
  let leech = 0;
  let learning = 0;

  for (const word of words) {
    const item = progress[word.id];
    if (!item || item.seenCount === 0) continue;
    covered += 1;
    if (item.nextDueOn && item.nextDueOn <= today) due += 1;
    if (item.status === "stable") stable += 1;
    if (item.status === "leech") leech += 1;
    if (item.status === "learning" || item.status === "review") learning += 1;
  }

  return {
    total: words.length,
    covered,
    percent: Math.round((covered / words.length) * 100),
    due,
    stable,
    leech,
    learning
  };
}

function unique<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

export function buildSessionPlan(
  words: WordEntry[],
  state: AppState,
  options: SessionBuildOptions
): SessionPlan {
  const size = options.size || SESSION_SIZE;
  const byId = new Map(words.map((word) => [word.id, word]));
  const dueWords = words
    .filter((word) => {
      const item = state.progress[word.id];
      return item && item.seenCount > 0 && item.nextDueOn && item.nextDueOn <= options.today;
    })
    .sort((a, b) => {
      const pa = state.progress[a.id];
      const pb = state.progress[b.id];
      return pa.nextDueOn.localeCompare(pb.nextDueOn) || pb.lapseCount - pa.lapseCount;
    })
    .slice(0, 6);

  const weakWords = words
    .filter((word) => {
      const item = state.progress[word.id];
      return (
        item &&
        item.seenCount > 0 &&
        (item.status === "leech" || item.lapseCount > 0) &&
        !dueWords.some((due) => due.id === word.id)
      );
    })
    .sort((a, b) => state.progress[b.id].lapseCount - state.progress[a.id].lapseCount)
    .slice(0, 4);

  const selectedIds = new Set([...dueWords, ...weakWords].map((word) => word.id));
  const missionIndex = getCurrentMissionIndex(words, state.progress);
  const missionStart = missionIndex * MISSION_SIZE;
  const orderedUnseen = [
    ...words.slice(missionStart, missionStart + MISSION_SIZE),
    ...words.slice(0, missionStart),
    ...words.slice(missionStart + MISSION_SIZE)
  ].filter((word) => !state.progress[word.id] && !selectedIds.has(word.id));

  const selectedWords = [...dueWords, ...weakWords];
  for (const word of orderedUnseen) {
    if (selectedWords.length >= size) break;
    selectedWords.push(word);
    selectedIds.add(word.id);
  }

  const reviewFill = words
    .filter((word) => !selectedIds.has(word.id) && state.progress[word.id]?.seenCount)
    .sort((a, b) => {
      const pa = state.progress[a.id];
      const pb = state.progress[b.id];
      return pa.reviewStep - pb.reviewStep || pa.nextDueOn.localeCompare(pb.nextDueOn);
    });

  for (const word of reviewFill) {
    if (selectedWords.length >= size) break;
    selectedWords.push(word);
    selectedIds.add(word.id);
  }

  if (selectedWords.length < size) {
    const allUnseen = words.filter((word) => !selectedIds.has(word.id));
    for (const word of allUnseen) {
      if (selectedWords.length >= size) break;
      selectedWords.push(word);
    }
  }

  const finalWords = selectedWords.slice(0, size);
  let advancedMode = options.advancedMode;
  let advancedWords: WordEntry[];
  if (advancedMode === "cloze") {
    const eligible = finalWords.filter((word) => word.clozeEligible);
    if (eligible.length >= 5) {
      advancedWords = eligible.slice(0, 5);
    } else {
      advancedMode = "collocation";
      advancedWords = finalWords.filter(
        (word) => !eligible.slice(0, 5).some((item) => item.id === word.id)
      ).slice(0, 5);
    }
  } else {
    advancedWords = finalWords.slice(15, 20);
  }

  const advancedIds = new Set(advancedWords.map((word) => word.id));
  const remainingWords = finalWords.filter((word) => !advancedIds.has(word.id));
  const matchWords = remainingWords.slice(0, 5);
  const choiceWords = remainingWords.slice(5, 15);

  const rounds = [
    {
      id: "match-0",
      mode: "match" as const,
      wordIds: matchWords.map((word) => word.id)
    },
    ...choiceWords.map((word, index) => ({
      id: `choice-${index}`,
      mode: "choice" as const,
      wordIds: [word.id]
    })),
    ...advancedWords.map((word, index) => ({
      id: `advanced-${index}`,
      mode: advancedMode,
      wordIds: [word.id]
    }))
  ];

  const uniqueWordIds = unique(rounds.flatMap((round) => round.wordIds));
  if (uniqueWordIds.length !== size) {
    throw new Error(`Session planner produced ${uniqueWordIds.length} unique words`);
  }

  return {
    id: `session-${options.seed}`,
    createdAt: new Date().toISOString(),
    rounds,
    uniqueWordIds,
    currentRoundIndex: 0,
    completedWordIds: [],
    correctWords: 0,
    incorrectWords: 0,
    retryCounts: {}
  };
}

export function enqueueRetryRound(
  plan: SessionPlan,
  wordId: string,
  mode: GameMode
): SessionPlan {
  const currentCount = plan.retryCounts[wordId] || 0;
  if (currentCount >= 2) {
    return plan;
  }

  const rounds = [...plan.rounds];
  const insertionIndex = Math.min(rounds.length, plan.currentRoundIndex + 5);
  rounds.splice(insertionIndex, 0, {
    id: `retry-${wordId}-${currentCount + 1}`,
    mode,
    wordIds: [wordId]
  });

  return {
    ...plan,
    rounds,
    retryCounts: {
      ...plan.retryCounts,
      [wordId]: currentCount + 1
    }
  };
}

export function buildPracticeSession(
  words: WordEntry[],
  state: AppState,
  options: {
    chapterIndex: number;
    missionIndex?: number;
    mode: GameMode;
    seed: string;
    size?: number;
  }
): SessionPlan {
  const size = options.size || SESSION_SIZE;
  const start = options.chapterIndex * CHAPTER_SIZE;
  const chapterWords =
    options.missionIndex === undefined
      ? words.slice(start, start + CHAPTER_SIZE)
      : words.slice(
          options.missionIndex * MISSION_SIZE,
          (options.missionIndex + 1) * MISSION_SIZE
        );
  const usableWords =
    options.mode === "cloze"
      ? chapterWords.filter((word) => word.clozeEligible)
      : chapterWords;
  const selected = [...usableWords]
    .sort((a, b) => {
      const pa = state.progress[a.id];
      const pb = state.progress[b.id];
      const rank = (item?: WordProgress) => {
        if (!item || item.seenCount === 0) return 0;
        if (item.status === "leech" || item.lapseCount > 0) return 1;
        if (item.nextDueOn && item.nextDueOn <= todayKey()) return 2;
        return 3;
      };
      return rank(pa) - rank(pb) || (pa?.lastSeenAt || "").localeCompare(pb?.lastSeenAt || "");
    })
    .slice(0, size);

  const rounds =
    options.mode === "match"
      ? Array.from({ length: Math.ceil(selected.length / 5) }, (_, index) => ({
          id: `match-${index}`,
          mode: options.mode,
          wordIds: selected.slice(index * 5, index * 5 + 5).map((word) => word.id)
        }))
      : selected.map((word, index) => ({
          id: `${options.mode}-${index}`,
          mode: options.mode,
          wordIds: [word.id]
        }));

  return {
    id: `practice-${Date.now()}`,
    createdAt: new Date().toISOString(),
    rounds,
    uniqueWordIds: unique(rounds.flatMap((round) => round.wordIds)),
    currentRoundIndex: 0,
    completedWordIds: [],
    correctWords: 0,
    incorrectWords: 0,
    retryCounts: {}
  };
}

export function chapterStats(
  words: WordEntry[],
  progress: Record<string, WordProgress>
) {
  const chapters = [];
  for (let chapterIndex = 0; chapterIndex < Math.ceil(words.length / CHAPTER_SIZE); chapterIndex += 1) {
    const chapterWords = words.slice(
      chapterIndex * CHAPTER_SIZE,
      (chapterIndex + 1) * CHAPTER_SIZE
    );
    const covered = chapterWords.filter((word) => (progress[word.id]?.seenCount || 0) > 0).length;
    const stable = chapterWords.filter((word) => progress[word.id]?.status === "stable").length;
    const missions = [];
    for (let localMission = 0; localMission < 5; localMission += 1) {
      const missionIndex = chapterIndex * 5 + localMission;
      const start = missionIndex * MISSION_SIZE;
      const missionWords = words.slice(start, start + MISSION_SIZE);
      missions.push({
        index: missionIndex,
        covered: missionWords.filter(
          (word) => (progress[word.id]?.seenCount || 0) > 0
        ).length,
        complete: isMissionComplete(words, progress, missionIndex)
      });
    }
    chapters.push({
      index: chapterIndex,
      number: chapterIndex + 1,
      words: chapterWords,
      covered,
      stable,
      percent: Math.round((covered / Math.max(1, chapterWords.length)) * 100),
      missions
    });
  }
  return chapters;
}
