// Gobble Dash — main: the game loop, states and scoring.
// States: title -> play -> caught | escaped, with pause and restart.
// ?shot=title|play|kitchen|caught|escaped&seed=N renders a fixed scene
// for screenshots: real gameplay state, frozen mid-frame.
import { CFG, STAGES, mulberry32, clamp } from './config.js';
import { input, keys, initInput, endFrameInput } from './input.js';
import { sfx, ensureAudio, startMusic, stopMusic, toggleMute, isMuted } from './audio.js';
import { makeWorld, resetWorld, updateWorld, stageIndexFor, hideSpotAt, distOf, OBSTACLE_DEFS, PX_PER_M } from './world.js';
import { makeFarmer, resetFarmer, updateFarmer, farmerReach, FARMER } from './farmer.js';
import { makeTurkey, resetTurkey, updateTurkey, turkeyHits, hurtTurkey, addPopup } from './turkey.js';
import { drawBackground, drawHide, drawCorn, drawObstacle, drawTurkey, drawFarmer, drawHUD, drawTitle, drawEnd, drawPaused, drawStageCard } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const S = {
  state: 'title', // title | play | caught | escaped | paused
  prevState: 'play',
  time: 0,
  runTime: 0,
  score: 0,
  corn: 0,
  dist: 0,
  best: 0,
  stageCardT: 0,
  stageIdx: 0,
  camX: 0,
  shakeT: 0,
  turkey: makeTurkey(),
  farmer: makeFarmer(),
  world: makeWorld(seed),
  rng: mulberry32(seed),
  endStats: null,
};

try { S.best = parseInt(localStorage.getItem('gobble-dash-best') || '0', 10) || 0; } catch (e) { S.best = 0; }
function saveBest() { try { localStorage.setItem('gobble-dash-best', String(S.best)); } catch (e) { /* hosted sites may block storage */ } }

function startRun(startDistM) {
  S.rng = mulberry32(seed + Math.floor(Math.random() * 100000));
  S.state = 'play';
  S.runTime = 0;
  S.score = 0; S.corn = 0;
  S.dist = startDistM || 0;
  S.stageIdx = stageIndexFor(S.dist);
  S.stageCardT = 0;
  resetWorld(S.world, S.rng, S.dist);
  resetTurkey(S.turkey, S.dist * PX_PER_M + 320);
  resetFarmer(S.farmer, S.turkey.x);
  S.camX = Math.max(0, S.turkey.x - 380);
  ensureAudio(); startMusic();
}

// --- fixed screenshot scenes -------------------------------------------------
function setupShot() {
  if (!shot) return;
  if (shot === 'title') { S.state = 'title'; return; }
  if (shot === 'play' || shot === 'kitchen') {
    const d = shot === 'kitchen' ? 1350 : 320;
    startRun(d);
    // Freeze a lively mid-run moment: turkey sprinting, farmer close behind,
    // a fence ahead and corn in the air.
    S.turkey.x = d * PX_PER_M + 480;
    S.turkey.sprinting = true;
    S.turkey.runPhase = 2.4;
    S.farmer.x = S.turkey.x - 190;
    S.farmer.state = FARMER.CHASE;
    S.farmer.walkPhase = 1.2;
    S.score = shot === 'kitchen' ? 2140 : 860;
    S.corn = shot === 'kitchen' ? 14 : 6;
    S.dist = d + 12;
    S.camX = S.turkey.x - 420;
    // A fence right ahead and corn above it, placed by hand for the shot.
    S.world.obstacles.push({ x: S.turkey.x + 330, kind: shot === 'kitchen' ? 'oven' : 'fence', w: 46, h: 74, t: 1.4, hit: false, passed: false, vx: 0 });
    S.world.corns.push({ x: S.turkey.x + 330, y: CFG.GROUND_Y - 190, gold: false, taken: false, bob: 0 });
    S.world.corns.push({ x: S.turkey.x + 150, y: CFG.GROUND_Y - 70, gold: true, taken: false, bob: 2 });
    S.farmer.x = S.turkey.x - 190;
    S.frozen = true; // render one frame, never advance the loop
    return;
  }
  if (shot === 'caught' || shot === 'escaped') {
    startRun(shot === 'escaped' ? 1800 : 640);
    S.state = shot;
    S.score = shot === 'escaped' ? 3420 : 1240;
    S.corn = shot === 'escaped' ? 23 : 9;
    S.dist = shot === 'escaped' ? 1800 : 640;
    S.runTime = shot === 'escaped' ? 168 : 74;
    S.endStats = endStats();
    S.frozen = true;
    return;
  }
}

function endStats() {
  const m = Math.floor(S.runTime / 60), s = Math.floor(S.runTime % 60);
  return { score: Math.floor(S.score), dist: S.dist, corn: S.corn, best: Math.max(S.best, Math.floor(S.score)), time: 'Time  ' + m + ':' + String(s).padStart(2, '0') };
}

