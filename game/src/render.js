// Gobble Dash — render: every picture in the game, drawn with canvas
// primitives. One coherent autumn palette, comic timing in the poses:
// the turkey leans into the run, the farmer flails when he trips.
import { CFG, PAL, STAGES } from './config.js';
import { OBSTACLE_DEFS, PX_PER_M } from './world.js';
import { FARMER } from './farmer.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }

// --- background ------------------------------------------------------------
export function drawBackground(c, stageIdx, camX, t) {
  const st = STAGES[stageIdx];
  const g = c.createLinearGradient(0, 0, 0, CFG.H);
  g.addColorStop(0, st.skyTop); g.addColorStop(0.55, st.skyMid); g.addColorStop(1, st.skyBot);
  c.fillStyle = g; c.fillRect(0, 0, CFG.W, CFG.H);

  // Sun + drifting clouds.
  c.fillStyle = PAL.sun;
  circle(c, 1050 - (camX * 0.02 % 200), 110, 52);
  c.fillStyle = 'rgba(255,244,214,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 - camX * 0.06 + t * 8) % 1500 + 1500) % 1500 - 100;
    const cy = 90 + i * 42;
    ellipse(c, cx, cy, 70, 22); ellipse(c, cx + 44, cy + 8, 52, 18); ellipse(c, cx - 46, cy + 10, 46, 16);
  }

  if (stageIdx < 2) {
    // Rolling hills, a red barn and autumn trees in the farmyard and barn.
    c.fillStyle = PAL.hillFar;
    c.beginPath(); c.moveTo(0, 560);
    for (let x = 0; x <= CFG.W; x += 80) c.lineTo(x, 540 - Math.sin((x + camX * 0.3) * 0.006) * 42);
    c.lineTo(CFG.W, CFG.H); c.lineTo(0, CFG.H); c.fill();
    // Barn, parallax-slow.
    const bx = 900 - ((camX * 0.25) % 2400);
    c.fillStyle = PAL.barn; c.fillRect(bx, 420, 220, 190);
    c.fillStyle = PAL.barnRoof;
    c.beginPath(); c.moveTo(bx - 18, 424); c.lineTo(bx + 110, 340); c.lineTo(bx + 238, 424); c.closePath(); c.fill();
    c.fillStyle = '#fff3d6'; c.fillRect(bx + 88, 500, 44, 110);
    c.strokeStyle = '#fff3d6'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(bx + 88, 500); c.lineTo(bx + 132, 610); c.moveTo(bx + 132, 500); c.lineTo(bx + 88, 610); c.stroke();
    // Autumn trees.
    for (let i = 0; i < 5; i++) {
      const tx = ((i * 430 - camX * 0.45) % 1600 + 1600) % 1600 - 120;
      c.fillStyle = '#6b4423'; c.fillRect(tx - 6, 520, 12, 100);
      c.fillStyle = i % 2 ? PAL.leaf : PAL.leaf2;
      circle(c, tx, 500, 46); circle(c, tx - 34, 522, 32); circle(c, tx + 34, 522, 32);
    }
  } else {
    // Kitchen: tiled wall, a window with the farm outside, hanging pans.
    c.fillStyle = PAL.kitchenWall; c.fillRect(0, 0, CFG.W, CFG.GROUND_Y);
    c.strokeStyle = 'rgba(120,90,60,0.25)'; c.lineWidth = 2;
    for (let y = 40; y < CFG.GROUND_Y; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(CFG.W, y); c.stroke(); }
    for (let x = 0; x < CFG.W; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, CFG.GROUND_Y); c.stroke(); }
    c.fillStyle = '#bfe3f0'; rr(c, 120, 90, 220, 180, 10); c.fill();
    c.fillStyle = PAL.leaf; ellipse(c, 180, 250, 90, 22); ellipse(c, 280, 252, 70, 18);
    c.fillStyle = '#ffe9a8'; circle(c, 300, 130, 26);
    c.strokeStyle = '#5a4632'; c.lineWidth = 5; rr(c, 120, 90, 220, 180, 10); c.stroke();
    // Hanging pots and pans.
    for (let i = 0; i < 4; i++) {
      const px = 560 + i * 170;
      c.strokeStyle = '#4a4a52'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 70); c.stroke();
      c.fillStyle = i % 2 ? '#8a8f96' : '#b08954';
      circle(c, px, 108, 34); c.fillStyle = '#3a3a40'; circle(c, px, 108, 20);
    }
  }

  // Ground.
  c.fillStyle = st.ground; c.fillRect(0, CFG.GROUND_Y, CFG.W, CFG.H - CFG.GROUND_Y);
  c.fillStyle = st.groundTop; c.fillRect(0, CFG.GROUND_Y, CFG.W, 14);
  c.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 12; i++) {
    const gx = ((i * 173 - camX * 1) % 1400 + 1400) % 1400 - 60;
    ellipse(c, gx, CFG.GROUND_Y + 46 + (i % 3) * 42, 26, 7);
  }
}

