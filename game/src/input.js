// Keyboard and mouse: WASD or arrows to move, Shift to sprint,
// Space or J to pass, K or X to shoot, mouse click to pass toward
// the cursor, Enter to start, R to restart after full time.

export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    x: 0,
    y: 0,
    sprint: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    passPressed: false,
    shootPressed: false,
    startPressed: false,
    restartPressed: false,
    clickPass: null,
    attach() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('mouseup', onMouseUp);
      canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    },
    poll() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      input.x = x;
      input.y = y;
      input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const pass = input.passPressed;
      const shoot = input.shootPressed;
      const start = input.startPressed;
      const restart = input.restartPressed;
      const click = input.clickPass;
      input.passPressed = false;
      input.shootPressed = false;
      input.startPressed = false;
      input.restartPressed = false;
      input.clickPass = null;
      return { x, y, sprint: input.sprint, pass, shoot, start, restart, click };
    },
  };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'KeyJ') input.passPressed = true;
    if (event.code === 'KeyK' || event.code === 'KeyX') input.shootPressed = true;
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyM') input.toggleMute?.();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onMouseMove(event) {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  }

  function onMouseDown(event) {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    input.clickPass = point;
  }

  function onMouseUp() {
    input.mouseDown = false;
  }

  return input;
}
