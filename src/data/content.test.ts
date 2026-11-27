import { describe, expect, it } from "vitest";
import { contentVersion, words } from "./words";

describe("generated vocabulary content", () => {
  it("contains exactly 1000 unique words with required game fields", () => {
    expect(words).toHaveLength(1000);
    expect(new Set(words.map((word) => word.id)).size).toBe(1000);
    expect(
      words.every(
        (word) =>
          word.word &&
          word.pos &&
          word.meaningShort &&
          word.collocations.length > 0 &&
          word.exampleEn
      )
    ).toBe(true);
    expect(contentVersion).toMatch(/^[a-f0-9]{10}$/);
  });

  it("provides enough verified examples for the cloze pool", () => {
    expect(words.filter((word) => word.clozeEligible).length).toBe(978);
  });
});
