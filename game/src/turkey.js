// Gobble Dash — turkey: the player. Run, jump, hide, sprint.
// One object holds the physics, stamina, hearts and the popups the HUD shows.
import { CFG, clamp } from './config.js';

export function makeTurkey() {
  return {
    x: 0, y: CFG.GROUND_Y, vy: 0,
    onGround: true,
    hearts: CFG.MAX_HEARTS,
    stamina: 100,
    sprinting: false,
    hidden: false,
    hideT: 0,
    invulnT: 0,
    jumpBuf: 0, // jump buffering: a press just before landing still jumps
    support: null, // obstacle the turkey is perched on (platform landing)
    supportBox: null,
    runPhase: 0,
    facing: 1,
    slip: 1, // kitchen floor: lower friction while 1 means normal grip
    popups: [], // {x, y, text, color, t, life}
  };
}

export function resetTurkey(t, startX) {
  t.x = startX; t.y = CFG.GROUND_Y; t.vy = 0;
  t.onGround = true;
  t.hearts = CFG.MAX_HEARTS;
  t.stamina = 100;
  t.sprinting = false;
  t.hidden = false; t.hideT = 0; t.invulnT = 0;
  t.support = null; t.supportBox = null;
  t.runPhase = 0; t.facing = 1; t.slip = 1;
  t.popups = [];
}

export function addPopup(t, text, color) {
  t.popups.push({ x: t.x, y: t.y - CFG.TURKEY_H - 24, text, color: color || '#fff3d6', t: 0, life: 1.1 });
}

// Returns 'jumped' | 'hid' | 'emerged' | null for sound hooks.
export function updateTurkey(t, inp, dt, stageIdx) {
  let event = null;
  const wantSprint = inp.sprint && t.stamina > 1 && (inp.left || inp.right);
  t.sprinting = wantSprint && t.stamina > 0;
  if (t.sprinting) t.stamina = Math.max(0, t.stamina - CFG.SPRINT_DRAIN * dt);
  else t.stamina = Math.min(100, t.stamina + CFG.SPRINT_REGEN * dt);

  const speed = t.sprinting ? CFG.SPRINT_SPEED : CFG.RUN_SPEED;
  let ax = 0;
  if (!t.hidden) {
    if (inp.left) ax -= 1;
    if (inp.right) ax += 1;
  }
  // Mouse hold = sprint forward (touch-friendly escape).
  if (inp.mouseDown && !t.hidden) ax = Math.max(ax, 1);

  // Kitchen floor is slippery: the turkey keeps sliding a little.
  const grip = stageIdx === 2 ? 0.82 : 1;
  t.x += ax * speed * grip * dt;
  t.x = Math.max(40, t.x);
  if (ax !== 0) t.facing = ax > 0 ? 1 : -1;
  if (ax !== 0 && t.onGround) t.runPhase += dt * (t.sprinting ? 16 : 11);

  if (inp.jumpPressed) t.jumpBuf = 0.15;
  if (t.jumpBuf > 0) t.jumpBuf -= dt;
  if (t.jumpBuf > 0 && t.onGround && !t.hidden) {
    t.jumpBuf = 0;
    t.support = null; t.supportBox = null;
    t.vy = CFG.JUMP_V;
    t.onGround = false;
    event = 'jumped';
  }
  // Walking off a perch: no support below means falling again.
  if (t.onGround && t.support && t.supportBox) {
    const tx0 = t.x - CFG.TURKEY_W / 2 + 8, tx1 = t.x + CFG.TURKEY_W / 2 - 8;
    if (tx1 <= t.supportBox.x0 || tx0 >= t.supportBox.x1) {
      t.support = null; t.supportBox = null;
      t.onGround = false;
      t.vy = 0;
    }
  }
  if (!t.onGround) {
    t.vy += CFG.GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= CFG.GROUND_Y) {
      t.y = CFG.GROUND_Y; t.vy = 0; t.onGround = true;
    }
  }

  // Hiding: crouch in a bush or crate while Down is held.
  if (inp.down && t.onGround && !t.hidden) {
    t.hidden = true; t.hideT = 0; event = 'hid';
  }
  if (t.hidden) {
    t.hideT += dt;
    if (!inp.down || t.hideT > 4.2) {
      t.hidden = false;
      if (event !== 'hid') event = 'emerged';
    }
  }

  if (t.invulnT > 0) t.invulnT -= dt;
  for (const p of t.popups) p.t += dt;
  t.popups = t.popups.filter((p) => p.t < p.life);
  return event;
}

// AABB overlap of the turkey's body with a world-space box.
export function turkeyHits(t, box) {
  if (t.hidden) return false;
  const tx0 = t.x - CFG.TURKEY_W / 2 + 8, tx1 = t.x + CFG.TURKEY_W / 2 - 8;
  const ty0 = t.y - CFG.TURKEY_H, ty1 = t.y;
  return tx0 < box.x1 && tx1 > box.x0 && ty0 < box.y1 && ty1 > box.y0;
}

export function hurtTurkey(t) {
  if (t.invulnT > 0) return false;
  t.hearts -= 1;
  t.invulnT = CFG.INVULN_MS / 1000;
  t.x -= 60; // knockback away from the danger
  return true;
}