// --- entities ---------------------------------------------------------------
export function drawHide(c, h, camX) {
  const x = h.x - camX;
  if (h.kind === 'bush') {
    c.fillStyle = PAL.leaf;
    circle(c, x + 30, CFG.GROUND_Y - 34, 34); circle(c, x + 65, CFG.GROUND_Y - 48, 42); circle(c, x + 100, CFG.GROUND_Y - 32, 34);
    c.fillStyle = PAL.leaf2;
    circle(c, x + 48, CFG.GROUND_Y - 58, 16); circle(c, x + 86, CFG.GROUND_Y - 62, 14);
  } else {
    c.fillStyle = '#9a6b3f'; rr(c, x + 8, CFG.GROUND_Y - 96, 114, 96, 6); c.fill();
    c.strokeStyle = '#6b4423'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 8, CFG.GROUND_Y - 64); c.lineTo(x + 122, CFG.GROUND_Y - 64); c.moveTo(x + 8, CFG.GROUND_Y - 32); c.lineTo(x + 122, CFG.GROUND_Y - 32); c.stroke();
  }
}

export function drawCorn(c, corn, camX, t) {
  const x = corn.x - camX;
  const bobY = corn.y + Math.sin(t * 3 + corn.bob) * 5;
  c.save(); c.translate(x, bobY); c.rotate(Math.sin(t * 2 + corn.bob) * 0.2);
  c.fillStyle = corn.gold ? PAL.cornGold : PAL.corn;
  c.beginPath(); c.ellipse(0, 0, 13, 20, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = corn.gold ? '#c77d02' : '#c79a12'; c.lineWidth = 2;
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 6, -16); c.lineTo(i * 6, 16); c.stroke(); }
  c.fillStyle = '#5c8a3a';
  c.beginPath(); c.moveTo(0, -20); c.lineTo(-9, -34); c.lineTo(2, -24); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0, -20); c.lineTo(10, -34); c.lineTo(-2, -24); c.closePath(); c.fill();
  c.restore();
}

