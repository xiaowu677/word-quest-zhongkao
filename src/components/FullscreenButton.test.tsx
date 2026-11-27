import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FullscreenButton } from "./FullscreenButton";

describe("FullscreenButton", () => {
  afterEach(() => {
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null
    });
    vi.restoreAllMocks();
  });

  it("enters fullscreen and reflects the browser state", async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    const exitFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitFullscreen
    });

    render(<FullscreenButton />);
    fireEvent.click(screen.getByRole("button", { name: "进入全屏" }));

    await waitFor(() => expect(requestFullscreen).toHaveBeenCalledOnce());

    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: document.documentElement
    });
    fireEvent(document, new Event("fullscreenchange"));

    const exitButton = await screen.findByRole("button", { name: "退出全屏" });
    fireEvent.click(exitButton);
    expect(exitFullscreen).toHaveBeenCalledOnce();
  });
});
