import argparse
import asyncio
import json
from pathlib import Path

import edge_tts


ROOT = Path(__file__).resolve().parent.parent
WORDS_PATH = ROOT / "src" / "data" / "words.generated.json"
OUTPUT_DIR = ROOT / "public" / "audio" / "words"


def is_valid_mp3(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 512:
        return False
    header = path.read_bytes()[:3]
    is_id3 = header == b"ID3"
    is_frame = len(header) >= 2 and header[0] == 0xFF and header[1] & 0xE0 == 0xE0
    return is_id3 or is_frame


async def generate_one(
    word_id: str,
    word: str,
    voice: str,
    rate: str,
    force: bool,
) -> tuple[str, str]:
    output_path = OUTPUT_DIR / f"{word_id}.mp3"
    if not force and is_valid_mp3(output_path):
        return word_id, "skipped"

    temp_path = output_path.with_suffix(".mp3.part")
    last_error: Exception | None = None
    for attempt in range(1, 4):
        try:
            communicator = edge_tts.Communicate(word, voice=voice, rate=rate)
            await communicator.save(str(temp_path))
            if not is_valid_mp3(temp_path):
                raise RuntimeError("generated file is not a valid MP3")
            temp_path.replace(output_path)
            return word_id, "generated"
        except Exception as error:
            last_error = error
            temp_path.unlink(missing_ok=True)
            if attempt < 3:
                await asyncio.sleep(attempt * 1.5)

    raise RuntimeError(f"{word_id}: {last_error}")


async def generate_all(
    words: list[dict[str, str]],
    voice: str,
    rate: str,
    workers: int,
    force: bool,
) -> list[str]:
    semaphore = asyncio.Semaphore(workers)

    async def guarded_generate(entry: dict[str, str]) -> tuple[str, str]:
        async with semaphore:
            return await generate_one(entry["id"], entry["word"], voice, rate, force)

    tasks = [asyncio.create_task(guarded_generate(entry)) for entry in words]
    failures: list[str] = []
    completed = 0
    for future in asyncio.as_completed(tasks):
        try:
            await future
        except Exception as error:
            failures.append(str(error))
        completed += 1
        if completed % 50 == 0 or completed == len(tasks):
            print(f"{completed} / {len(tasks)}", flush=True)
    return failures


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Microsoft neural word audio.")
    parser.add_argument("--voice", default="en-US-AriaNeural")
    parser.add_argument("--rate", default="-5%")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    content = json.loads(WORDS_PATH.read_text(encoding="utf-8"))
    words = content["words"]
    if args.limit is not None:
        words = words[: args.limit]

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    failures = asyncio.run(
        generate_all(words, args.voice, args.rate, args.workers, args.force)
    )
    if failures:
        raise SystemExit("\n".join(["Audio generation failed:", *failures]))

    print(f"Generated {len(words)} Microsoft neural voice clips at rate {args.rate}.")


if __name__ == "__main__":
    main()
