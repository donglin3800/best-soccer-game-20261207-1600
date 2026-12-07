// Boot and game loop: wire input, sound and the match together,
// run at the display's pace, and freeze staged scenes for screenshots.

import { VIEW } from './config.js';
import { makeSoundBoard } from './audio.js';
import { makeInput } from './input.js';
import { makeMatch } from './match.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const sound = makeSoundBoard();
const input = makeInput(canvas);
input.attach();
const match = makeMatch(sound);

let muted = false;
input.toggleMute = () => {
  muted = !muted;
  sound.muted = muted;
  sound.setCrowd(muted ? 0 : 0.03, 0.1);
};

if (shot) {
  // A staged screenshot: set the scene once and draw it still, so the
  // image is identical on every machine that opens the same URL.
  match.setupShot(shot);
  renderGame(ctx, match, 1.2);
  status.textContent = `Harbour Lights Cup, ${shot} scene: Ember Foxes ${match.scoreFoxes}, Tide Herons ${match.scoreHerons}.`;
} else {
  let last = performance.now();
  let time = 0;
  sound.setCrowd(0.03, 0.5);

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const polled = input.poll();

    if (match.state === 'title' && polled.start) {
      sound.ensure();
      match.startMatch();
    } else if (match.state === 'fulltime' && polled.restart) {
      match.startMatch();
    }

    match.update(dt, polled);
    renderGame(ctx, match, time);
    status.textContent =
      match.state === 'title'
        ? 'Harbour Lights Cup: Ember Foxes versus Tide Herons. Press Enter to kick off.'
        : `Harbour Lights Cup: Ember Foxes ${match.scoreFoxes}, Tide Herons ${match.scoreHerons}, ${match.clockText()} left.`;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