export function drawObstacle(c, o, camX) {
  const x = o.x - camX;
  const top = CFG.GROUND_Y - o.h;
  switch (o.kind) {
    case 'fence': {
      c.fillStyle = PAL.fence;
      c.fillRect(x, top, 8, o.h); c.fillRect(x + o.w - 8, top, 8, o.h);
      c.fillRect(x - 4, top + 12, o.w + 8, 10); c.fillRect(x - 4, top + 42, o.w + 8, 10);
      break;
    }
    case 'hay': {
      c.fillStyle = PAL.hay; ellipse(c, x + o.w / 2, CFG.GROUND_Y - 26, 52, 34);
      c.strokeStyle = '#b89a3e'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(x + o.w / 2, CFG.GROUND_Y - 26, 36, 22, 0, 0, Math.PI * 2); c.stroke();
      break;
    }
    case 'mud': {
      c.fillStyle = '#5d3a1a'; ellipse(c, x + o.w / 2, CFG.GROUND_Y - 4, o.w / 2, 10);
      c.fillStyle = '#7a5230'; ellipse(c, x + o.w / 2 - 20, CFG.GROUND_Y - 6, 18, 5);
      break;
    }
    case 'crate': {
      c.fillStyle = '#9a6b3f'; rr(c, x, top, o.w, o.h, 4); c.fill();
      c.strokeStyle = '#6b4423'; c.lineWidth = 4; rr(c, x, top, o.w, o.h, 4); c.stroke();
      c.beginPath(); c.moveTo(x, top); c.lineTo(x + o.w, CFG.GROUND_Y); c.moveTo(x + o.w, top); c.lineTo(x, CFG.GROUND_Y); c.stroke();
      break;
    }
    case 'pitchfork': {
      c.strokeStyle = '#8a6a42'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(x + o.w / 2, CFG.GROUND_Y); c.lineTo(x + o.w / 2, top + 26); c.stroke();
      c.strokeStyle = '#c9ced3'; c.lineWidth = 4;
      for (const dx of [-12, 0, 12]) { c.beginPath(); c.moveTo(x + o.w / 2 + dx, top + 28); c.lineTo(x + o.w / 2 + dx, top); c.stroke(); }
      break;
    }
    case 'barrel': {
      c.save(); c.translate(x + o.w / 2, CFG.GROUND_Y - o.h / 2); c.rotate(o.t * 3);
      c.fillStyle = '#7a4a22'; ellipse(c, 0, 0, 36, 36);
      c.strokeStyle = '#4a2c12'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 36, 36, 0, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(0, 0, 20, 20, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
      break;
    }
    case 'oven': {
      c.fillStyle = PAL.oven; rr(c, x, top, o.w, o.h, 8); c.fill();
      c.fillStyle = '#22222a'; rr(c, x + 14, top + 18, o.w - 28, 56, 4); c.fill();
      const flare = 0.6 + Math.sin(o.t * 9) * 0.4;
      c.fillStyle = `rgba(255,${Math.floor(120 + 80 * flare)},30,${0.55 + 0.35 * flare})`;
      c.beginPath(); c.moveTo(x + 24, top + 66); c.quadraticCurveTo(x + 40, top + 10, x + 60, top + 66); c.quadraticCurveTo(x + 80, top + 22, x + 96, top + 66); c.closePath(); c.fill();
      c.fillStyle = '#dfe3e6'; c.fillRect(x + 14, top + 88, o.w - 28, 8);
      break;
    }
    case 'knife': {
      const drop = Math.max(0, Math.sin(o.t * 1.8)) * 46;
      c.fillStyle = '#3a3a40'; c.fillRect(x + o.w / 2 - 3, top - 40, 6, 60 + drop);
      c.fillStyle = PAL.knife;
      c.beginPath(); c.moveTo(x + 2, top + drop); c.lineTo(x + o.w - 2, top + drop); c.lineTo(x + o.w / 2 + 4, top + 92 + drop); c.lineTo(x + o.w / 2 - 4, top + 92 + drop); c.closePath(); c.fill();
      c.fillStyle = '#2e2a26'; c.fillRect(x + o.w / 2 - 7, top - 12 + drop, 14, 22);
      break;
    }
    case 'pot': {
      c.fillStyle = '#5a5f6a'; rr(c, x, top + 18, o.w, o.h - 18, 10); c.fill();
      c.fillStyle = '#3a3d44'; rr(c, x - 6, top + 10, o.w + 12, 16, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 3; i++) {
        const sx = x + 20 + i * 28 + Math.sin(o.t * 2 + i) * 6;
        c.beginPath(); c.ellipse(sx, top - 8 - (o.t * 12 + i * 18) % 40, 9, 16, 0, 0, Math.PI * 2); c.fill();
      }
      break;
    }
  }
}

// --- the turkey ---------------------------------------------------------------
export function drawTurkey(c, t, camX) {
  const x = t.x - camX;
  const y = t.y;
  const legSwing = t.onGround && !t.hidden ? Math.sin(t.runPhase) * 10 : 0;
  c.save();
  c.translate(x, y);
  if (t.invulnT > 0 && Math.floor(t.invulnT * 12) % 2 === 0) c.globalAlpha = 0.35;
  if (t.hidden) c.globalAlpha = 0.25; // tucked into the bush, barely visible
  const lean = t.sprinting ? 0.22 : 0.1;
  c.rotate(lean * t.facing);
  // Tail fan.
  c.fillStyle = PAL.turkeyTail;
  for (let i = -2; i <= 2; i++) {
    c.save(); c.rotate(i * 0.32);
    c.beginPath(); c.ellipse(-30, -58, 9, 30, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // Legs.
  c.strokeStyle = '#e9a13b'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, -16); c.lineTo(-8 + legSwing, 0); c.moveTo(8, -16); c.lineTo(8 - legSwing, 0); c.stroke();
  // Body.
  c.fillStyle = PAL.turkeyBody; ellipse(c, 0, -42, 34, 30);
  // Wing.
  c.fillStyle = PAL.turkeyWing;
  c.beginPath(); c.ellipse(-6, -42, 20, 15, -0.5, 0, Math.PI * 2); c.fill();
  // Head + beak + wattle + eye.
  c.fillStyle = PAL.turkeyHead; circle(c, 26, -72, 15);
  c.fillStyle = PAL.turkeyBeak;
  c.beginPath(); c.moveTo(38, -74); c.lineTo(52, -69); c.lineTo(38, -64); c.closePath(); c.fill();
  c.fillStyle = PAL.turkeyWattle;
  c.beginPath(); c.ellipse(36, -60, 5, 9, 0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1d1d1d'; circle(c, 30, -76, 3);
  c.fillStyle = '#fff'; circle(c, 31, -77, 1.2);
  c.restore();
}

// --- the farmer ---------------------------------------------------------------
export function drawFarmer(c, f, camX, t) {
  const x = f.x - camX;
  const y = f.y;
  const legSwing = Math.sin(f.walkPhase) * 12;
  const stunned = f.state === FARMER.STUNNED;
  c.save();
  c.translate(x, y);
  if (stunned) c.rotate(0.5 * f.dir);
  // Legs (overalls).
  c.strokeStyle = PAL.farmerOveralls; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-10, -52); c.lineTo(-10 + legSwing, 0); c.moveTo(10, -52); c.lineTo(10 - legSwing, 0); c.stroke();
  // Body: shirt + overalls.
  c.fillStyle = PAL.farmerShirt; rr(c, -26, -108, 52, 58, 10); c.fill();
  c.fillStyle = PAL.farmerOveralls; rr(c, -24, -72, 48, 26, 6); c.fill();
  // Arms: one holds the pitchfork, the other reaches for the turkey.
  c.strokeStyle = PAL.farmerShirt; c.lineWidth = 8;
  const reach = f.state === FARMER.CHASE ? 26 : 8;
  c.beginPath(); c.moveTo(20, -96); c.lineTo(20 + reach, -72); c.stroke();
  c.beginPath(); c.moveTo(-20, -96); c.lineTo(-34, -70); c.stroke();
  // Pitchfork.
  c.save(); c.translate(-36, -70); c.rotate(0.25);
  c.strokeStyle = '#8a6a42'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -64); c.stroke();
  c.strokeStyle = '#c9ced3'; c.lineWidth = 3;
  for (const dx of [-8, 0, 8]) { c.beginPath(); c.moveTo(dx, -64); c.lineTo(dx, -84); c.stroke(); }
  c.restore();
  // Head + hat + moustache.
  c.fillStyle = PAL.farmerSkin; circle(c, 0, -122, 17);
  c.fillStyle = '#e8e8e8';
  c.beginPath(); c.ellipse(0, -112, 14, 5, 0, 0, Math.PI); c.fill();
  c.fillStyle = '#1d1d1d';
  circle(c, f.dir * 6 - 5, -126, 2.5); circle(c, f.dir * 6 + 5, -126, 2.5);
  if (stunned) {
    c.strokeStyle = '#1d1d1d'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-12, -132); c.lineTo(-4, -126); c.moveTo(-4, -132); c.lineTo(-12, -126); c.stroke();
    c.beginPath(); c.moveTo(4, -132); c.lineTo(12, -126); c.moveTo(12, -132); c.lineTo(4, -126); c.stroke();
  }
  c.fillStyle = PAL.farmerHat;
  c.beginPath(); c.ellipse(0, -134, 30, 7, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(-16, -158, 32, 26);
  c.restore();
}

// --- HUD and screens ----------------------------------------------------------
export function drawHUD(c, s) {
  c.fillStyle = PAL.hudBg; rr(c, 16, 14, 560, 86, 12); c.fill();
  c.fillStyle = PAL.hudText;
  c.font = 'bold 26px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText('SCORE  ' + s.score, 34, 48);
  c.font = '20px system-ui, sans-serif';
  c.fillText('DIST  ' + Math.floor(s.dist) + ' m / 1800 m', 34, 80);
  // Hearts.
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < s.hearts ? '#e63946' : 'rgba(255,255,255,0.25)';
    const hx = 600 + i * 36, hy = 52;
    c.beginPath(); c.moveTo(hx, hy + 10);
    c.bezierCurveTo(hx - 14, hy - 4, hx - 8, hy - 16, hx, hy - 7);
    c.bezierCurveTo(hx + 8, hy - 16, hx + 14, hy - 4, hx, hy + 10);
    c.fill();
  }
  // Stage chip + stamina.
  c.fillStyle = PAL.hudBg; rr(c, CFG.W - 316, 14, 300, 86, 12); c.fill();
  c.fillStyle = PAL.hudText; c.font = 'bold 22px system-ui, sans-serif'; c.textAlign = 'right';
  c.fillText(s.stageName, CFG.W - 34, 46);
  c.font = '16px system-ui, sans-serif'; c.fillStyle = '#ffd9a0';
  c.fillText(s.stageSub, CFG.W - 34, 72);
  c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, CFG.W - 296, 82, 260, 8, 4); c.fill();
  c.fillStyle = s.stamina > 25 ? '#80b918' : '#e63946';
  rr(c, CFG.W - 296, 82, 260 * (s.stamina / 100), 8, 4); c.fill();
  c.textAlign = 'left';
  // Farmer gap meter: how close is he?
  const gap = Math.max(0, Math.min(1, s.gapM / 30));
  c.fillStyle = PAL.hudBg; rr(c, 16, CFG.H - 46, 300, 30, 8); c.fill();
  c.fillStyle = '#ffd23f'; c.font = 'bold 15px system-ui, sans-serif';
  c.fillText('FARMER  ' + (s.gapM < 4 ? 'RIGHT BEHIND YOU!' : Math.floor(s.gapM) + ' m back'), 28, CFG.H - 25);
  c.fillStyle = s.gapM < 6 ? '#e63946' : '#80b918';
  rr(c, 210, CFG.H - 38, 70 * (1 - gap), 12, 4); c.fill();
  // Hide hint.
  if (s.nearHide && !s.hidden) {
    c.fillStyle = '#fff3d6'; c.font = 'bold 18px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('▼  Press DOWN to hide!  ▼', CFG.W / 2, CFG.H - 120);
    c.textAlign = 'left';
  }
  // Popups (floating score text).
  c.textAlign = 'center';
  for (const p of s.popups) {
    const a = 1 - p.t / p.life;
    c.globalAlpha = a;
    c.fillStyle = p.color; c.font = 'bold 22px system-ui, sans-serif';
    c.fillText(p.text, p.x, p.y - p.t * 46);
  }
  c.globalAlpha = 1; c.textAlign = 'left';
}

