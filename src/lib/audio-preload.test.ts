import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useClickSounds } from "./sounds";

describe("audio preloading", () => {
  it("preloads all three sound effects when click sounds are enabled", () => {
    const load = vi
      .spyOn(HTMLMediaElement.prototype, "load")
      .mockImplementation(() => undefined);

    renderHook(() => useClickSounds(true));

    expect(load).toHaveBeenCalledTimes(3);
    const loadedPlayers = load.mock.instances as unknown as HTMLAudioElement[];
    expect(loadedPlayers.map((audio) => audio.src)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("/sounds/click.mp3"),
        expect.stringContaining("/sounds/correct.mp3"),
        expect.stringContaining("/sounds/wrong.mp3")
      ])
    );
  });

  it("reuses a preloaded player for immediate word playback", async () => {
    const load = vi
      .spyOn(HTMLMediaElement.prototype, "load")
      .mockImplementation(() => undefined);
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const sounds = (await import("./sounds")) as Record<string, unknown>;
    const preloadWordAudio = sounds.preloadWordAudio;

    expect(preloadWordAudio).toBeTypeOf("function");
    (preloadWordAudio as (wordIds: string[]) => void)(["people"]);
    await (
      sounds.playWordAudio as (
        wordId: string,
        spokenWord: string,
        enabled: boolean
      ) => Promise<string>
    )("people", "people", true);

    const loadedPlayers = load.mock.instances as unknown as HTMLAudioElement[];
    const preloadedPlayer = loadedPlayers.find((audio) =>
      audio.src.endsWith("/audio/words/people.mp3")
    );
    expect(preloadedPlayer).toBeDefined();
    expect(play.mock.instances[0]).toBe(preloadedPlayer);
  });
});
