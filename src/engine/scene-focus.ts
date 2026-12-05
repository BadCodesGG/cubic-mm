/**
 * Whether the scene owns the keyboard. The home page scrolls to its copy below the scene, so a key
 * pressed while reading (Space to page down, Tab) must stay the page's: the scene takes keys only
 * while the mouse is captured on its canvas or the canvas still fills the top half of the viewport.
 */
export function sceneHasKeys(canvas: HTMLCanvasElement): boolean {
  if (document.pointerLockElement === canvas) return true;
  return canvas.getBoundingClientRect().bottom > window.innerHeight / 2;
}
