export type WordTier =
  | "核心高频"
  | "高频"
  | "常考"
  | "拓展"
  | "进阶拓展";

export type GameMode =
  | "match"
  | "choice"
  | "listening"
  | "cloze"
  | "collocation";

export type WordStatus =
  | "new"
  | "learning"
  | "review"
  | "stable"
  | "leech";

export interface WordEntry {
  id: string;
  word: string;
  pos: string;
  posGroup: string;
  meaningZh: string;
  meaningShort: string;
  collocations: string[];
  exampleEn: string;
  tier: WordTier;
  frequencyPapers: number;
  frequencyOccurrences: number;
  source: string;
  clozeEligible: boolean;
  contentVersion: string;
}

export interface WordProgress {
  wordId: string;
  status: WordStatus;
  reviewStep: number;
  nextDueOn: string;
  seenCount: number;
  correctFirstTry: number;
  correctTotal: number;
  lapseCount: number;
  modesSeen: GameMode[];
  correctDays: string[];
  lastSeenAt?: string;
  lastResult?: "correct" | "wrong";
}

export interface SessionRound {
  id: string;
  mode: GameMode;
  wordIds: string[];
}

export interface SessionPlan {
  id: string;
  createdAt: string;
  rounds: SessionRound[];
  uniqueWordIds: string[];
  currentRoundIndex: number;
  completedWordIds: string[];
  correctWords: number;
  incorrectWords: number;
  retryCounts: Record<string, number>;
}

export interface SessionSettings {
  speechEnabled: boolean;
  soundEnabled: boolean;
}

export interface AppState {
  schemaVersion: 1;
  contentVersion: string;
  progress: Record<string, WordProgress>;
  sessionsCompleted: number;
  totalAttempts: number;
  correctAttempts: number;
  studyDays: string[];
  settings: SessionSettings;
  activeSession: SessionPlan | null;
}

export interface SessionBuildOptions {
  today: string;
  seed: string;
  advancedMode: Exclude<GameMode, "match" | "choice">;
  size?: number;
}

export interface CoverageStats {
  total: number;
  covered: number;
  percent: number;
  due: number;
  stable: number;
  leech: number;
  learning: number;
}
