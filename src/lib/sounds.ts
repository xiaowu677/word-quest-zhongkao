import { useEffect } from "react";
import { isSpeechSupported, speakWord } from "./speech";

export type SoundEffect = "click" | "correct" | "wrong";

export function publicAsset(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}${path.replace(/^\//, "")}`;
}

export function soundUrl(effect: SoundEffect): string {
  return publicAsset(`sounds/${effect}.wav`);
}

export function wordAudioUrl(wordId: string): string {
  return publicAsset(`audio/words/${wordId}.mp3`);
}

export async function playSoundEffect(
  effect: SoundEffect,
  enabled: boolean
): Promise<boolean> {
  if (!enabled || typeof Audio === "undefined") return false;
  try {
    const audio = new Audio(soundUrl(effect));
    audio.preload = "auto";
    audio.volume = 0.55;
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

export async function playWordAudio(
  wordId: string,
  spokenWord: string,
  enabled: boolean
): Promise<"file" | "speech" | "none"> {
  if (!enabled) return "none";

  if (typeof Audio !== "undefined") {
    try {
      const audio = new Audio(wordAudioUrl(wordId));
      audio.preload = "auto";
      await audio.play();
      return "file";
    } catch {
      // Fall through to browser speech only when the bundled file cannot play.
    }
  }

  if (isSpeechSupported() && speakWord(spokenWord)) return "speech";
  return "none";
}

export function shouldPlayClickSound(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest("button, a");
  if (!control) return false;
  if (control.hasAttribute("disabled")) return false;
  if (control.getAttribute("data-sound") === "none") return false;
  return true;
}

export function useClickSounds(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let lastPlayed = 0;

    const handleClick = (event: MouseEvent) => {
      if (!shouldPlayClickSound(event.target)) return;
      const now = performance.now();
      if (now - lastPlayed < 40) return;
      lastPlayed = now;
      void playSoundEffect("click", true);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [enabled]);
}
