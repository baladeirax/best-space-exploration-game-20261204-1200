// Starfall Survey — keyboard and mouse, read once per fixed step.
// Keys are edges where a press means one action (scan, land, jump, trade);
// held keys steer. Mouse clicks pick a site to fly to, or scan it when near.

export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouseX = clickX;
    mouseY = clickY;
    clicked = true;
  });

  return {
    /** True while the key is held down. */
    held(name) {
      return keys.has(name);
    },
    /** True only on the step right after the key went down. */
    hit(name) {
      return pressed.has(name);
    },
    /** Thrust direction from WASD / arrows: -1, 0 or 1 on each axis. */
    steer() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    mouse() {
      return { x: mouseX, y: mouseY };
    },
    /** The click since the last step, or null; reading it consumes it. */
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    /** Forget one-shot presses at the end of each fixed step. */
    endStep() {
      pressed.clear();
    },
    /** For scripted play: pretend a key was pressed this step. */
    fakePress(name) {
      pressed.add(name);
      keys.add(name);
    },
    /** For scripted play: pretend a key was released. */
    fakeRelease(name) {
      keys.delete(name);
    },
    /** For scripted play: pretend the mouse clicked at view coordinates. */
    fakeClick(x, y) {
      clickX = x;
      clickY = y;
      mouseX = x;
      mouseY = y;
      clicked = true;
    },
  };
}
