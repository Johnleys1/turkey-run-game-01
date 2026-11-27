// Gobble Dash — configuration: one place for every number the game tunes by.
// Canvas is a fixed logical 1280x800; CSS scales it to the window.
export const CFG = {
  W: 1280,
  H: 800,
  GROUND_Y: 648,
  GRAVITY: 2300,
  JUMP_V: -1050,
  RUN_SPEED: 340,
  SPRINT_SPEED: 470,
  SPRINT_DRAIN: 34,
  SPRINT_REGEN: 22,
  TURKEY_W: 64,
  TURKEY_H: 78,
  FARMER_W: 76,
  FARMER_H: 118,
  MAX_HEARTS: 3,
  STAGE_LEN: 600, // metres per stage
  ESCAPE_DIST: 1800, // metres to freedom
  INVULN_MS: 1400,
  HIDE_MAX_MS: 4200,
};

// Autumn palette, shared by every draw call so the scene stays coherent.
export const PAL = {
  skyTop: '#f7c873',
  skyMid: '#f2a65a',
  skyBot: '#e07a4f',
  sun: '#ffe9a8',
  hillFar: '#b08954',
  hillNear: '#7d5a34',
  ground: '#a4713b',
  groundTop: '#c08a4e',
  fence: '#8b5e3c',
  hay: '#e9c46a',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  leaf: '#606c38',
  leaf2: '#bc6c25',
  turkeyBody: '#8b5a2b',
  turkeyWing: '#6f4520',
  turkeyHead: '#c97b4a',
  turkeyBeak: '#e9a13b',
  turkeyWattle: '#c0392b',
  turkeyTail: '#a0522d',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  kitchenWall: '#e8dcc8',
  kitchenTile: '#c96f4a',
  oven: '#4a4a52',
  knife: '#dfe3e6',
  corn: '#ffd23f',
  cornGold: '#ffb703',
  hudBg: 'rgba(40,22,8,0.72)',
  hudText: '#fff3d6',
  danger: '#e63946',
  good: '#80b918',
};

// Stage definitions: name, palette shifts, hazards and pickups for each leg
// of the run: farmyard -> barn -> kitchen. Difficulty ramps with the stage.
export const STAGES = [
  {
    name: 'FARMYARD',
    sub: 'Stage 1 — the farmyard',
    skyTop: '#f7c873', skyMid: '#f2a65a', skyBot: '#e07a4f',
    ground: '#a4713b', groundTop: '#c08a4e',
    hazards: ['fence', 'hay', 'mud'],
    hazardGap: [560, 880],
    cornGap: [260, 520],
    hideGap: [900, 1500],
  },
  {
    name: 'THE BARN',
    sub: 'Stage 2 — the barn',
    skyTop: '#e8b06a', skyMid: '#d98a4a', skyBot: '#b85c38',
    ground: '#8a5f36', groundTop: '#a97a45',
    hazards: ['crate', 'pitchfork', 'barrel'],
    hazardGap: [360, 640],
    cornGap: [240, 480],
    hideGap: [800, 1300],
  },
  {
    name: 'THE KITCHEN',
    sub: 'Stage 3 — the kitchen',
    skyTop: '#e8dcc8', skyMid: '#d9c3a3', skyBot: '#c9a87c',
    ground: '#7a6a58', groundTop: '#9a8874',
    hazards: ['oven', 'knife', 'pot'],
    hazardGap: [320, 560],
    cornGap: [220, 460],
    hideGap: [700, 1200],
  },
];

// Seeded RNG (mulberry32) so screenshot scenes are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function rand(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
