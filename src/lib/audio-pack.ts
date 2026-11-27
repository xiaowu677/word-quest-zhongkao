import { useEffect, useState } from "react";
import { wordAudioUrl } from "./sounds";

const WORD_AUDIO_CACHE = "word-audio-v2";
const DEFAULT_CONCURRENCY = 4;

export type WordAudioPackStatus =
  | "idle"
  | "downloading"
  | "ready"
  | "unsupported"
  | "error";

export interface WordAudioPackProgress {
  status: WordAudioPackStatus;
  completed: number;
  total: number;
}

interface DownloadOptions {
  cacheStorage?: Pick<CacheStorage, "open">;
  fetcher?: typeof fetch;
  concurrency?: number;
}

function absoluteAudioUrl(wordId: string): string {
  return new URL(wordAudioUrl(wordId), window.location.href).href;
}

async function fetchWithRetry(
  fetcher: typeof fetch,
  url: string
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetcher(url);
      if (!response.ok) throw new Error(`Audio download failed: ${response.status}`);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export async function downloadWordAudioPack(
  wordIds: readonly string[],
  onProgress: (progress: WordAudioPackProgress) => void,
  options: DownloadOptions = {}
): Promise<WordAudioPackProgress> {
  const cacheStorage = options.cacheStorage ?? globalThis.caches;
  if (!cacheStorage) {
    const unsupported = {
      status: "unsupported" as const,
      completed: 0,
      total: wordIds.length
    };
    onProgress(unsupported);
    return unsupported;
  }

  const cache = await cacheStorage.open(WORD_AUDIO_CACHE);
  const urls = wordIds.map(absoluteAudioUrl);
  const cachedUrls = new Set((await cache.keys()).map((request) => request.url));
  const missingUrls = urls.filter((url) => !cachedUrls.has(url));
  const total = urls.length;
  let completed = total - missingUrls.length;
  const report = () =>
    onProgress({
      status: "downloading",
      completed,
      total
    });

  report();
  if (!missingUrls.length) {
    const ready = { status: "ready" as const, completed: total, total };
    onProgress(ready);
    return ready;
  }

  const fetcher = options.fetcher ?? fetch;
  let cursor = 0;
  const workerCount = Math.min(
    options.concurrency ?? DEFAULT_CONCURRENCY,
    missingUrls.length
  );

  const worker = async () => {
    while (cursor < missingUrls.length) {
      const index = cursor;
      cursor += 1;
      const url = missingUrls[index];
      const response = await fetchWithRetry(fetcher, url);
      await cache.put(url, response);
      completed += 1;
      report();
    }
  };

  await Promise.all(Array.from({ length: workerCount }, worker));
  const ready = { status: "ready" as const, completed: total, total };
  onProgress(ready);
  return ready;
}

export function useWordAudioPack(
  wordIds: readonly string[],
  enabled: boolean
): WordAudioPackProgress {
  const [progress, setProgress] = useState<WordAudioPackProgress>({
    status: "idle",
    completed: 0,
    total: wordIds.length
  });

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void downloadWordAudioPack(wordIds, (next) => {
      if (active) setProgress(next);
    }).catch(() => {
      if (active) {
        setProgress({
          status: "error",
          completed: 0,
          total: wordIds.length
        });
      }
    });
    return () => {
      active = false;
    };
  }, [enabled, wordIds]);

  return progress;
}
