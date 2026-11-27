import type { WordEntry, WordTier } from "../types";

const REQUIRED_HEADERS = [
  "编号",
  "层级",
  "单词",
  "词性",
  "中文释义",
  "常见搭配/用法",
  "简短例句",
  "真题覆盖卷数",
  "出现次数",
  "依据来源"
];

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === '"' && quoted && next === '"') {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      if (value || row.length) {
        row.push(value);
        rows.push(row);
      }
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (value || row.length) {
    row.push(value);
    rows.push(row);
  }

  return rows;
}

export function normalizeWordId(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, "-");
}

export function primaryPos(pos: string): string {
  const normalized = pos.replace(/\s+/g, "");
  const first = normalized.split("/")[0];
  const match = first.match(/^(n|v|adj|adv|prep|conj|pron|num|int|aux|art|det)\.?/i);
  if (!match) return normalized || "other";
  const map: Record<string, string> = {
    n: "n.",
    v: "v.",
    adj: "adj.",
    adv: "adv.",
    prep: "prep.",
    conj: "conj.",
    pron: "pron.",
    num: "num.",
    int: "int.",
    aux: "aux.",
    art: "art.",
    det: "det."
  };
  return map[match[1].toLowerCase()] || "other";
}

export function shortMeaning(meaning: string): string {
  const first = meaning.split(/[；;]/)[0].trim();
  const withoutAside = first.replace(/（[^）]{16,}）/g, "").trim();
  return (withoutAside || first).slice(0, 26);
}

export function hasExactExample(word: string, example: string): boolean {
  if (!word.trim() || !example.trim()) return false;
  return new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
    example
  );
}

export function parseVocabularyCsv(input: string): WordEntry[] {
  const rows = parseCsvRows(input.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("Vocabulary CSV is empty");

  const headers = rows[0].map((header) => header.trim());
  const missing = REQUIRED_HEADERS.filter((header) => !headers.includes(header));
  if (missing.length) {
    throw new Error(`Missing required headers: ${missing.join(", ")}`);
  }

  const index = Object.fromEntries(headers.map((header, position) => [header, position]));
  const seen = new Set<string>();
  const words: WordEntry[] = [];

  for (const row of rows.slice(1)) {
    if (!row.some((cell) => cell.trim())) continue;
    const rawWord = (row[index.单词] || "").trim();
    const id = normalizeWordId(rawWord);
    if (!id) throw new Error("Vocabulary contains an empty word");
    if (seen.has(id)) throw new Error(`Duplicate word id: ${id}`);
    seen.add(id);

    const meaningZh = (row[index.中文释义] || "").trim();
    const exampleEn = (row[index.简短例句] || "").trim();
    const collations = (row[index["常见搭配/用法"]] || "")
      .split(/[；;]/)
      .map((item) => item.trim())
      .filter(Boolean);

    words.push({
      id,
      word: rawWord,
      pos: (row[index.词性] || "").trim(),
      posGroup: primaryPos(row[index.词性] || ""),
      meaningZh,
      meaningShort: shortMeaning(meaningZh),
      collocations: collations,
      exampleEn,
      tier: (row[index.层级] || "常考") as WordTier,
      frequencyPapers: Number(row[index.真题覆盖卷数] || 0),
      frequencyOccurrences: Number(row[index.出现次数] || 0),
      source: (row[index.依据来源] || "").trim(),
      clozeEligible: hasExactExample(rawWord, exampleEn),
      contentVersion: "1"
    });
  }

  return words;
}
