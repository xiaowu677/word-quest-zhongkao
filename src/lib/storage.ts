import { del, get, set } from "idb-keyval";
import type { AppState } from "../types";
import { createDefaultState } from "../domain/learning";

const STORAGE_KEY = "word-quest-state-v1";

export async function loadAppState(contentVersion: string): Promise<AppState> {
  const fallback = createDefaultState(contentVersion);
  try {
    const stored = await Promise.race([
      get<AppState>(STORAGE_KEY),
      new Promise<undefined>((resolve) => {
        window.setTimeout(() => resolve(undefined), 900);
      })
    ]);
    if (!stored) return fallback;
    if (stored.schemaVersion !== 1) return fallback;
    return {
      ...fallback,
      ...stored,
      contentVersion,
      settings: {
        ...fallback.settings,
        ...stored.settings
      },
      activeSession:
        stored.activeSession &&
        stored.activeSession.uniqueWordIds.length > 0 &&
        stored.activeSession.currentRoundIndex >= 0 &&
        stored.activeSession.currentRoundIndex < stored.activeSession.rounds.length
          ? stored.activeSession
          : null
    };
  } catch {
    return fallback;
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  await set(STORAGE_KEY, state);
}

export async function clearAppState(): Promise<void> {
  await del(STORAGE_KEY);
}
