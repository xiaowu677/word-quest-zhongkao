import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const content = JSON.parse(
  readFileSync(resolve(root, "src/data/words.generated.json"), "utf8")
) as { words: Array<{ id: string }> };
const audioDir = resolve(root, "public/audio/words");
const expected = new Set(content.words.map((word) => `${word.id}.mp3`));
const actual = new Set(
  readdirSync(audioDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
);
const missing = [...expected].filter((name) => !actual.has(name));
const extras = [...actual].filter((name) => !expected.has(name));
const invalid = [...expected].filter((name) => {
  const path = resolve(audioDir, name);
  if (!existsSync(path)) return true;
  const audio = readFileSync(path);
  if (audio.length < 512) return true;
  const isId3 = audio.subarray(0, 3).toString("ascii") === "ID3";
  const isFrame = audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0;
  return !isId3 && !isFrame;
});

if (missing.length || extras.length || invalid.length) {
  throw new Error(
    `Audio validation failed: missing=${missing.length}, extras=${extras.length}, invalid=${invalid.length}`
  );
}

console.log(`Validated ${actual.size} word audio files.`);