export function drawTitle(c, best) {
  c.fillStyle = 'rgba(40,22,8,0.45)'; c.fillRect(0, 0, CFG.W, CFG.H);
  c.textAlign = 'center';
  c.fillStyle = '#ffe9a8'; c.font = 'bold 92px system-ui, sans-serif';
  c.fillText('GOBBLE DASH', CFG.W / 2, 210);
  c.fillStyle = '#fff3d6'; c.font = 'bold 34px system-ui, sans-serif';
  c.fillText('The Great Thanksgiving Escape', CFG.W / 2, 268);
  c.font = '22px system-ui, sans-serif'; c.fillStyle = '#ffd9a0';
  c.fillText('The farmer wants you for dinner. Run from the farmyard to the kitchen door —', CFG.W / 2, 330);
  c.fillText('and out the back before the oven gets you.', CFG.W / 2, 362);
  c.fillStyle = PAL.hudBg; rr(c, CFG.W / 2 - 330, 400, 660, 150, 14); c.fill();
  c.fillStyle = '#fff3d6'; c.font = '20px system-ui, sans-serif';
  c.fillText('← → / A D  move      SPACE / click  jump      ↓ / S  hide in bushes', CFG.W / 2, 442);
  c.fillText('SHIFT / hold mouse  sprint      P  pause      M  sound', CFG.W / 2, 478);
  c.fillText('Dodge fences, ovens and carving knives. Grab corn. Don\'t get caught!', CFG.W / 2, 514);
  c.fillStyle = '#80b918'; rr(c, CFG.W / 2 - 150, 580, 300, 64, 12); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 30px system-ui, sans-serif';
  c.fillText('▶  START THE RUN', CFG.W / 2, 622);
  if (best > 0) {
    c.fillStyle = '#ffd23f'; c.font = 'bold 22px system-ui, sans-serif';
    c.fillText('Best score: ' + best, CFG.W / 2, 690);
  }
  c.textAlign = 'left';
}

