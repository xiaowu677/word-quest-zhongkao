import { describe, expect, it } from "vitest";
import type { WordEntry } from "../types";
import {
  buildChoiceOptions,
  buildClozePrompt,
  collocationPhrase
} from "./questions";

const base: Omit<WordEntry, "id" | "word" | "meaningShort" | "meaningZh" | "exampleEn"> = {
  pos: "n.",
  posGroup: "n.",
  collocations: ["make friends"],
  tier: "核心高频",
  frequencyPapers: 50,
  frequencyOccurrences: 100,
  source: "test",
  clozeEligible: true,
  contentVersion: "test"
};

const words: WordEntry[] = [
  { ...base, id: "friend", word: "friend", meaningShort: "朋友", meaningZh: "朋友", exampleEn: "A friend helps me." },
  { ...base, id: "school", word: "school", meaningShort: "学校", meaningZh: "学校", exampleEn: "I go to school." },
  { ...base, id: "word", word: "word", meaningShort: "单词", meaningZh: "单词", exampleEn: "This word is new." },
  { ...base, id: "day", word: "day", meaningShort: "白天", meaningZh: "白天", exampleEn: "It is a sunny day." },
  { ...base, id: "family", word: "family", meaningShort: "家庭", meaningZh: "家庭", exampleEn: "My family is here." },
  { ...base, id: "water", word: "water", meaningShort: "水", meaningZh: "水", exampleEn: "We drink water." }
];

describe("question builders", () => {
  it("returns four unique options including the answer", () => {
    const options = buildChoiceOptions(words[0], words, "seed");

    expect(options).toHaveLength(4);
    expect(new Set(options.map((item) => item.id)).size).toBe(4);
    expect(options.some((item) => item.id === words[0].id)).toBe(true);
    expect(options.every((item) => item.posGroup === "n.")).toBe(true);
  });

  it("blanks the target word for cloze questions", () => {
    expect(buildClozePrompt(words[0])).toBe("A ____ helps me.");
  });

  it("selects a collocation containing the target word", () => {
    expect(collocationPhrase(words[0])).toBe("make friends");
  });
});
