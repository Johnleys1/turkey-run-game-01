// Gobble Dash — farmer: the chaser. Four states, one job each:
// PATROL walks the farm, CHASE sprints after a spotted turkey, SEARCH
// pokes around the last place the turkey was seen, STUNNED is the comic
// payoff when he trips over his own farm.
import { CFG, clamp } from './config.js';

export const FARMER = { PATROL: 'patrol', CHASE: 'chase', SEARCH: 'search', STUNNED: 'stunned' };

export function makeFarmer() {
  return {
    x: -260, y: CFG.GROUND_Y, vx: 0,
    state: FARMER.PATROL,
    stateT: 0,
    dir: 1,
    walkPhase: 0,
    searchX: 0,
    tripChance: 0,
    spottedAt: 0,
  };
}

export function resetFarmer(f, turkeyX) {
  f.x = turkeyX - 420;
  f.state = FARMER.PATROL;
  f.stateT = 0;
  f.dir = 1;
  f.tripChance = 0;
}

// The farmer can see the turkey when it is in front of him, not hidden,
// and within sight range (shorter in the kitchen, longer in the open yard).
export function farmerSees(f, turkey, stageIdx) {
  if (turkey.hidden) return false;
  const dx = turkey.x - f.x;
  if (dx < -40) return false;
  const range = stageIdx === 2 ? 520 : 760;
  return dx < range;
}

// Returns events the main loop turns into sound / popups: 'spotted', 'lost', 'trip'.
export function updateFarmer(f, turkey, dt, rng, stageIdx, onEvent) {
  f.stateT += dt;
  f.walkPhase += dt * (f.state === FARMER.CHASE ? 13 : 7);
  const events = [];

  if (f.state === FARMER.PATROL) {
    // Patrol drifts forward, always closing on the turkey's trail. When the
    // gap grows he breaks into a run: the turkey never gets a free escape.
    const gapM = (turkey.x - f.x) / 40;
    const speed = gapM > 12 ? 440 : 200;
    const target = turkey.x - 320;
    f.vx = clamp((target - f.x) * 1.4, -speed, speed);
    f.x += f.vx * dt;
    f.dir = f.vx >= 0 ? 1 : -1;
    if (farmerSees(f, turkey, stageIdx)) {
      f.state = FARMER.CHASE; f.stateT = 0;
      events.push('spotted');
      if (onEvent) onEvent('spotted');
    }
  } else if (f.state === FARMER.CHASE) {
    const gap = turkey.x - f.x;
    // Chase speed: a little faster than a walking turkey, slower than a sprint.
    const chaseSpeed = 400 + stageIdx * 22;
    f.vx = gap > 0 ? chaseSpeed : chaseSpeed * 0.6;
    f.x += f.vx * dt;
    f.dir = gap >= 0 ? 1 : -1;
    // Comic trip: sprinting over rough ground sometimes lays him flat.
    f.tripChance += dt * 0.045;
    if (rng() < f.tripChance * dt * 4) {
      f.state = FARMER.STUNNED; f.stateT = 0; f.tripChance = 0;
      events.push('trip');
      if (onEvent) onEvent('trip');
    }
    if (!farmerSees(f, turkey, stageIdx) && f.stateT > 1.2) {
      // Lost the trail: go search where the turkey was last seen.
      f.state = FARMER.SEARCH; f.stateT = 0; f.searchX = turkey.x;
      events.push('lost');
      if (onEvent) onEvent('lost');
    }
  } else if (f.state === FARMER.SEARCH) {
    // Peer around the last-seen spot, then pick up the scent and run on:
    // a lost trail only buys the turkey a breather, never a free escape.
    let target;
    let speed = 150;
    if (f.stateT < 1.2) {
      target = f.searchX + Math.sin(f.stateT * 1.6) * 90;
    } else {
      target = turkey.x - 120;
      speed = 380;
    }
    f.vx = clamp((target - f.x) * 2.2, -speed, speed);
    f.x += f.vx * dt;
    f.dir = f.vx >= 0 ? 1 : -1;
    if (f.stateT > 3.2) {
      f.state = FARMER.PATROL; f.stateT = 0;
      // The search failed: drift back toward the turkey's trail.
      f.x = Math.min(f.x, turkey.x - 380);
    }
    if (farmerSees(f, turkey, stageIdx)) {
      f.state = FARMER.CHASE; f.stateT = 0;
      events.push('spotted');
      if (onEvent) onEvent('spotted');
    }
  } else if (f.state === FARMER.STUNNED) {
    f.vx = 0;
    if (f.stateT > 1.6) {
      f.state = FARMER.PATROL; f.stateT = 0;
      f.x = Math.min(f.x, turkey.x - 420);
    }
  }
  return events;
}

// The farmer's hands, in world space — used for the catch test.
export function farmerReach(f) {
  return { x0: f.x - CFG.FARMER_W / 2 - 6, x1: f.x + CFG.FARMER_W / 2 + 26, y0: f.y - CFG.FARMER_H, y1: f.y };
}
