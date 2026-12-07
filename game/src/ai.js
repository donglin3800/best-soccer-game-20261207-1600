// Team brains: where each player runs when they do not have the ball.
// Keepers hold their line, defenders press, midfielders support, and
// forwards make runs into space. Nothing here touches the scoreboard.

import { MATCH, PITCH, clamp } from './config.js';
import { angleTo, distance, steerPlayer } from './physics.js';

function nearestToBall(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    const d = distance(player, ball);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

function supportSpot(player, ball, attackingRight) {
  // A teammate without the ball drifts into the lane beside the ball,
  // ahead of it when their team attacks, behind it when they defend.
  const dir = attackingRight ? 1 : -1;
  const lane = player.role === 'forward' ? 130 : player.role === 'midfield' ? 70 : -40;
  return {
    x: clamp(ball.x + dir * lane, PITCH.x + 40, PITCH.x + PITCH.width - 40),
    y: clamp(player.homeY + (ball.y - player.homeY) * 0.25, PITCH.y + 40, PITCH.y + PITCH.height - 40),
  };
}

export function decideKeeper(keeper, ball, dt) {
  const goalX = keeper.team === 'foxes'
    ? PITCH.x + 26
    : PITCH.x + PITCH.width - 26;
  const lineY = PITCH.y + PITCH.height / 2;
  const ballComing = keeper.team === 'foxes' ? ball.vx < -120 : ball.vx > 120;
  const targetY = ballComing
    ? clamp(ball.y, lineY - 70, lineY + 70)
    : clamp(lineY + (ball.y - lineY) * 0.28, lineY - 60, lineY + 60);
  const targetX = goalX + (keeper.team === 'foxes' ? 0 : 0);
  steerPlayer(keeper, dt, targetX, targetY, MATCH.walkSpeed * 1.05);
}

export function decideOutfield(player, team, opponents, ball, dt) {
  const attackingRight = player.team === 'foxes';
  const teamHasBall = ball.owner && ball.owner.team === player.team;
  const looseBall = !ball.owner;

  if (player.role === 'keeper') {
    decideKeeper(player, ball, dt);
    return;
  }

  // The closest player to a loose ball goes and wins it.
  const chaser = nearestToBall(team.filter((p) => p.role !== 'keeper'), ball);
  if (looseBall && chaser === player) {
    steerPlayer(player, dt, ball.x, ball.y, MATCH.walkSpeed * 1.12);
    return;
  }

  if (teamHasBall) {
    const spot = supportSpot(player, ball, attackingRight);
    steerPlayer(player, dt, spot.x, spot.y, MATCH.walkSpeed * 0.9);
    return;
  }

  // Defending: the nearest outfield player presses the carrier,
  // everyone else drops goal-side of the ball.
  const carrier = ball.owner;
  if (carrier && chaser === player) {
    steerPlayer(player, dt, carrier.x, carrier.y, MATCH.walkSpeed * 1.15);
    return;
  }
  const goalSideX = clamp(
    ball.x + (attackingRight ? -90 : 90) * (player.role === 'forward' ? 0.4 : 1),
    PITCH.x + 40,
    PITCH.x + PITCH.width - 40,
  );
  steerPlayer(
    player,
    dt,
    goalSideX,
    clamp(player.homeY + (ball.y - player.homeY) * 0.3, PITCH.y + 40, PITCH.y + PITCH.height - 40),
    MATCH.walkSpeed * 0.95,
  );
}

export function pickPassTarget(carrier, team) {
  // Best teammate: forward progress, open lane, not marked tight.
  let best = null;
  let bestScore = -Infinity;
  const attackingRight = carrier.team === 'foxes';
  const goalX = attackingRight ? PITCH.x + PITCH.width : PITCH.x;
  for (const mate of team) {
    if (mate === carrier || mate.role === 'keeper') continue;
    const progress = attackingRight ? mate.x - carrier.x : carrier.x - mate.x;
    const dist = distance(carrier, mate);
    if (dist < 50) continue;
    const goalGain = -Math.abs(mate.y - (PITCH.y + PITCH.height / 2)) / 10;
    const score = progress * 1.4 + goalGain - dist * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function pickShootTarget(carrier) {
  const attackingRight = carrier.team === 'foxes';
  const goalX = attackingRight ? PITCH.x + PITCH.width - 8 : PITCH.x + 8;
  const centreY = PITCH.y + PITCH.height / 2;
  // Aim for the far corner from the keeper's current line.
  const farSide = carrier.y < centreY ? 1 : -1;
  return { x: goalX, y: centreY + farSide * 58 };
}

export function aiKickDecision(player, ball, team, opponents, dt) {
  // AI with the ball: shoot when close, pass when pressed, dribble on.
  if (ball.owner !== player || player.kickCooldown > 0) return;
  const attackingRight = player.team === 'foxes';
  const goalX = attackingRight ? PITCH.x + PITCH.width : PITCH.x;
  const distToGoal = Math.abs(goalX - player.x);
  const nearestOpponent = nearestToBall(opponents, player);
  const pressed = nearestOpponent && distance(player, nearestOpponent) < 42;
  if (distToGoal < 300 && Math.abs(player.y - (PITCH.y + PITCH.height / 2)) < 190) {
    const target = pickShootTarget(player);
    return { action: 'shoot', target };
  }
  if (pressed) {
    const target = pickPassTarget(player, team);
    if (target) return { action: 'pass', target };
  }
  return { action: 'dribble' };
}

export { angleTo, distance };
