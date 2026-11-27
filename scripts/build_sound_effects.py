import subprocess
from pathlib import Path

import imageio_ffmpeg


ROOT = Path(__file__).resolve().parent.parent
SOUND_DIR = ROOT / "public" / "sounds"
TRIM_FILTER = (
    "silenceremove=start_periods=1:start_duration=0.01:"
    "start_threshold=-45dB:detection=peak,"
    "areverse,"
    "silenceremove=start_periods=1:start_duration=0.03:"
    "start_threshold=-45dB:detection=peak,"
    "areverse"
)


def main() -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    sources = sorted(SOUND_DIR.glob("*.wav"))
    if not sources:
        raise SystemExit("No source WAV files found in public/sounds.")

    for source in sources:
        target = source.with_suffix(".mp3")
        subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-i",
                str(source),
                "-af",
                TRIM_FILTER,
                "-ac",
                "1",
                "-ar",
                "24000",
                "-b:a",
                "48k",
                "-f",
                "mp3",
                str(target),
            ],
            check=True,
        )
        print(f"{source.name} -> {target.name} ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
