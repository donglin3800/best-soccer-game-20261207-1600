// The match: teams, kickoff, clock, goals, possession and the
// full-time whistle. It owns the state machine; rendering only
// draws what this file decides.

import { FORMATIONS, MATCH, PITCH, PLAYER_NAMES, TEAMS, clamp, formatClock, pitchPoint, seededRandom } from './config.js';
import { aiKickDecision, decideOutfield, pickPassTarget, pickShootTarget } from './ai.js';
import { distance, kickBall, makeBall, makePlayer, passBall, resetBallToCentre, separatePlayers, shootBall, stepBall, stepPlayer } from './physics.js';

function buildTeam(key) {
  const def = TEAMS[key];
  return FORMATIONS[key].map((slot, index) => {
    const point = pitchPoint(slot.x, slot.y);
    const player = makePlayer(key, slot, point.x, point.y);
    player.name = PLAYER_NAMES[key][index];
    player.skin = def.skinTones[index % def.skinTones.length];
    return player;
  });
}

export function makeMatch(sound) {
  const match = {
    state: 'title',
    foxes: buildTeam('foxes'),
    herons: buildTeam('herons'),
    ball: makeBall(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2),
    scoreFoxes: 0,
    scoreHerons: 0,
    clock: MATCH.durationSeconds,
    stateTimer: 0,
    controlled: null,
    banner: null,
    bannerTimer: 0,
    confetti: [],
    events: [],
    crowdExcitement: 0.3,
    lastScorer: null,
    sound,
    resetPositions(kickoffTeam) {
      for (const player of [...match.foxes, ...match.herons]) {
        player.x = player.homeX;
        player.y = player.homeY;
        player.vx = 0;
        player.vy = 0;
        player.stamina = 100;
        player.kickCooldown = 0;
      }
      resetBallToCentre(match.ball);
      if (kickoffTeam === 'foxes') {
        const forward = match.foxes.find((p) => p.role === 'forward');
        match.ball.owner = forward;
        forward.x = PITCH.x + PITCH.width / 2 - 14;
        forward.y = PITCH.y + PITCH.height / 2;
      } else {
        const forward = match.herons.find((p) => p.role === 'forward');
        match.ball.owner = forward;
        forward.x = PITCH.x + PITCH.width / 2 + 14;
        forward.y = PITCH.y + PITCH.height / 2;
      }
      match.pickControlled();
    },
    startMatch() {
      match.scoreFoxes = 0;
      match.scoreHerons = 0;
      match.clock = MATCH.durationSeconds;
      match.events = [];
      match.confetti = [];
      match.resetPositions('foxes');
      match.state = 'kickoff';
      match.stateTimer = MATCH.kickoffFreezeSeconds;
      match.showBanner('KICK OFF', 'Ember Foxes to start the Harbour Lights Cup');
      match.sound?.whistle(1);
    },
    showBanner(title, sub) {
      match.banner = { title, sub: sub || '' };
      match.bannerTimer = 2.4;
    },
    pickControlled() {
      const outfield = match.foxes.filter((p) => p.role !== 'keeper');
      let best = outfield[0];
      let bestDist = Infinity;
      for (const player of outfield) {
        const d = distance(player, match.ball);
        if (d < bestDist) {
          bestDist = d;
          best = player;
        }
      }
      match.controlled = best;
    },
    goalScored(scoringTeam) {
      if (scoringTeam === 'foxes') match.scoreFoxes += 1;
      else match.scoreHerons += 1;
      const scorer = match.ball.lastTouch;
      match.lastScorer = scorer;
      match.state = 'goal';
      match.stateTimer = MATCH.goalFreezeSeconds;
      match.events.push(`${scorer ? scorer.name : scoringTeam} scores — ${match.scoreFoxes}-${match.scoreHerons}`);
      match.showBanner('GOAL!', `${TEAMS[scoringTeam].name} make it ${match.scoreFoxes} - ${match.scoreHerons}`);
      match.crowdExcitement = 1;
      match.spawnConfetti(scoringTeam);
      match.sound?.cheer();
      match.sound?.whistle(1);
    },
    spawnConfetti(team) {
      const rng = seededRandom(team === 'foxes' ? 41 : 97);
      const goalX = team === 'foxes' ? PITCH.x + PITCH.width : PITCH.x;
      match.confetti = [];
      for (let i = 0; i < 160; i++) {
        match.confetti.push({
          x: goalX + (rng() - 0.5) * 220,
          y: PITCH.y + rng() * PITCH.height * 0.4,
          vx: (rng() - 0.5) * 160,
          vy: 60 + rng() * 160,
          size: 4 + rng() * 6,
          colour: ['#ff7a1a', '#0e9aa8', '#ffd23f', '#ffffff'][Math.floor(rng() * 4)],
          life: 2.2 + rng(),
        });
      }
    },
    endMatch() {
      match.state = 'fulltime';
      match.ball.owner = null;
      match.ball.vx = 0;
      match.ball.vy = 0;
      const winner = match.scoreFoxes > match.scoreHerons ? 'foxes' : match.scoreHerons > match.scoreFoxes ? 'herons' : null;
      match.showBanner(
        'FULL TIME',
        winner ? `${TEAMS[winner].name} win the Harbour Lights Cup` : 'Honours even in the Harbour Lights Cup',
      );
      match.sound?.whistle(3);
      match.sound?.setCrowd(0.09, 0.5);
    },
    update(dt, frame) {
      if (match.bannerTimer > 0) match.bannerTimer -= dt;
      match.crowdExcitement = Math.max(0.25, match.crowdExcitement - dt * 0.12);
      for (const piece of match.confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.vy += 40 * dt;
        piece.life -= dt;
      }
      match.confetti = match.confetti.filter((p) => p.life > 0);

      if (match.state === 'title') {
        match.idleDrift(dt);
        return;
      }
      if (match.state === 'fulltime') {
        match.idleDrift(dt);
        return;
      }
      if (match.state === 'kickoff') {
        match.stateTimer -= dt;
        if (match.stateTimer <= 0) {
          match.state = 'play';
          match.banner = null;
        }
        return;
      }
      if (match.state === 'goal') {
        stepBall(match.ball, dt);
        match.stateTimer -= dt;
        if (match.stateTimer <= 0) {
          const conceding = match.lastScorer && match.lastScorer.team === 'foxes' ? 'herons' : 'foxes';
          match.resetPositions(conceding);
          match.state = 'kickoff';
          match.stateTimer = MATCH.kickoffFreezeSeconds;
        }
        return;
      }

      // state === 'play'
      match.clock -= dt;
      if (match.clock <= 0) {
        match.clock = 0;
        match.endMatch();
        return;
      }

      const controlled = match.controlled;
      if (controlled) {
        stepPlayer(controlled, dt, { x: frame.x, y: frame.y, sprint: frame.sprint });
      }
      for (const player of match.herons) decideOutfield(player, match.herons, match.foxes, match.ball, dt);
      for (const player of match.foxes) {
        if (player !== controlled) decideOutfield(player, match.foxes, match.herons, match.ball, dt);
      }
      separatePlayers([...match.foxes, ...match.herons]);
      match.handlePossession();
      match.handleHumanActions(frame);
      match.handleAiKicks(dt);
      stepBall(match.ball, dt);
      match.checkGoal();
      match.pickControlled();
    },
    idleDrift(dt) {
      // Title and full-time screens keep the pitch alive: players hold
      // shape and the ball rests at the centre spot.
      for (const player of [...match.foxes, ...match.herons]) {
        player.x += (player.homeX - player.x) * dt * 0.5;
        player.y += (player.homeY - player.y) * dt * 0.5;
      }
    },
    handlePossession() {
      const ball = match.ball;
      if (ball.owner) {
        // A tackle steals a dribbled ball when a defender gets tight.
        const carrier = ball.owner;
        const opponents = carrier.team === 'foxes' ? match.herons : match.foxes;
        for (const foe of opponents) {
          if (foe.role === 'keeper') continue;
          if (foe.tackleCooldown <= 0 && distance(foe, carrier) < MATCH.tackleRadius) {
            ball.owner = foe;
            foe.tackleCooldown = 0.9;
            carrier.kickCooldown = 0.4;
            match.sound?.thump(200);
            break;
          }
        }
        return;
      }
      // A keeper parries a fast shot on goal instead of catching it.
      // This runs before the height guard: a rising shot is exactly
      // the one a keeper must get a glove to.
      for (const keeper of [...match.foxes, ...match.herons].filter((p) => p.role === 'keeper')) {
        const speed = Math.hypot(ball.vx, ball.vy);
        if (ball.height < 60 && speed > 260 && distance(keeper, ball) < 26 && Math.random() < 0.2) {
          const upfield = keeper.team === 'foxes' ? 0 : Math.PI;
          kickBall(ball, keeper, upfield + (Math.random() - 0.5) * 0.9, 520, 90);
          match.sound?.thump(500);
          return;
        }
      }
      if (ball.height > 24) return;
      for (const player of [...match.foxes, ...match.herons]) {
        if (player.kickCooldown > 0) continue;
        if (distance(player, ball) < MATCH.captureRadius && Math.hypot(ball.vx, ball.vy) < 620) {
          ball.owner = player;
          ball.vx = 0;
          ball.vy = 0;
          break;
        }
      }
    },
    handleHumanActions(frame) {
      const carrier = match.ball.owner;
      if (!carrier || carrier.team !== 'foxes' || carrier !== match.controlled) return;
      if (carrier.kickCooldown > 0) return;
      if (frame.click) {
        // Click to pass toward the cursor; a click near the goal shoots.
        const nearGoal = frame.click.x > PITCH.x + PITCH.width - 190;
        if (nearGoal) {
          const target = pickShootTarget(carrier);
          shootBall(match.ball, carrier, target.x, target.y);
          match.sound?.thump(700);
        } else {
          passBall(match.ball, carrier, frame.click);
          match.sound?.thump(420);
        }
        return;
      }
      if (frame.pass) {
        const target = pickPassTarget(carrier, match.foxes);
        if (target) {
          passBall(match.ball, carrier, target);
          match.sound?.thump(420);
        }
        return;
      }
      if (frame.shoot) {
        const target = pickShootTarget(carrier);
        shootBall(match.ball, carrier, target.x, target.y);
        match.sound?.thump(760);
      }
    },
    handleAiKicks(dt) {
      for (const player of match.herons) {
        const decision = aiKickDecision(player, match.ball, match.herons, match.foxes, dt);
        if (!decision) continue;
        if (decision.action === 'shoot') {
          shootBall(match.ball, player, decision.target.x, decision.target.y);
          match.sound?.thump(700);
        } else if (decision.action === 'pass' && decision.target) {
          passBall(match.ball, player, decision.target);
          match.sound?.thump(420);
        }
      }
      // Foxes teammates never shoot for you, but they recycle the ball.
      for (const player of match.foxes) {
        if (player === match.controlled) continue;
        const decision = aiKickDecision(player, match.ball, match.foxes, match.herons, dt);
        if (decision && decision.action === 'pass' && decision.target) {
          passBall(match.ball, player, decision.target);
          match.sound?.thump(380);
        }
      }
    },
    checkGoal() {
      const ball = match.ball;
      if (ball.owner || ball.height > 60) return;
      const mouthTop = PITCH.y + PITCH.height / 2 - PITCH.goalMouth / 2;
      const mouthBottom = PITCH.y + PITCH.height / 2 + PITCH.goalMouth / 2;
      if (ball.y < mouthTop || ball.y > mouthBottom) return;
      if (ball.x <= PITCH.x - 12) {
        match.goalScored('herons');
      } else if (ball.x >= PITCH.x + PITCH.width + 12) {
        match.goalScored('foxes');
      }
      // Keep a goal-bound ball inside the net's depth.
      ball.x = clamp(ball.x, PITCH.x - PITCH.goalDepth, PITCH.x + PITCH.width + PITCH.goalDepth);
    },
    clockText() {
      return formatClock(match.clock);
    },
    scoreText() {
      return `${match.scoreFoxes} - ${match.scoreHerons}`;
    },
    setupShot(name) {
      // Deterministic staged scenes for the screenshots. Each one
      // freezes a moment a real match can reach: kickoff, open play,
      // a goal celebration and the full-time whistle.
      match.confetti = [];
      match.banner = null;
      if (name === 'start') {
        match.state = 'title';
        match.scoreFoxes = 0;
        match.scoreHerons = 0;
        match.clock = MATCH.durationSeconds;
        match.resetPositions('foxes');
        match.ball.owner = null;
        match.ball.x = PITCH.x + PITCH.width / 2;
        match.ball.y = PITCH.y + PITCH.height / 2;
        return;
      }
      if (name === 'play') {
        match.state = 'play';
        match.scoreFoxes = 1;
        match.scoreHerons = 0;
        match.clock = 73;
        match.resetPositions('foxes');
        const carrier = match.foxes.find((p) => p.number === 9);
        match.ball.owner = carrier;
        carrier.x = PITCH.x + PITCH.width * 0.58;
        carrier.y = PITCH.y + PITCH.height * 0.42;
        carrier.faceAngle = 0;
        match.ball.x = carrier.x + 20;
        match.ball.y = carrier.y;
        const chaser = match.herons.find((p) => p.number === 5);
        chaser.x = carrier.x - 46;
        chaser.y = carrier.y + 38;
        const support = match.foxes.find((p) => p.number === 10);
        support.x = PITCH.x + PITCH.width * 0.74;
        support.y = PITCH.y + PITCH.height * 0.66;
        match.pickControlled();
        return;
      }
      if (name === 'goal') {
        match.state = 'goal';
        match.scoreFoxes = 2;
        match.scoreHerons = 1;
        match.clock = 41;
        match.stateTimer = 99;
        match.resetPositions('herons');
        match.ball.x = PITCH.x + PITCH.width + 18;
        match.ball.y = PITCH.y + PITCH.height / 2 - 12;
        match.ball.vx = 0;
        match.ball.vy = 0;
        match.ball.owner = null;
        match.lastScorer = match.foxes.find((p) => p.number === 9);
        match.showBanner('GOAL!', 'Ember Foxes make it 2 - 1');
        match.spawnConfetti('foxes');
        match.crowdExcitement = 1;
        return;
      }
      if (name === 'end') {
        match.state = 'fulltime';
        match.scoreFoxes = 2;
        match.scoreHerons = 1;
        match.clock = 0;
        match.resetPositions('foxes');
        match.ball.owner = null;
        match.ball.x = PITCH.x + PITCH.width / 2;
        match.ball.y = PITCH.y + PITCH.height / 2;
        match.banner = null;
        match.bannerTimer = 0;
        match.crowdExcitement = 0.9;
        return;
      }
      match.state = 'title';
      match.resetPositions('foxes');
    },
  };
  match.resetPositions('foxes');
  match.pickControlled();
  return match;
}
