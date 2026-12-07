// Everything the eye sees: stands and crowd, the marked pitch,
// both goals, the players in readable kits, the ball, the
// scoreboard and clock, and the title, goal and full-time cards.

import { PITCH, TEAMS, VIEW, formatClock, seededRandom } from './config.js';

const CROWD = (() => {
  const rng = seededRandom(20261207);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({
      x: rng() * VIEW.width,
      y: rng() * 62,
      colour: ['#e8e4d8', '#d94f3d', '#3d7bd9', '#f2c14e', '#7bc96f', '#c9a0dc'][Math.floor(rng() * 6)],
      bounce: rng() * Math.PI * 2,
    });
  }
  return dots;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, excitement, time) {
  ctx.fillStyle = '#233047';
  ctx.fillRect(0, 0, VIEW.width, 70);
  ctx.fillStyle = '#1b2637';
  ctx.fillRect(0, 70, VIEW.width, 8);
  for (const dot of CROWD) {
    const jump = excitement > 0.6 ? Math.abs(Math.sin(time * 9 + dot.bounce)) * 5 : 0;
    ctx.fillStyle = dot.colour;
    ctx.fillRect(dot.x, dot.y - jump, 4, 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = 0; x < VIEW.width; x += 96) ctx.fillRect(x, 0, 2, 70);
}

// Boards and the controls hint run in the strip below the pitch,
// where nothing else competes with them.
function drawFooter(ctx) {
  const boards = ['HARBOUR LIGHTS', 'EMBER FOXES', 'TIDE HERONS', 'MAKE.FUN CUP', 'HARBOUR LIGHTS'];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  boards.forEach((text, i) => {
    ctx.fillStyle = i % 2 ? '#f2c14e' : '#ffffff';
    ctx.fillText(text, 130 + i * 256, 676);
  });
  ctx.fillStyle = '#cdd6e4';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move · Shift sprint · Space pass · K shoot · Click pass · M mute', VIEW.width / 2, 702);
}

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + (i * PITCH.width) / 12, PITCH.y, PITCH.width / 12, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, PITCH.centreCircle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Boxes at both ends.
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.x : PITCH.x + PITCH.width - PITCH.penaltyDepth;
    ctx.strokeRect(x, PITCH.y + PITCH.height / 2 - PITCH.penaltyWidth / 2, PITCH.penaltyDepth, PITCH.penaltyWidth);
    const sixX = side === 0 ? PITCH.x : PITCH.x + PITCH.width - PITCH.sixYardDepth;
    ctx.strokeRect(sixX, PITCH.y + PITCH.height / 2 - PITCH.sixYardWidth / 2, PITCH.sixYardDepth, PITCH.sixYardWidth);
    // Penalty spot and arc.
    const spotX = side === 0 ? PITCH.x + 96 : PITCH.x + PITCH.width - 96;
    ctx.beginPath();
    ctx.arc(spotX, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, PITCH.y + PITCH.height / 2, 78, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI, Math.PI * 1.5],
    [PITCH.x, PITCH.y + PITCH.height, Math.PI * 1.5, Math.PI * 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const top = PITCH.y + PITCH.height / 2 - PITCH.goalMouth / 2;
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, top, PITCH.goalDepth, PITCH.goalMouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, top, PITCH.goalDepth, PITCH.goalMouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let gx = x + 8; gx < x + PITCH.goalDepth; gx += 9) {
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, top + PITCH.goalMouth);
      ctx.stroke();
    }
    for (let gy = top + 12; gy < top + PITCH.goalMouth; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + PITCH.goalDepth, gy);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const team = TEAMS[player.team];
  const isControlled = controlled === player;
  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 24 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt, shorts, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shorts;
  ctx.fillRect(player.x - 8, player.y + 6, 16, 7);
  ctx.fillStyle = player.skin || '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  // Kit number, readable at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Name tag for the controlled player, stamina ring for sprinting.
  if (isControlled) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(player.name.toUpperCase(), player.x, player.y - 32);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (player.stamina / 100));
    ctx.strokeStyle = player.stamina < 25 ? '#ff5a4e' : '#7ee081';
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // Motion trail so the ball reads at speed.
  ball.trail.forEach((point, i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.28 - i * 0.03})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.height, 8 - i * 0.7, 0, Math.PI * 2);
    ctx.fill();
  });
  const lift = ball.height;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 9, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const radius = 9 + lift * 0.02;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - lift - 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, ball.y - lift + 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const barX = VIEW.width / 2 - 330;
  ctx.fillStyle = 'rgba(10,16,28,0.92)';
  roundRect(ctx, barX, 8, 660, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('FOX', barX + 70, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${match.scoreFoxes} - ${match.scoreHerons}`, barX + 250, 34);
  ctx.fillStyle = '#0e9aa8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('HER', barX + 590, 34);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(match.state === 'fulltime' ? 'FT' : formatClock(match.clock), barX + 410, 34);
  // Cup name sits under the score inside the same bar.
  ctx.fillStyle = '#cdd6e4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS CUP', barX + 330, 52);
  // Stamina meter for the controlled player.
  if (match.controlled && match.state === 'play') {
    const p = match.controlled;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 24, 18, 150, 10, 5);
    ctx.fill();
    ctx.fillStyle = p.stamina < 25 ? '#ff5a4e' : '#7ee081';
    roundRect(ctx, 24, 18, 150 * (p.stamina / 100), 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`STAMINA  ${p.name}`, 24, 44);
  }
}

function drawBanner(ctx, match) {
  if (!match.banner || match.bannerTimer <= 0) return;
  const alpha = Math.min(1, match.bannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(10,16,28,0.82)';
  roundRect(ctx, VIEW.width / 2 - 320, 250, 640, 130, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(match.banner.title, VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(match.banner.sub, VIEW.width / 2, 348);
  ctx.restore();
}

function drawTitleCard(ctx, match) {
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS CUP', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Tide Herons', VIEW.width / 2, 245);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cdd6e4';
  ctx.fillText('Five-a-side soccer under the harbour lights. Two minutes, one cup.', VIEW.width / 2, 285);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  const lines = [
    'WASD / arrows — move your ringed Fox',
    'Shift — sprint (watch the stamina bar)',
    'Space — pass to the best teammate   ·   K — shoot at the far corner',
    'Mouse click — pass toward the cursor (click near the goal to shoot)',
    'Win the ball, shape a move, beat the keeper before the clock runs out.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 340 + i * 30));
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press Enter to kick off', VIEW.width / 2, 530);
}

function drawFullTimeCard(ctx, match) {
  ctx.fillStyle = 'rgba(8,12,22,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes ${match.scoreFoxes} - ${match.scoreHerons} Tide Herons`, VIEW.width / 2, 285);
  const winner = match.scoreFoxes > match.scoreHerons ? 'Ember Foxes lift the Harbour Lights Cup!'
    : match.scoreHerons > match.scoreFoxes ? 'Tide Herons take the Harbour Lights Cup.'
    : 'Honours even — a replay under the lights awaits.';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cdd6e4';
  ctx.fillText(winner, VIEW.width / 2, 330);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.width / 2, 400);
}

export function renderGame(ctx, match, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#12233d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStands(ctx, match.crowdExcitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const players = [...match.foxes, ...match.herons].sort((a, b) => a.y - b.y);
  for (const player of players) drawPlayer(ctx, player, match.controlled, time);
  drawBall(ctx, match.ball);
  for (const piece of match.confetti) {
    ctx.fillStyle = piece.colour;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
  }
  drawScoreboard(ctx, match);
  // The full-time card carries its own headline, so the banner stays
  // out of its way; the goal banner is the celebration itself.
  if (match.state !== 'fulltime') drawBanner(ctx, match);
  if (match.state === 'title') drawTitleCard(ctx, match);
  if (match.state === 'fulltime') drawFullTimeCard(ctx, match);
  drawFooter(ctx);
}
