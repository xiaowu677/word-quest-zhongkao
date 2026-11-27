import {
  Check,
  Headphones,
  Lightbulb,
  Link2,
  Volume2,
  X
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildChoiceOptions, buildClozePrompt, collocationPhrase, shuffleWithSeed } from "../domain/questions";
import { playSoundEffect, playWordAudio } from "../lib/sounds";
import type { GameMode, SessionRound, WordEntry } from "../types";

interface MatchRoundProps {
  round: SessionRound;
  byId: Map<string, WordEntry>;
  seed: string;
  soundEnabled: boolean;
  onResult: (wordId: string, correct: boolean, usedHint: boolean) => void;
  onComplete: () => void;
}

export function MatchRound({
  round,
  byId,
  seed,
  soundEnabled,
  onResult,
  onComplete
}: MatchRoundProps) {
  const targets = useMemo(
    () => round.wordIds.map((id) => byId.get(id)).filter(Boolean) as WordEntry[],
    [byId, round.wordIds]
  );
  const english = useMemo(() => shuffleWithSeed(targets, `${seed}:english`), [seed, targets]);
  const chinese = useMemo(() => shuffleWithSeed(targets, `${seed}:chinese`), [seed, targets]);
  const [selectedEnglish, setSelectedEnglish] = useState<string | null>(null);
  const [selectedChinese, setSelectedChinese] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<Record<string, boolean>>({});
  const [wrongFlash, setWrongFlash] = useState(false);
  const mistakesRef = useRef(mistakes);
  const resultRef = useRef(onResult);
  mistakesRef.current = mistakes;
  resultRef.current = onResult;

  useEffect(() => {
    if (!selectedEnglish || !selectedChinese) return;
    if (selectedEnglish === selectedChinese) {
      setMatched((previous) => [...previous, selectedEnglish]);
      resultRef.current(selectedEnglish, true, Boolean(mistakesRef.current[selectedEnglish]));
      void playSoundEffect("correct", soundEnabled);
      setSelectedEnglish(null);
      setSelectedChinese(null);
      setWrongFlash(false);
    } else {
      setMistakes((previous) => ({
        ...previous,
        [selectedEnglish]: true,
        [selectedChinese]: true
      }));
      void playSoundEffect("wrong", soundEnabled);
      setWrongFlash(true);
      const timer = window.setTimeout(() => {
        setSelectedEnglish(null);
        setSelectedChinese(null);
        setWrongFlash(false);
      }, 620);
      return () => window.clearTimeout(timer);
    }
  }, [selectedChinese, selectedEnglish, soundEnabled]);

  return (
    <div className="game-stage match-stage">
      <div className="game-heading">
        <span className="eyebrow">MATCH</span>
        <h2>把英文和中文配成一对</h2>
        <p>点一个英文词，再点它对应的中文释义。</p>
      </div>
      <div className={`match-grid${wrongFlash ? " wrong" : ""}`}>
        <div className="match-column">
          {english.map((word) => {
            const done = matched.includes(word.id);
            const selected = selectedEnglish === word.id;
            return (
              <button
                type="button"
                key={word.id}
                className={`match-card${selected ? " selected" : ""}${done ? " done" : ""}`}
                onClick={() => !done && setSelectedEnglish(word.id)}
                disabled={done}
                data-sound="none"
              >
                <strong>{word.word}</strong>
                {done ? <Check size={16} /> : null}
              </button>
            );
          })}
        </div>
        <div className="match-column">
          {chinese.map((word) => {
            const done = matched.includes(word.id);
            const selected = selectedChinese === word.id;
            return (
              <button
                type="button"
                key={word.id}
                className={`match-card chinese${selected ? " selected" : ""}${done ? " done" : ""}`}
                onClick={() => !done && setSelectedChinese(word.id)}
                disabled={done}
                data-sound="none"
              >
                <strong>{word.meaningShort}</strong>
                {done ? <Check size={16} /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className="game-footer">
        <span>{matched.length}/5 组已配对</span>
        <button
          type="button"
          className="button button-primary"
          onClick={onComplete}
          disabled={matched.length !== targets.length}
        >
          继续下一组
        </button>
      </div>
    </div>
  );
}

interface QuestionRoundProps {
  round: SessionRound;
  word: WordEntry;
  words: WordEntry[];
  speechEnabled: boolean;
  soundEnabled: boolean;
  isRetry: boolean;
  wordToMeaning: boolean;
  onAnswer: (correct: boolean, usedHint: boolean, effectiveMode?: GameMode) => void;
  onComplete: () => void;
}

const modeLabels: Record<GameMode, string> = {
  match: "中英闪配",
  choice: "词义四选一",
  listening: "听音辨词",
  cloze: "例句补词",
  collocation: "搭配速配"
};

export function QuestionRound({
  round,
  word,
  words,
  speechEnabled,
  soundEnabled,
  isRetry,
  wordToMeaning,
  onAnswer,
  onComplete
}: QuestionRoundProps) {
  const options = useMemo(
    () => buildChoiceOptions(word, words, `${round.id}:${word.id}`),
    [round.id, word, words]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const correct = selectedId === word.id;
  const cloze = round.mode === "cloze" ? buildClozePrompt(word) : null;
  const correctCollocation = collocationPhrase(word);
  const audioAvailable = speechEnabled;

  useEffect(() => {
    const shouldAutoPlay =
      speechEnabled &&
      (round.mode === "listening" ||
        (round.mode === "choice" && wordToMeaning));
    if (shouldAutoPlay) {
      void playWordAudio(word.id, word.word, true);
    }
  }, [round.mode, speechEnabled, word.id, word.word, wordToMeaning]);

  const choose = (id: string) => {
    if (answered) return;
    setSelectedId(id);
    setAnswered(true);
    void playSoundEffect(id === word.id ? "correct" : "wrong", soundEnabled);
    onAnswer(
      id === word.id,
      isRetry,
      round.mode === "listening" && !audioAvailable ? "choice" : undefined
    );
  };

  const optionLabel = (option: WordEntry) => {
    if (round.mode === "collocation") {
      return collocationPhrase(option) || option.collocations[0] || option.meaningShort;
    }
    if (round.mode === "choice" && !wordToMeaning) return option.word;
    if (round.mode === "choice") return option.meaningShort;
    return option.word;
  };

  const prompt = (() => {
    if (round.mode === "listening") {
      if (!audioAvailable) {
        return (
          <div className="meaning-prompt">
            <span>语音不可用，改为根据释义选词</span>
            <strong>{word.meaningShort}</strong>
            <small>{word.pos}</small>
          </div>
        );
      }
      return (
        <div className="audio-prompt">
          <span>听发音，选出你听到的单词。</span>
          <button
            type="button"
            className="audio-button"
            onClick={() => {
              void playWordAudio(word.id, word.word, true);
            }}
            disabled={!audioAvailable}
            aria-label="播放单词发音"
          >
            <Volume2 size={30} />
          </button>
          {!audioAvailable ? <small>语音已关闭，可在设置中开启。</small> : null}
        </div>
      );
    }
    if (round.mode === "cloze") {
      return (
        <div className="cloze-prompt">
          <span>选择最合适的词补全句子</span>
          <p>{cloze || word.exampleEn.replace(new RegExp(word.word, "i"), "____")}</p>
        </div>
      );
    }
    if (round.mode === "collocation") {
      return (
        <div className="word-prompt">
          <span>选择正确、常见的搭配</span>
          <strong>{word.word}</strong>
          <small>{word.meaningShort}</small>
        </div>
      );
    }
    return wordToMeaning ? (
      <div className="word-prompt">
        <span>选出正确的中文含义</span>
        <strong>{word.word}</strong>
        <button
          type="button"
          className="word-audio-replay"
          onClick={() => {
            void playWordAudio(word.id, word.word, true);
          }}
          disabled={!speechEnabled}
          aria-label="重播单词发音"
          title="重播单词发音"
        >
          <Volume2 size={18} />
        </button>
        <small>{word.pos}</small>
      </div>
    ) : (
      <div className="meaning-prompt">
        <span>选出对应的英文单词</span>
        <strong>{word.meaningShort}</strong>
        <small>{word.pos}</small>
      </div>
    );
  })();

  return (
    <div className="game-stage">
      <div className="game-heading compact">
        <div className="inline-heading">
          {round.mode === "listening" ? <Headphones size={18} /> : null}
          {round.mode === "collocation" ? <Link2 size={18} /> : null}
          <span className="eyebrow">{isRetry ? "RETRY" : modeLabels[round.mode]}</span>
        </div>
        {isRetry ? <p>再看一次，这次独立选出来。</p> : null}
      </div>

      {prompt}

      <div className="option-grid">
        {options.map((option) => {
          const isAnswer = option.id === word.id;
          const isSelected = selectedId === option.id;
          const stateClass = answered
            ? isAnswer
              ? " correct"
              : isSelected
                ? " incorrect"
                : " dimmed"
            : "";
          return (
            <button
              type="button"
              className={`option-card${stateClass}`}
              key={option.id}
              onClick={() => choose(option.id)}
              disabled={answered}
              data-sound="none"
            >
              <span>{optionLabel(option)}</span>
              {answered && isAnswer ? <Check size={18} /> : null}
              {answered && isSelected && !isAnswer ? <X size={18} /> : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div
          className={`answer-panel ${correct ? "correct" : "incorrect"}`}
          role="status"
        >
          <div>
            <strong>{correct ? "答对了" : "记住这一次"}</strong>
            <p>
              {word.word} · {word.meaningShort}
            </p>
            <small>{word.collocations[0] || word.exampleEn}</small>
          </div>
          <button type="button" className="button button-primary" onClick={onComplete}>
            {round.id.startsWith("retry-") ? "继续" : "下一题"}
          </button>
        </div>
      ) : (
        <div className="hint-line">
          <Lightbulb size={16} />
          先凭第一反应作答，系统会记录首次正确率。
        </div>
      )}

      {round.mode === "collocation" && correctCollocation ? (
        <span className="sr-only">正确搭配：{correctCollocation}</span>
      ) : null}
    </div>
  );
}
