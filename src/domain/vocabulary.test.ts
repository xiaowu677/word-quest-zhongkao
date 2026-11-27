import { describe, expect, it } from "vitest";
import { parseVocabularyCsv } from "./vocabulary";

const CSV = `编号,层级,单词,词性,中文释义,常见搭配/用法,简短例句,真题覆盖卷数,出现次数,依据来源
001,核心高频,make,v.,制作；使得,make sure；make friends,This can make a difference.,57,710,K22
002,高频,TV,n.,电视；电视机,watch TV；TV program,I watch TV at home.,30,68,K22
003,核心高频,good,adj.,好的；擅长的,be good at；be good for,Exercise is good for health.,57,304,K22`;

describe("parseVocabularyCsv", () => {
  it("normalizes stable word ids and display forms", () => {
    const words = parseVocabularyCsv(CSV);

    expect(words).toHaveLength(3);
    expect(words[1]).toMatchObject({
      id: "tv",
      word: "TV",
      pos: "n.",
      meaningShort: "电视"
    });
  });

  it("splits collocations and flags exact-example cloze support", () => {
    const [make, , good] = parseVocabularyCsv(CSV);

    expect(make.collocations).toEqual(["make sure", "make friends"]);
    expect(make.clozeEligible).toBe(true);
    expect(good.clozeEligible).toBe(true);
  });

  it("rejects duplicate normalized words", () => {
    const duplicate = `${CSV}\n004,常考,MAKE,v.,制作,make sth,Make a plan.,10,20,K22`;

    expect(() => parseVocabularyCsv(duplicate)).toThrow(/duplicate/i);
  });
});