export function drawEnd(c, kind, stats) {
  c.fillStyle = kind === 'escaped' ? 'rgba(20,60,20,0.55)' : 'rgba(60,10,10,0.55)';
  c.fillRect(0, 0, CFG.W, CFG.H);
  c.textAlign = 'center';
  if (kind === 'escaped') {
    c.fillStyle = '#b7e4a0'; c.font = 'bold 88px system-ui, sans-serif';
    c.fillText('ESCAPED!', CFG.W / 2, 230);
    c.fillStyle = '#fff3d6'; c.font = '30px system-ui, sans-serif';
    c.fillText('The turkey slipped out the kitchen door and into the woods.', CFG.W / 2, 292);
    c.fillText('No Thanksgiving dinner tonight. Gobble gobble!', CFG.W / 2, 332);
  } else {
    c.fillStyle = '#ff8fa3'; c.font = 'bold 88px system-ui, sans-serif';
    c.fillText('CAUGHT!', CFG.W / 2, 230);
    c.fillStyle = '#fff3d6'; c.font = '30px system-ui, sans-serif';
    c.fillText('The farmer got you — but the turkey lives to run another day.', CFG.W / 2, 292);
    c.fillText('The oven will have to wait.', CFG.W / 2, 332);
  }
  c.fillStyle = PAL.hudBg; rr(c, CFG.W / 2 - 280, 380, 560, 150, 14); c.fill();
  c.fillStyle = '#fff3d6'; c.font = 'bold 26px system-ui, sans-serif';
  c.fillText('SCORE  ' + stats.score, CFG.W / 2, 428);
  c.font = '22px system-ui, sans-serif';
  c.fillText('Distance  ' + Math.floor(stats.dist) + ' m      Corn  ' + stats.corn + '      Best  ' + stats.best, CFG.W / 2, 470);
  c.fillText(stats.time, CFG.W / 2, 506);
  c.fillStyle = '#80b918'; rr(c, CFG.W / 2 - 150, 566, 300, 64, 12); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 28px system-ui, sans-serif';
  c.fillText('↻  RUN AGAIN  (R)', CFG.W / 2, 608);
  c.textAlign = 'left';
}

export function drawPaused(c) {
  c.fillStyle = 'rgba(20,12,4,0.55)'; c.fillRect(0, 0, CFG.W, CFG.H);
  c.textAlign = 'center';
  c.fillStyle = '#fff3d6'; c.font = 'bold 64px system-ui, sans-serif';
  c.fillText('PAUSED', CFG.W / 2, CFG.H / 2);
  c.font = '24px system-ui, sans-serif';
  c.fillText('Press P to keep running', CFG.W / 2, CFG.H / 2 + 48);
  c.textAlign = 'left';
}

export function drawStageCard(c, stageIdx) {
  const st = STAGES[stageIdx];
  c.fillStyle = 'rgba(40,22,8,0.6)'; c.fillRect(0, 300, CFG.W, 130);
  c.textAlign = 'center';
  c.fillStyle = '#ffe9a8'; c.font = 'bold 56px system-ui, sans-serif';
  c.fillText(st.name, CFG.W / 2, 356);
  c.fillStyle = '#fff3d6'; c.font = '26px system-ui, sans-serif';
  c.fillText(st.sub, CFG.W / 2, 396);
  c.textAlign = 'left';
}