function endRun(kind) {
  S.state = kind;
  S.score = Math.floor(S.score);
  S.endStats = endStats();
  if (S.score > S.best) { S.best = S.score; saveBest(); S.endStats.best = S.best; }
  stopMusic();
  if (kind === 'escaped') sfx.escape(); else sfx.caught();
}

// --- collisions ----------------------------------------------------------------
function obstacleBox(o) {
  // Fair hitboxes: narrower and shorter than the drawing, so a jump that
  // looks like it clears the obstacle does clear it. The turkey's feet
  // only need to beat the top of the hitbox, not the top of the art.
  if (o.kind === 'mud') return { x0: o.x + 6, x1: o.x + o.w - 6, y0: CFG.GROUND_Y - 12, y1: CFG.GROUND_Y };
  const h = o.h * 0.7;
  if (o.kind === 'oven') return { x0: o.x + 10, x1: o.x + o.w - 10, y0: CFG.GROUND_Y - h, y1: CFG.GROUND_Y };
  if (o.kind === 'knife') {
    const drop = Math.max(0, Math.sin(o.t * 1.8)) * 46;
    return { x0: o.x + 6, x1: o.x + o.w - 6, y0: CFG.GROUND_Y - h - 40 + drop, y1: CFG.GROUND_Y };
  }
  return { x0: o.x + 10, x1: o.x + o.w - 10, y0: CFG.GROUND_Y - h, y1: CFG.GROUND_Y };
}

function checkCollisions(dt) {
  const t = S.turkey;
  // Corn pickups.
  for (const c of S.world.corns) {
    if (c.taken) continue;
    const dx = c.x - t.x, dy = c.y - (t.y - 40);
    if (Math.abs(dx) < 52 && Math.abs(dy) < 56) {
      c.taken = true;
      S.corn += 1;
      S.score += c.gold ? 150 : 50;
      addPopup(t, c.gold ? '+150 GOLD CORN!' : '+50', c.gold ? '#ffb703' : '#ffd23f');
      if (c.gold) sfx.gold(); else sfx.pickup();
    }
  }
  // Hazards.
  for (const o of S.world.obstacles) {
    if (o.passed || o.hit) continue;
    const box = obstacleBox(o);
    // Platform landing: a turkey falling onto a fence, hay bale, crate, pot
    // or barrel perches on top of it instead of taking a hit — a mistimed
    // jump costs momentum, not a heart. Ovens and knives still hurt.
    const landable = o.kind !== 'oven' && o.kind !== 'knife' && o.kind !== 'mud';
    if (landable && t.vy > 0) {
      const prevFeet = t.y - t.vy * dt;
      const tx0 = t.x - CFG.TURKEY_W / 2 + 8, tx1 = t.x + CFG.TURKEY_W / 2 - 8;
      if (tx0 < box.x1 && tx1 > box.x0 && prevFeet <= box.y0 + 6 && t.y >= box.y0) {
        t.y = box.y0; t.vy = 0; t.onGround = true;
        t.support = o; t.supportBox = box;
        o.passed = true;
        S.score += 20;
        continue;
      }
    }
    if (turkeyHits(t, box)) {
      if (o.kind === 'mud') {
        // Mud only slows: a fair stumble, not a heart.
        t.x -= 26;
        if (!o.hit) { o.hit = true; addPopup(t, 'MUD! Slow...', '#c9a87c'); }
        continue;
      }
      o.hit = true;
      if (hurtTurkey(t)) {
        S.shakeT = 0.25;
        addPopup(t, 'OUCH! -1 ♥', '#e63946');
        sfx.hurt();
        if (t.hearts <= 0) { endRun('caught'); return; }
      }
    }
    // Passing an obstacle cleanly is worth points.
    if (!o.passed && o.x + o.w < t.x - CFG.TURKEY_W / 2) {
      o.passed = true;
      S.score += 20;
    }
  }
  // The farmer's catch.
  const r = farmerReach(S.farmer);
  const tBox = { x0: t.x - CFG.TURKEY_W / 2 + 8, x1: t.x + CFG.TURKEY_W / 2 - 8, y0: t.y - CFG.TURKEY_H, y1: t.y };
  if (!t.hidden && tBox.x0 < r.x1 && tBox.x1 > r.x0 && tBox.y0 < r.y1 && tBox.y1 > r.y0) {
    if (hurtTurkey(t)) {
      S.shakeT = 0.3;
      addPopup(t, 'CAUGHT! -1 ♥', '#e63946');
      sfx.hurt();
      S.farmer.x = t.x - 380;
      S.farmer.state = FARMER.STUNNED; S.farmer.stateT = 0;
      if (t.hearts <= 0) { endRun('caught'); return; }
    }
  }
}

