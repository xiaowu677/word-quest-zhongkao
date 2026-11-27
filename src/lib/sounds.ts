import { useEffect } from "react";
import { isSpeechSupported, speakWord } from "./speech";

export type SoundEffect = "click" | "correct" | "wrong";
const SOUND_EFFECTS: SoundEffect[] = ["click", "correct", "wrong"];
const effectPlayers = new Map<SoundEffect, HTMLAudioElement>();
const wordPlayers = new Map<string, HTMLAudioElement>();

export function publicAsset(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}${path.replace(/^\//, "")}`;
}

export function soundUrl(effect: SoundEffect): string {
  return publicAsset(`sounds/${effect}.mp3`);
}

export function wordAudioUrl(wordId: string): string {
  return publicAsset(`audio/words/${wordId}.mp3`);
}

function createPlayer(url: string, preload: boolean): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  const audio = new Audio(url);
  audio.preload = "auto";
  if (preload) audio.load();
  return audio;
}

export function preloadSoundEffects(): void {
  for (const effect of SOUND_EFFECTS) {
    if (effectPlayers.has(effect)) continue;
    const player = createPlayer(soundUrl(effect), true);
    if (player) effectPlayers.set(effect, player);
  }
}

export function preloadWordAudio(wordIds: string[]): void {
  const wanted = new Set(wordIds);
  for (const [wordId, player] of wordPlayers) {
    if (wanted.has(wordId)) continue;
    player.pause();
    wordPlayers.delete(wordId);
  }
  for (const wordId of wanted) {
    if (wordPlayers.has(wordId)) continue;
    const player = createPlayer(wordAudioUrl(wordId), true);
    if (player) wordPlayers.set(wordId, player);
  }
}

export async function playSoundEffect(
  effect: SoundEffect,
  enabled: boolean
): Promise<boolean> {
  if (!enabled || typeof Audio === "undefined") return false;
  try {
    const audio =
      effectPlayers.get(effect) || createPlayer(soundUrl(effect), true);
    if (!audio) return false;
    effectPlayers.set(effect, audio);
    audio.volume = 0.55;
    audio.currentTime = 0;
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
      const audio =
        wordPlayers.get(wordId) || createPlayer(wordAudioUrl(wordId), true);
      if (!audio) return "none";
      wordPlayers.set(wordId, audio);
      for (const [activeWordId, player] of wordPlayers) {
        if (activeWordId !== wordId) player.pause();
      }
      audio.currentTime = 0;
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
    preloadSoundEffects();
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
