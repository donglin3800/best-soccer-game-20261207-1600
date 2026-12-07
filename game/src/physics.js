// Ball and player movement: vectors, friction, shots, passes and tackles.
// Nothing here knows about teams or the scoreboard; it only moves circles.

import { MATCH, PITCH, clamp } from './config.js';

export function makeVector(x, y) {
  return { x, y };
}

export function vectorLength(v) {
  return Math.hypot(v.x, v.y);
}

export function vectorAngle(v) {
  return Math.atan2(v.y, v.x);
}

export function vectorFromAngle(angle, length) {
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function makeBall(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    height: 0,
    heightVelocity: 0,
    spin: 0,
    owner: null,
    lastTouch: null,
    trail: [],
  };
}

export function makePlayer(team, slot, x, y) {
  return {
    team,
    role: slot.role,
    number: slot.number,
    name: slot.name,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 15,
    stamina: 100,
    sprinting: false,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    faceAngle: team === 'foxes' ? 0 : Math.PI,
    kickCooldown: 0,
    tackleCooldown: 0,
  };
}

export function resetBallToCentre(ball) {
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.height = 0;
  ball.heightVelocity = 0;
  ball.owner = null;
  ball.trail.length = 0;
}

export function stepBall(ball, dt) {
  ball.trail.unshift({ x: ball.x, y: ball.y, height: ball.height });
  if (ball.trail.length > 9) ball.trail.pop();

  if (ball.owner) {
    // A dribbled ball rides a step ahead of its owner's feet.
    const owner = ball.owner;
    ball.x = owner.x + Math.cos(owner.faceAngle) * 20;
    ball.y = owner.y + Math.sin(owner.faceAngle) * 20;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.pow(MATCH.ballFriction, dt * 60);
  ball.vx *= friction;
  ball.vy *= friction;
  if (Math.hypot(ball.vx, ball.vy) < MATCH.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // A shot rises, hangs, then drops back to the grass.
  if (ball.height > 0 || ball.heightVelocity !== 0) {
    ball.height += ball.heightVelocity * dt;
    ball.heightVelocity -= 340 * dt;
    if (ball.height <= 0) {
      ball.height = 0;
      ball.heightVelocity = 0;
    }
  }

  // Keep the ball on the pitch except inside a goal mouth.
  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.height;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  const mouthTop = PITCH.y + PITCH.height / 2 - PITCH.goalMouth / 2;
  const mouthBottom = PITCH.y + PITCH.height / 2 + PITCH.goalMouth / 2;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x < left && !inMouth) { ball.x = left; ball.vx = Math.abs(ball.vx) * 0.55; }
  if (ball.x > right && !inMouth) { ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.55; }
}

export function stepPlayer(player, dt, input) {
  const sprinting = input.sprint && player.stamina > 1 && (input.x !== 0 || input.y !== 0);
  player.sprinting = sprinting;
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - MATCH.sprintDrainPerSecond * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + MATCH.staminaRegenPerSecond * dt);
  }
  const speed = MATCH.walkSpeed * (sprinting ? MATCH.sprintMultiplier : 1) * (player.stamina < 20 ? 0.82 : 1);
  const length = Math.hypot(input.x, input.y) || 1;
  player.vx = (input.x / length) * speed;
  player.vy = (input.y / length) * speed;
  if (input.x !== 0 || input.y !== 0) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.faceAngle = Math.atan2(input.y, input.x);
  }
  player.x = clamp(player.x, PITCH.x + 14, PITCH.x + PITCH.width - 14);
  player.y = clamp(player.y, PITCH.y + 14, PITCH.y + PITCH.height - 14);
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
}

export function steerPlayer(player, dt, tx, ty, topSpeed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const speed = Math.min(topSpeed, dist * 4);
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.faceAngle = Math.atan2(dy, dx);
  player.x = clamp(player.x, PITCH.x + 14, PITCH.x + PITCH.width - 14);
  player.y = clamp(player.y, PITCH.y + 14, PITCH.y + PITCH.height - 14);
}

export function kickBall(ball, from, angle, power, lift) {
  ball.owner = null;
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.height = 0;
  ball.heightVelocity = lift;
  ball.lastTouch = from;
  from.kickCooldown = 0.35;
}

export function passBall(ball, from, target) {
  const angle = angleTo(from, target);
  kickBall(ball, from, angle, MATCH.passSpeed, 0);
  ball.spin = 0.4;
}

export function shootBall(ball, from, targetX, targetY) {
  const angle = angleTo(from, { x: targetX, y: targetY });
  const dist = distance(from, { x: targetX, y: targetY });
  const power = Math.min(MATCH.maxShotSpeed, 420 + dist * 0.55);
  kickBall(ball, from, angle, power, 150 + Math.random() * 60);
}

export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.radius + b.radius - 4;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
