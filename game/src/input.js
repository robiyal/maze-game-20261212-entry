// input.js — keyboard (WASD / arrows) plus mouse: click a corridor and the
// lantern-bearer pathfinds there; any key press takes back manual control.

export function makeInput(canvas, onClickCell) {
  const keys = new Set();
  const input = {
    keys,
    clickTarget: null,
    anyKey: false,
    axis() {
      let x = 0, y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    keys.add(k);
    input.anyKey = true;
    input.clickTarget = null;
    if (input.onKey) input.onKey(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.anyKey = true;
    if (input.onPointer) input.onPointer(px, py);
    const cell = onClickCell(px, py);
    if (cell) input.clickTarget = cell;
  });
  return input;
}
