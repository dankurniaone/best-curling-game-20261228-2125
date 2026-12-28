// Keyboard and mouse controls. Mouse sets the skip's broom, keys set
// weight and curl, space or click throws, holding either sweeps.

import { SHEET, VIEW } from "./config.js";

export function attachInput(canvas, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  };

  canvas.addEventListener("pointermove", (event) => {
    const p = toGame(event);
    handlers.aim(clampAimY(p.y));
  });
  canvas.addEventListener("pointerdown", (event) => {
    const p = toGame(event);
    handlers.press(p);
  });
  window.addEventListener("pointerup", () => handlers.release());

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    if (event.repeat && key === " ") return;
    handlers.key(key, true);
  });
  window.addEventListener("keyup", (event) => {
    handlers.key(event.key.toLowerCase(), false);
  });
}

export function clampAimY(y) {
  return Math.max(SHEET.top + 26, Math.min(SHEET.top + SHEET.height - 26, y));
}
