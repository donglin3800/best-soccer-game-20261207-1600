// Harbour Lights Cup — tuning, teams and pitch geometry.
// Every number that shapes how the match feels lives here, so the
// other files read like rules instead of magic constants.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands. The scoreboard bar lives above it.
export const PITCH = {
  x: 64,
  y: 78,
  width: 1152,
  height: 576,
  goalDepth: 34,
  goalMouth: 168,
  centreCircle: 92,
  penaltyWidth: 300,
  penaltyDepth: 132,
  sixYardWidth: 168,
  sixYardDepth: 62,
};

export const MATCH = {
  durationSeconds: 120,
  goalFreezeSeconds: 2.6,
  kickoffFreezeSeconds: 0.9,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 16,
  sprintMultiplier: 1.55,
  walkSpeed: 218,
  ballFriction: 0.985,
  ballStopSpeed: 6,
  maxShotSpeed: 760,
  passSpeed: 520,
  tackleRadius: 30,
  captureRadius: 26,
};

export const TEAMS = {
  foxes: {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#ff7a1a',
    shirtDark: '#c85a08',
    shorts: '#ffffff',
    socks: '#ff7a1a',
    skinTones: ['#f2c89b', '#c98d5f', '#8a5a33'],
    home: true,
  },
  herons: {
    key: 'herons',
    name: 'Tide Herons',
    short: 'HER',
    shirt: '#0e9aa8',
    shirtDark: '#06707d',
    shorts: '#12233d',
    socks: '#0e9aa8',
    skinTones: ['#f2c89b', '#c98d5f', '#8a5a33'],
    home: false,
  },
};

// Starting shapes, in pitch fractions (0..1 across, 0..1 down).
// Foxes attack to the right, Herons attack to the left.
export const FORMATIONS = {
  foxes: [
    { role: 'keeper', x: 0.045, y: 0.5, number: 1 },
    { role: 'defender', x: 0.2, y: 0.28, number: 2 },
    { role: 'defender', x: 0.2, y: 0.72, number: 4 },
    { role: 'midfield', x: 0.38, y: 0.5, number: 7 },
    { role: 'forward', x: 0.46, y: 0.32, number: 9 },
    { role: 'forward', x: 0.46, y: 0.68, number: 10 },
  ],
  herons: [
    { role: 'keeper', x: 0.955, y: 0.5, number: 1 },
    { role: 'defender', x: 0.8, y: 0.28, number: 3 },
    { role: 'defender', x: 0.8, y: 0.72, number: 5 },
    { role: 'midfield', x: 0.62, y: 0.5, number: 6 },
    { role: 'forward', x: 0.54, y: 0.32, number: 8 },
    { role: 'forward', x: 0.54, y: 0.68, number: 11 },
  ],
};

export const PLAYER_NAMES = {
  foxes: ['Ash', 'Bram', 'Cleo', 'Dara', 'Ember', 'Finn'],
  herons: ['Gull', 'Heron', 'Iris', 'Joss', 'Kelp', 'Marl'],
};

// A tiny deterministic generator so screenshot scenes are identical
// on every machine. Gameplay uses Math.random; staged shots never do.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function pitchPoint(fx, fy) {
  return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + fy * PITCH.height };
}

export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
