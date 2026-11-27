// Gobble Dash — world: the endless farm the turkey runs through.
// The world is a stream of entities placed ahead of the turkey in world
// coordinates (x in pixels, 40 px = 1 metre). Stages change the hazard
// set, palette and pace as the turkey runs from farmyard to kitchen.
import { CFG, STAGES, rand, pick } from './config.js';

export const PX_PER_M = 40;

export function stageIndexFor(distM) {
  if (distM < CFG.STAGE_LEN) return 0;
  if (distM < CFG.STAGE_LEN * 2) return 1;
  return 2;
}

export function makeWorld(seed) {
  return {
    rng: null, // set by reset with a seeded rng
    seed,
    obstacles: [], // {x, kind, w, h, t (anim clock), hit, passed}
    corns: [],     // {x, y, gold, taken}
    hides: [],     // {x, kind, w}
    nextHazardX: 900,
    nextCornX: 700,
    nextHideX: 1500,
    lastStage: 0,
  };
}

// Kind table: hitbox size and whether the turkey must jump it.
export const OBSTACLE_DEFS = {
  fence:     { w: 46,  h: 74,  jump: true,  label: 'fence' },
  hay:       { w: 92,  h: 62,  jump: true,  label: 'hay bale' },
  mud:       { w: 130, h: 14,  jump: false, label: 'mud puddle' },
  crate:     { w: 84,  h: 96,  jump: true,  label: 'crate stack' },
  pitchfork: { w: 40,  h: 96,  jump: true,  label: 'pitchfork' },
  barrel:    { w: 70,  h: 70,  jump: true,  label: 'rolling barrel', moving: true },
  oven:      { w: 120, h: 130, jump: false, label: 'hot oven', fire: true },
  knife:     { w: 34,  h: 120, jump: false, label: 'carving knife', drop: true },
  pot:       { w: 96,  h: 66,  jump: true,  label: 'steaming pot' },
};

export function resetWorld(world, rng, startDistM) {
  world.rng = rng;
  world.obstacles = [];
  world.corns = [];
  world.hides = [];
  const startX = startDistM * PX_PER_M;
  world.nextHazardX = startX + 700;
  world.nextCornX = startX + 500;
  world.nextHideX = startX + 1200;
  world.lastStage = stageIndexFor(startDistM);
}

// Spawn ahead of the camera; prune behind it. Called every frame.
export function updateWorld(world, camX, distM, dt) {
  const rng = world.rng;
  const stage = STAGES[stageIndexFor(distM)];
  const ahead = camX + CFG.W + 500;

  while (world.nextHazardX < ahead) {
    const kind = pick(rng, stage.hazards);
    const def = OBSTACLE_DEFS[kind];
    world.obstacles.push({ x: world.nextHazardX, kind, w: def.w, h: def.h, t: rand(rng, 0, 10), hit: false, passed: false, vx: kind === 'barrel' ? -rand(rng, 90, 150) : 0 });
    world.nextHazardX += rand(rng, stage.hazardGap[0], stage.hazardGap[1]);
  }
  while (world.nextCornX < ahead) {
    const gold = rng() < 0.14;
    const y = rng() < 0.4 ? CFG.GROUND_Y - 190 : CFG.GROUND_Y - 70;
    world.corns.push({ x: world.nextCornX, y, gold, taken: false, bob: rand(rng, 0, 6) });
    world.nextCornX += rand(rng, stage.cornGap[0], stage.cornGap[1]);
  }
  while (world.nextHideX < ahead) {
    world.hides.push({ x: world.nextHideX, kind: rng() < 0.5 ? 'bush' : 'crate', w: 130 });
    world.nextHideX += rand(rng, stage.hideGap[0], stage.hideGap[1]);
  }

  const behind = camX - 400;
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > behind);
  world.corns = world.corns.filter((c) => c.x > behind);
  world.hides = world.hides.filter((h) => h.x + h.w > behind);

  // Rolling barrels roll toward the turkey; knives bob; ovens flare.
  for (const o of world.obstacles) {
    o.t += dt;
    if (o.kind === 'barrel') o.x += o.vx * dt;
  }
}

// World-space x of the turkey's feet -> metres run.
export function distOf(x) { return Math.max(0, x / PX_PER_M); }

// Find a hiding spot the turkey currently overlaps (feet inside it).
export function hideSpotAt(world, turkeyX) {
  for (const h of world.hides) {
    if (turkeyX > h.x - 10 && turkeyX < h.x + h.w + 10) return h;
  }
  return null;
}