// --- per-frame update ----------------------------------------------------------
function update(dt) {
  S.time += dt;
  if (S.state === 'title') {
    if (keys.enter || input.clicked) { sfx.click(); startRun(0); }
    return;
  }
  if (S.state === 'caught' || S.state === 'escaped') {
    if (keys.restart || keys.enter || input.clicked) { sfx.click(); startRun(0); }
    return;
  }
  if (S.state === 'paused') {
    if (keys.pause || keys.enter) S.state = S.prevState;
    return;
  }
  // play
  if (keys.pause) { S.prevState = 'play'; S.state = 'paused'; return; }
  if (keys.mute) { const m = toggleMute(); addPopup(S.turkey, m ? 'Sound off' : 'Sound on', '#fff3d6'); }
  if (keys.restart) { startRun(0); return; }

  S.runTime += dt;
  const t = S.turkey;
  const stageIdx = stageIndexFor(S.dist);
  if (stageIdx !== S.stageIdx) {
    S.stageIdx = stageIdx;
    S.stageCardT = 2.2;
    sfx.stage();
    addPopup(t, STAGES[stageIdx].name + '!', '#ffe9a8');
  }
  if (S.stageCardT > 0) S.stageCardT -= dt;

  const ev = updateTurkey(t, { ...input, down: input.down && !!hideSpotAt(S.world, t.x) }, dt, stageIdx);
  if (ev === 'jumped') { sfx.jump(); if (Math.random() < 0.25) sfx.gobble(); }
  if (ev === 'hid') { sfx.hide(); addPopup(t, 'HIDDEN!', '#b7e4a0'); }
  if (ev === 'emerged') addPopup(t, 'Sneaky...', '#fff3d6');

  // The turkey must keep moving forward or the farmer closes in.
  S.dist = distOf(t.x);
  S.score += dt * 10 * (t.sprinting ? 1.5 : 1);

  // Hiding only works inside a bush or crate.
  const spot = hideSpotAt(S.world, t.x);
  if (t.hidden && !spot) { t.hidden = false; }

  updateWorld(S.world, S.camX, S.dist, dt);
  const fEvents = updateFarmer(S.farmer, t, dt, S.rng, stageIdx, (e) => {
    if (e === 'spotted') { sfx.spotted(); addPopup(t, 'SPOTTED!', '#e63946'); }
    if (e === 'trip') { sfx.trip(); addPopup(t, 'He tripped! RUN!', '#80b918'); }
  });
  void fEvents;

  checkCollisions(dt);
  if (S.state !== 'play') return;

  // Camera follows the turkey, never scrolling back past the start.
  const targetCam = clamp(t.x - 420, 0, Infinity);
  S.camX = Math.max(S.camX, targetCam - 30);
  S.camX = Math.min(S.camX, targetCam);
  if (S.shakeT > 0) S.shakeT -= dt;

  // Freedom: the kitchen door at 1800 m.
  if (S.dist >= CFG.ESCAPE_DIST) endRun('escaped');
}

// --- draw ----------------------------------------------------------------------
function draw() {
  const stageIdx = S.stageIdx;
  ctx.save();
  if (S.shakeT > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8);
  drawBackground(ctx, stageIdx, S.camX, S.time);

  if (S.state === 'title') {
    // A quiet farm behind the title: turkey idling, farmer napping far away.
    drawTurkey(ctx, { ...S.turkey, x: 190, y: CFG.GROUND_Y, runPhase: 0, onGround: true, hidden: false, invulnT: 0, sprinting: false }, 0);
    drawTitle(ctx, S.best);
    ctx.restore();
    return;
  }

  for (const h of S.world.hides) drawHide(ctx, h, S.camX);
  for (const c of S.world.corns) if (!c.taken) drawCorn(ctx, c, S.camX, S.time);
  for (const o of S.world.obstacles) drawObstacle(ctx, o, S.camX);
  drawFarmer(ctx, S.farmer, S.camX, S.time);
  drawTurkey(ctx, S.turkey, S.camX);

  const gapM = Math.max(0, (S.turkey.x - S.farmer.x) / PX_PER_M);
  drawHUD(ctx, {
    score: Math.floor(S.score),
    dist: S.dist,
    hearts: S.turkey.hearts,
    stamina: S.turkey.stamina,
    stageName: STAGES[stageIdx].name,
    stageSub: STAGES[stageIdx].sub,
    gapM,
    nearHide: !!hideSpotAt(S.world, S.turkey.x),
    hidden: S.turkey.hidden,
    popups: S.turkey.popups.map((p) => ({ ...p, x: p.x - S.camX })),
  });

  if (S.stageCardT > 0 && S.state === 'play') drawStageCard(ctx, stageIdx);
  if (S.state === 'paused') drawPaused(ctx);
  if ((S.state === 'caught' || S.state === 'escaped') && S.endStats) drawEnd(ctx, S.state, S.endStats);
  ctx.restore();
}

// --- boot ----------------------------------------------------------------------
initInput(canvas, () => { ensureAudio(); });
// Debug hook: ?debug exposes the live game state for automated play-tests.
if (params.get('debug')) window.__gobble = S;
setupShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!S.frozen) update(dt);
  draw();
  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
