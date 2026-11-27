import argparse
import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts
import imageio_ffmpeg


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


def trim_to_spoken_word(
    source_path: Path,
    output_path: Path,
    start_seconds: float,
    end_seconds: float,
) -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run(
        [
            ffmpeg,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(source_path),
            "-af",
            (
                f"atrim=start={start_seconds:.3f}:end={end_seconds:.3f},"
                "asetpts=PTS-STARTPTS"
            ),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-b:a",
            "48k",
            "-f",
            "mp3",
            str(output_path),
        ],
        check=True,
    )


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

    source_path = output_path.with_suffix(".mp3.source")
    temp_path = output_path.with_suffix(".mp3.part")
    last_error: Exception | None = None
    for attempt in range(1, 4):
        try:
            communicator = edge_tts.Communicate(
                word,
                voice=voice,
                rate=rate,
                boundary="WordBoundary",
            )
            audio_parts: list[bytes] = []
            boundaries: list[tuple[float, float]] = []
            async for chunk in communicator.stream():
                if chunk["type"] == "audio":
                    audio_parts.append(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    boundaries.append(
                        (
                            chunk["offset"] / 10_000_000,
                            chunk["duration"] / 10_000_000,
                        )
                    )

            source_path.write_bytes(b"".join(audio_parts))
            if boundaries:
                start = max(0.0, boundaries[0][0] - 0.06)
                last_offset, last_duration = boundaries[-1]
                end = last_offset + last_duration + 0.12
                trim_to_spoken_word(source_path, temp_path, start, end)
            else:
                source_path.replace(temp_path)

            if not is_valid_mp3(temp_path):
                raise RuntimeError("generated file is not a valid MP3")
            temp_path.replace(output_path)
            source_path.unlink(missing_ok=True)
            return word_id, "generated"
        except Exception as error:
            last_error = error
            source_path.unlink(missing_ok=True)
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
    parser.add_argument("--rate", default="+0%")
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
