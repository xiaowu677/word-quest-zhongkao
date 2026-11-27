import { describe, expect, it } from "vitest";
import type { AppState, WordEntry, WordProgress } from "../types";
import {
  applyAnswer,
  buildPracticeSession,
  buildSessionPlan,
  coverageStats,
  createInitialProgress,
  enqueueRetryRound,
  getCurrentMissionIndex,
  isMissionComplete
} from "./learning";

const words: WordEntry[] = Array.from({ length: 40 }, (_, index) => ({
  id: `word-${index}`,
  word: `word${index}`,
  pos: "n.",
  posGroup: "n.",
  meaningZh: `释义${index}`,
  meaningShort: `释义${index}`,
  collocations: [`word${index} test`],
  exampleEn: `This is word${index}.`,
  tier: "核心高频",
  frequencyPapers: 57,
  frequencyOccurrences: 100,
  source: "test",
  clozeEligible: true,
  contentVersion: "test"
}));

function baseState(): AppState {
  return {
    schemaVersion: 1,
    contentVersion: "test",
    progress: {},
    sessionsCompleted: 0,
    totalAttempts: 0,
    correctAttempts: 0,
    studyDays: [],
    settings: { speechEnabled: true, soundEnabled: true },
    activeSession: null
  };
}

describe("learning schedule", () => {
  it("creates 20 unique words with a 5/10/5 mode split", () => {
    const plan = buildSessionPlan(words, baseState(), {
      today: "2026-11-27",
      seed: "seed",
      advancedMode: "listening"
    });
    const ids = plan.rounds.flatMap((round) => round.wordIds);

    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    expect(plan.rounds.filter((round) => round.mode === "match")).toHaveLength(1);
    expect(plan.rounds.filter((round) => round.mode === "match")[0].wordIds).toHaveLength(5);
    expect(plan.rounds.filter((round) => round.mode === "choice")).toHaveLength(10);
    expect(plan.rounds.filter((round) => round.mode === "listening")).toHaveLength(5);
  });

  it("prioritizes due and weak words while preserving new-word progress", () => {
    const state = baseState();
    for (let index = 0; index < 8; index += 1) {
      state.progress[`word-${index}`] = {
        ...createInitialProgress(`word-${index}`),
        seenCount: 2,
        nextDueOn: "2026-11-27",
        lapseCount: index < 3 ? 2 : 0,
        status: index < 3 ? "leech" : "review"
      };
    }

    const plan = buildSessionPlan(words, state, {
      today: "2026-11-27",
      seed: "seed",
      advancedMode: "listening"
    });
    const ids = plan.rounds.flatMap((round) => round.wordIds);
    const newWords = words.filter((word) => !state.progress[word.id]);

    expect(ids.filter((id) => state.progress[id]).length).toBeGreaterThan(0);
    expect(ids.filter((id) => newWords.some((word) => word.id === id)).length).toBeGreaterThanOrEqual(6);
  });

  it("advances stage, records modes, and computes stable status", () => {
    let progress = createInitialProgress("word-0");
    progress = applyAnswer(progress, {
      today: "2026-11-27",
      correct: true,
      usedHint: false,
      mode: "choice"
    });
    progress = applyAnswer(progress, {
      today: "2026-11-28",
      correct: true,
      usedHint: false,
      mode: "listening"
    });
    progress = applyAnswer(progress, {
      today: "2026-11-30",
      correct: true,
      usedHint: false,
      mode: "collocation"
    });

    expect(progress.reviewStep).toBe(3);
    expect(progress.status).toBe("stable");
    expect(progress.modesSeen).toEqual(["choice", "listening", "collocation"]);
  });

  it("demotes a wrong answer and schedules it for the next day", () => {
    const progress: WordProgress = {
      ...createInitialProgress("word-0"),
      reviewStep: 4,
      seenCount: 4,
      status: "review"
    };

    const next = applyAnswer(progress, {
      today: "2026-11-27",
      correct: false,
      usedHint: false,
      mode: "choice"
    });

    expect(next.reviewStep).toBe(2);
    expect(next.nextDueOn).toBe("2026-11-28");
    expect(next.lapseCount).toBe(1);
  });

  it("does not complete a mission until all 20 words have been seen", () => {
    const state = baseState();
    for (let index = 0; index < 19; index += 1) {
      state.progress[words[index].id] = {
        ...createInitialProgress(words[index].id),
        seenCount: 1
      };
    }

    expect(isMissionComplete(words, state.progress, 0)).toBe(false);
    state.progress[words[19].id] = {
      ...createInitialProgress(words[19].id),
      seenCount: 1
    };
    expect(isMissionComplete(words, state.progress, 0)).toBe(true);
    expect(getCurrentMissionIndex(words, state.progress)).toBe(1);
    expect(coverageStats(words, state.progress)).toMatchObject({
      covered: 20,
      total: 40,
      percent: 50
    });
  });

  it("queues a wrong word after four intervening rounds", () => {
    const plan = buildSessionPlan(words, baseState(), {
      today: "2026-11-27",
      seed: "retry",
      advancedMode: "listening"
    });

    const next = enqueueRetryRound(plan, plan.rounds[0].wordIds[0], "choice");

    expect(next.rounds[5]).toMatchObject({
      mode: "choice",
      wordIds: [plan.rounds[0].wordIds[0]]
    });
    expect(next.retryCounts[plan.rounds[0].wordIds[0]]).toBe(1);
  });

  it("builds a 20-word free practice round for a chosen mode and chapter", () => {
    const plan = buildPracticeSession(words, baseState(), {
      chapterIndex: 0,
      mode: "choice",
      seed: "practice"
    });

    expect(plan.uniqueWordIds).toHaveLength(20);
    expect(plan.rounds).toHaveLength(20);
    expect(plan.rounds.every((round) => round.mode === "choice")).toBe(true);
    expect(
      plan.uniqueWordIds.every((id) => Number(id.split("-")[1]) < 20)
    ).toBe(true);
  });

  it("keeps cloze sessions unique when eligible words are mixed through the pool", () => {
    const clozeWords = words.map((word, index) => ({
      ...word,
      clozeEligible: index % 3 !== 0
    }));

    const plan = buildSessionPlan(clozeWords, baseState(), {
      today: "2026-11-27",
      seed: "cloze",
      advancedMode: "cloze"
    });

    expect(new Set(plan.uniqueWordIds).size).toBe(20);
    expect(
      plan.rounds
        .filter((round) => round.mode === "cloze")
        .flatMap((round) => round.wordIds)
    ).toHaveLength(5);
  });

  it("covers all 1000 words through deterministic session planning", () => {
    const thousand = Array.from({ length: 1000 }, (_, index) => ({
      ...words[index % words.length],
      id: `word-${index}`,
      word: `word${index}`,
      meaningZh: `释义${index}`,
      meaningShort: `释义${index}`,
      exampleEn: `This is word${index}.`
    }));
    const state = baseState();

    for (let session = 0; session < 50; session += 1) {
      const plan = buildSessionPlan(thousand, state, {
        today: "2026-11-27",
        seed: `coverage-${session}`,
        advancedMode: "listening"
      });
      for (const wordId of plan.uniqueWordIds) {
        state.progress[wordId] = {
          ...createInitialProgress(wordId),
          seenCount: 1
        };
      }
    }

    expect(Object.keys(state.progress)).toHaveLength(1000);
    expect(coverageStats(thousand, state.progress)).toMatchObject({
      covered: 1000,
      percent: 100
    });
  });

  it("can practice one specific 20-word mission", () => {
    const plan = buildPracticeSession(words, baseState(), {
      chapterIndex: 0,
      missionIndex: 1,
      mode: "choice",
      seed: "mission"
    });

    expect(plan.uniqueWordIds).toHaveLength(20);
    expect(
      plan.uniqueWordIds.every((id) => {
        const index = Number(id.split("-")[1]);
        return index >= 20 && index < 40;
      })
    ).toBe(true);
  });
});
