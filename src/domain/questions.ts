import type { WordEntry } from "../types";

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function random(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state += 0x6d2b79f5;
    let result = state;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithSeed<T>(items: T[], seed: string): T[] {
  const next = random(hashString(seed));
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(next() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

export function buildChoiceOptions(
  answer: WordEntry,
  words: WordEntry[],
  seed: string
): WordEntry[] {
  const seenMeanings = new Set([answer.meaningShort]);
  const firstPass = words.filter(
    (word) =>
      word.id !== answer.id &&
      word.posGroup === answer.posGroup &&
      !seenMeanings.has(word.meaningShort)
  );

  const distractors: WordEntry[] = [];
  for (const word of shuffleWithSeed(firstPass, `${seed}:${answer.id}:same-pos`)) {
    if (seenMeanings.has(word.meaningShort)) continue;
    seenMeanings.add(word.meaningShort);
    distractors.push(word);
    if (distractors.length === 3) break;
  }

  if (distractors.length < 3) {
    for (const word of shuffleWithSeed(words, `${seed}:${answer.id}:fallback`)) {
      if (word.id === answer.id || seenMeanings.has(word.meaningShort)) continue;
      seenMeanings.add(word.meaningShort);
      distractors.push(word);
      if (distractors.length === 3) break;
    }
  }

  return shuffleWithSeed([answer, ...distractors], `${seed}:${answer.id}:options`);
}

export function buildClozePrompt(word: WordEntry): string | null {
  if (!word.clozeEligible || !word.exampleEn) return null;
  const escaped = word.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}\\b`, "i");
  if (!pattern.test(word.exampleEn)) return null;
  return word.exampleEn.replace(pattern, "____");
}

export function collocationPhrase(word: WordEntry): string | null {
  const exact = word.collocations.find((phrase) =>
    new RegExp(`\\b${word.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(phrase)
  );
  return exact || word.collocations[0] || null;
}
