import { describe, expect, it, vi } from "vitest";

describe("offline word audio pack", () => {
  it("downloads missing clips in the background and reports progress", async () => {
    const cached = new Map<string, Response>();
    const existingUrl = new URL("/audio/words/people.mp3", location.href).href;
    cached.set(existingUrl, new Response("cached"));
    const cache = {
      keys: vi.fn(async () => [...cached.keys()].map((url) => new Request(url))),
      put: vi.fn(async (request: RequestInfo | URL, response: Response) => {
        const url =
          request instanceof Request ? request.url : new URL(String(request), location.href).href;
        cached.set(url, response);
      })
    };
    const cacheStorage = {
      open: vi.fn(async () => cache)
    };
    const fetcher = vi.fn(async (_url: string) => new Response("audio"));
    const progress: Array<{
      status: string;
      completed: number;
      total: number;
    }> = [];
    const audioPack = (await import("./audio-pack")) as Record<string, unknown>;
    const download = audioPack.downloadWordAudioPack;

    expect(download).toBeTypeOf("function");
    const result = await (
      download as (
        wordIds: string[],
        onProgress: (value: {
          status: string;
          completed: number;
          total: number;
        }) => void,
        options: {
          cacheStorage: unknown;
          fetcher: typeof fetch;
          concurrency: number;
        }
      ) => Promise<{ status: string; completed: number; total: number }>
    )(["people", "make"], (value) => progress.push(value), {
      cacheStorage,
      fetcher: fetcher as typeof fetch,
      concurrency: 2
    });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toContain("/audio/words/make.mp3");
    expect(
      progress
        .filter((value) => value.status === "downloading")
        .map((value) => value.completed)
    ).toEqual([1, 2]);
    expect(result).toEqual({ status: "ready", completed: 2, total: 2 });
  });
});
