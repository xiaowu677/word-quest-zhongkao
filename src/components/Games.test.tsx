import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MatchRound, QuestionRound } from "./Games";
import type { SessionRound, WordEntry } from "../types";

const words: WordEntry[] = [
  "people",
  "make",
  "get",
  "take",
  "like"
].map((word, index) => ({
  id: word,
  word,
  pos: "v.",
  posGroup: "v.",
  meaningZh: ["人们", "制作", "得到", "拿", "喜欢"][index],
  meaningShort: ["人们", "制作", "得到", "拿", "喜欢"][index],
  collocations: [`${word} well`],
  exampleEn: `People ${word} well.`,
  tier: "核心高频",
  frequencyPapers: 50,
  frequencyOccurrences: 100,
  source: "test",
  clozeEligible: true,
  contentVersion: "test"
}));

describe("game components", () => {
  it("reports each correctly matched pair", () => {
    const onResult = vi.fn();
    const round: SessionRound = {
      id: "match",
      mode: "match",
      wordIds: words.map((word) => word.id)
    };
    render(
      <MatchRound
        round={round}
        byId={new Map(words.map((word) => [word.id, word]))}
        seed="match-test"
        soundEnabled={false}
        onResult={onResult}
        onComplete={() => {}}
      />
    );

    for (const word of words) {
      fireEvent.click(screen.getByRole("button", { name: word.word }));
      fireEvent.click(screen.getByRole("button", { name: word.meaningShort }));
    }

    expect(onResult).toHaveBeenCalledTimes(5);
    expect(onResult).toHaveBeenCalledWith("people", true, false);
  });

  it("grades a word-to-meaning choice and reveals the answer", () => {
    const onAnswer = vi.fn();
    const onComplete = vi.fn();
    const round: SessionRound = {
      id: "choice",
      mode: "choice",
      wordIds: ["people"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[0]}
        words={words}
        speechEnabled={false}
        soundEnabled={false}
        isRetry={false}
        wordToMeaning
        onAnswer={onAnswer}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "人们" }));
    expect(onAnswer).toHaveBeenCalledWith(true, false, undefined);
    expect(screen.getByText("答对了")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "下一题" }));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("falls back to a visible meaning prompt when speech is unavailable", () => {
    const onAnswer = vi.fn();
    const round: SessionRound = {
      id: "listening",
      mode: "listening",
      wordIds: ["people"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[0]}
        words={words}
        speechEnabled={false}
        soundEnabled={false}
        isRetry={false}
        wordToMeaning={false}
        onAnswer={onAnswer}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText("语音不可用，改为根据释义选词")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "people" }));
    expect(onAnswer).toHaveBeenCalledWith(true, false, "choice");
  });

  it("renders a verified example as a cloze question", () => {
    const round: SessionRound = {
      id: "cloze",
      mode: "cloze",
      wordIds: ["make"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[1]}
        words={words}
        speechEnabled={false}
        soundEnabled={false}
        isRetry={false}
        wordToMeaning={false}
        onAnswer={() => {}}
        onComplete={() => {}}
      />
    );

    expect(screen.getByText("People ____ well.")).toBeInTheDocument();
  });

  it("matches a word with its collocation", () => {
    const onAnswer = vi.fn();
    const round: SessionRound = {
      id: "collocation",
      mode: "collocation",
      wordIds: ["make"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[1]}
        words={words}
        speechEnabled={false}
        soundEnabled={false}
        isRetry={false}
        wordToMeaning={false}
        onAnswer={onAnswer}
        onComplete={() => {}}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "make well" }));
    expect(onAnswer).toHaveBeenCalledWith(true, false, undefined);
  });

  it("automatically plays Microsoft audio for an English word prompt", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const round: SessionRound = {
      id: "choice-audio",
      mode: "choice",
      wordIds: ["people"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[0]}
        words={words}
        speechEnabled
        soundEnabled={false}
        isRetry={false}
        wordToMeaning
        onAnswer={() => {}}
        onComplete={() => {}}
      />
    );

    await waitFor(() => expect(play).toHaveBeenCalledOnce());
    expect((play.mock.instances[0] as unknown as HTMLAudioElement).src).toContain(
      "/audio/words/people.mp3"
    );
  });

  it("does not auto-play when the English answer would be revealed", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const round: SessionRound = {
      id: "choice-audio-reverse",
      mode: "choice",
      wordIds: ["people"]
    };
    render(
      <QuestionRound
        round={round}
        word={words[0]}
        words={words}
        speechEnabled
        soundEnabled={false}
        isRetry={false}
        wordToMeaning={false}
        onAnswer={() => {}}
        onComplete={() => {}}
      />
    );

    await Promise.resolve();
    expect(play).not.toHaveBeenCalled();
  });
});
