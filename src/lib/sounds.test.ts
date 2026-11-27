import { afterEach, describe, expect, it, vi } from "vitest";
import {
  playSoundEffect,
  playWordAudio,
  shouldPlayClickSound,
  soundUrl,
  wordAudioUrl
} from "./sounds";

describe("sound effects", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps sound names to bundled public assets", () => {
    expect(soundUrl("click")).toBe("/sounds/click.mp3");
    expect(soundUrl("correct")).toBe("/sounds/correct.mp3");
    expect(soundUrl("wrong")).toBe("/sounds/wrong.mp3");
    expect(wordAudioUrl("people")).toBe("/audio/words/people.mp3");
  });

  it("does not play when sounds are disabled", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play");

    await expect(playSoundEffect("click", false)).resolves.toBe(false);
    expect(play).not.toHaveBeenCalled();
  });

  it("plays the requested bundled sound", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);

    await expect(playSoundEffect("correct", true)).resolves.toBe(true);
    expect(play).toHaveBeenCalledOnce();
  });

  it("prefers the bundled Microsoft word audio", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);

    await expect(playWordAudio("people", "people", true)).resolves.toBe("file");
    expect(play).toHaveBeenCalledOnce();
  });

  it("skips click sounds for answer controls that emit result sounds", () => {
    document.body.innerHTML = `
      <button id="normal">普通按钮</button>
      <button id="answer" data-sound="none">答案</button>
      <div id="plain"></div>
    `;

    expect(shouldPlayClickSound(document.querySelector("#normal"))).toBe(true);
    expect(shouldPlayClickSound(document.querySelector("#answer"))).toBe(false);
    expect(shouldPlayClickSound(document.querySelector("#plain"))).toBe(false);
  });
});
