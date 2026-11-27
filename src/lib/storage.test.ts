import { beforeEach, describe, expect, it } from "vitest";
import {
  buildPracticeSession,
  createDefaultState,
  createInitialProgress
} from "../domain/learning";
import type { WordEntry } from "../types";
import { clearAppState, loadAppState, saveAppState } from "./storage";

const words: WordEntry[] = Array.from({ length: 20 }, (_, index) => ({
  id: `word-${index}`,
  word: `word${index}`,
  pos: "n.",
  posGroup: "n.",
  meaningZh: `释义${index}`,
  meaningShort: `释义${index}`,
  collocations: [`word${index} test`],
  exampleEn: `This is word${index}.`,
  tier: "核心高频",
  frequencyPapers: 50,
  frequencyOccurrences: 100,
  source: "test",
  clozeEligible: true,
  contentVersion: "version-a"
}));

describe("local app state", () => {
  beforeEach(async () => {
    await clearAppState();
  });

  it("round-trips progress through IndexedDB", async () => {
    const state = createDefaultState("version-a");
    state.progress.people = {
      ...createInitialProgress("people"),
      seenCount: 2,
      correctFirstTry: 2
    };

    await saveAppState(state);
    const loaded = await loadAppState("version-a");

    expect(loaded.progress.people.seenCount).toBe(2);
    expect(loaded.progress.people.correctFirstTry).toBe(2);
  });

  it("keeps word progress when the word list version changes", async () => {
    const state = createDefaultState("version-a");
    state.progress.people = {
      ...createInitialProgress("people"),
      seenCount: 1
    };

    await saveAppState(state);
    const loaded = await loadAppState("version-b");

    expect(loaded.contentVersion).toBe("version-b");
    expect(loaded.progress.people.seenCount).toBe(1);
  });

  it("restores an unfinished active session", async () => {
    const state = createDefaultState("version-a");
    state.activeSession = buildPracticeSession(words, state, {
      chapterIndex: 0,
      mode: "choice",
      seed: "resume"
    });
    state.activeSession.currentRoundIndex = 7;

    await saveAppState(state);
    const loaded = await loadAppState("version-a");

    expect(loaded.activeSession?.currentRoundIndex).toBe(7);
    expect(loaded.activeSession?.uniqueWordIds).toHaveLength(20);
  });
});
