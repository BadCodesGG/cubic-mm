import { afterEach, describe, expect, it, vi } from "vitest";
import { sceneHasKeys } from "./scene-focus";

const canvasWithBottom = (bottom: number) => ({ getBoundingClientRect: () => ({ bottom }) }) as unknown as HTMLCanvasElement;

describe("sceneHasKeys", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is true while the scene fills the top of the viewport, false once the reader has scrolled to the copy", () => {
    vi.stubGlobal("document", { pointerLockElement: null });
    vi.stubGlobal("window", { innerHeight: 900 });
    expect(sceneHasKeys(canvasWithBottom(900))).toBe(true);
    expect(sceneHasKeys(canvasWithBottom(451))).toBe(true);
    expect(sceneHasKeys(canvasWithBottom(450))).toBe(false);
    expect(sceneHasKeys(canvasWithBottom(-600))).toBe(false);
  });

  it("is true whenever the mouse is captured on the canvas, wherever the page is scrolled", () => {
    const canvas = canvasWithBottom(-600);
    vi.stubGlobal("document", { pointerLockElement: canvas });
    vi.stubGlobal("window", { innerHeight: 900 });
    expect(sceneHasKeys(canvas)).toBe(true);
  });
});
