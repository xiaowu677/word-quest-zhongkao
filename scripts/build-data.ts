import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseVocabularyCsv } from "../src/domain/vocabulary";

const root = resolve(import.meta.dirname, "..");
const csvPath = resolve(root, "data/vocabulary.csv");
const outputPath = resolve(root, "src/data/words.generated.json");
const csv = readFileSync(csvPath, "utf8");
const words = parseVocabularyCsv(csv);

if (words.length !== 1000) {
  throw new Error(`Expected 1000 words, received ${words.length}`);
}

const version = createHash("sha256")
  .update(JSON.stringify(words))
  .digest("hex")
  .slice(0, 10);

const content = {
  version,
  generatedAt: new Date().toISOString(),
  words: words.map((word) => ({ ...word, contentVersion: version }))
};

mkdirSync(resolve(root, "src/data"), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(content, null, 2)}\n`, "utf8");
console.log(
  `Built ${content.words.length} words, ${content.words.filter((word) => word.clozeEligible).length} cloze-ready, version ${version}`
);
