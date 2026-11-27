// Gobble Dash — sound: everything synthesized with WebAudio, no audio files.
// The context is created lazily on the first user gesture (browser policy);
// every call is a no-op until then, so headless screenshots never break.
let ctx = null;
let muted = false;
let musicTimer = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch (e) { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* audio is garnish; never break the game */ }
}

function noiseBurst(dur, vol, when = 0, lowpass = 1200) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass;
    const g = ctx.createGain(); g.gain.value = vol || 0.1;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t0);
  } catch (e) { /* ignore */ }
}

export const sfx = {
  // The turkey's signature: three quick low blips, pitch wobbling up.
  gobble() { tone(180, 0.09, 'square', 0.10); tone(150, 0.09, 'square', 0.10, 0.08); tone(210, 0.12, 'square', 0.11, 0.16); },
  jump() { tone(300, 0.16, 'sine', 0.10, 0, 620); },
  land() { noiseBurst(0.07, 0.08, 0, 500); },
  pickup() { tone(880, 0.09, 'triangle', 0.12); tone(1318, 0.14, 'triangle', 0.12, 0.07); },
  gold() { tone(784, 0.1, 'triangle', 0.13); tone(988, 0.1, 'triangle', 0.13, 0.08); tone(1318, 0.2, 'triangle', 0.13, 0.16); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.14, 0, 90); noiseBurst(0.12, 0.10, 0, 800); },
  spotted() { tone(520, 0.1, 'square', 0.11); tone(660, 0.14, 'square', 0.11, 0.09); },
  trip() { tone(400, 0.1, 'square', 0.1, 0, 120); noiseBurst(0.18, 0.12, 0.05, 700); tone(150, 0.25, 'sine', 0.1, 0.18, 60); },
  hide() { noiseBurst(0.15, 0.06, 0, 2000); tone(500, 0.12, 'sine', 0.06, 0, 700); },
  stage() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.09)); },
  escape() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.11)); },
  caught() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.09, i * 0.22)); },
  click() { tone(700, 0.05, 'square', 0.07); },
};

// A tiny Thanksgiving jig: a looping bass-and-pluck line, very quiet.
const JIG = [262, 330, 392, 330, 440, 392, 330, 262, 294, 330, 392, 494, 440, 392, 330, 294];
export function startMusic() {
  if (!ctx || musicTimer) return;
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const f = JIG[i % JIG.length];
    tone(f, 0.22, 'triangle', 0.035);
    if (i % 4 === 0) tone(f / 2, 0.3, 'sine', 0.05);
    i++;
  }, 210);
}
export function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
