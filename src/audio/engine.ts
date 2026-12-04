/**
 * audio/engine.ts — Web Audio synthesis engine.
 *
 * Sounds generated entirely in code (no audio files).
 * Tracks: rain, wind, crackle (while candle lit), bell (session end),
 * chime (break end), ghost swell (ghost arrival).
 *
 * API:
 *   init()       — call on first user gesture (unlocks AudioContext)
 *   setMuted(b)  — master mute fade over 300ms
 *   setCrackle(b)— enable/disable crackle (candle lit)
 *   bell()       — play session completion bell
 *   chime()      — play break-end chime
 *   ghostSwell() — play ghost arrival swell
 *   setLevels(l) — update individual track levels
 */

export interface AudioLevels {
  rain: number;    // 0–1
  wind: number;
  crackle: number;
}

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let isMuted = false;
let isInit = false;

// Track nodes
let rainGain: GainNode | null = null;
let windGain: GainNode | null = null;
let crackleInterval: ReturnType<typeof setInterval> | null = null;
let crackleGain: GainNode | null = null;
let crackleLive = false;

const DEFAULT_LEVELS: AudioLevels = { rain: 0.6, wind: 0.3, crackle: 0.5 };
let levels: AudioLevels = { ...DEFAULT_LEVELS };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

/** Create a buffer of white noise */
function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len    = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data   = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Create a brown-noise buffer (integrate white noise) */
function makeBrownBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len    = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data   = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** Start a looping noise source through filters */
function startRain(ctx: AudioContext, master: GainNode) {
  const gain = ctx.createGain();
  gain.gain.value = levels.rain * 0.25;
  rainGain = gain;

  const buf    = makeNoiseBuffer(ctx, 2);
  const src    = ctx.createBufferSource();
  src.buffer   = buf;
  src.loop     = true;

  // Bandpass for rain-on-glass hiss
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2200;
  bp.Q.value = 0.6;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 800;

  // Slow LFO on gain (0.08 Hz)
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  lfo.start();

  src.connect(bp).connect(hp).connect(gain).connect(master);
  src.start();
}

function startWind(ctx: AudioContext, master: GainNode) {
  const gain = ctx.createGain();
  gain.gain.value = levels.wind * 0.18;
  windGain = gain;

  const buf  = makeBrownBuffer(ctx, 3);
  const src  = ctx.createBufferSource();
  src.buffer = buf;
  src.loop   = true;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 320;

  // LFO on filter cutoff (0.05 Hz — slow moan)
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 120;
  lfo.connect(lfoGain);
  lfoGain.connect(lp.frequency);
  lfo.start();

  src.connect(lp).connect(gain).connect(master);
  src.start();
}

/** Poisson-timed crackle bursts (avg ~6/s) */
function scheduleCrackle() {
  if (!ctx || !crackleLive || !crackleGain) return;

  const c    = ctx;
  const now  = c.currentTime;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0, now);
  gain.gain.linearRampToValueAtTime(levels.crackle * 0.4, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

  const buf = makeNoiseBuffer(c, 0.03);
  const src = c.createBufferSource();
  src.buffer = buf;

  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 3000;

  src.connect(hp).connect(gain).connect(crackleGain);
  src.start(now);

  // Schedule next crackle (exponential distribution, avg 160ms)
  const delay = -Math.log(1 - Math.random()) * 160;
  crackleInterval = setTimeout(scheduleCrackle, delay) as unknown as ReturnType<typeof setInterval>;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function init(): void {
  if (isInit) {
    // Resume if suspended
    getCtx().resume().catch(() => {});
    return;
  }
  isInit = true;

  const c = getCtx();
  masterGain = c.createGain();
  masterGain.gain.value = isMuted ? 0.0 : 1.0;
  masterGain.connect(c.destination);

  startRain(c, masterGain);
  startWind(c, masterGain);

  // Crackle gain node
  crackleGain = c.createGain();
  crackleGain.connect(masterGain);
}

export function setMuted(muted: boolean): void {
  isMuted = muted;
  if (!masterGain || !ctx) return;
  masterGain.gain.setTargetAtTime(muted ? 0.0 : 1.0, ctx.currentTime, 0.1);
}

export function setCrackle(active: boolean): void {
  if (active === crackleLive) return;
  crackleLive = active;
  if (active) {
    scheduleCrackle();
  } else {
    if (crackleInterval) {
      clearTimeout(crackleInterval as unknown as ReturnType<typeof setTimeout>);
      crackleInterval = null;
    }
  }
}

/** Session completion bell: 3 inharmonic sine partials with exponential decay */
export function bell(): void {
  if (!ctx || !masterGain) return;
  const c = ctx;
  const now = c.currentTime;
  const partials = [
    { freq: 523.25, gain: 0.5 },   // C5
    { freq: 659.25, gain: 0.3 },   // E5
    { freq: 783.99, gain: 0.2 },   // G5 (inharmonic shift)
  ];
  partials.forEach(({ freq, gain }) => {
    const osc = c.createOscillator();
    const g   = c.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain * 0.4, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    osc.connect(g).connect(masterGain!);
    osc.start(now);
    osc.stop(now + 3.6);
  });
}

/** Break-end chime: two-note rising arpeggio */
export function chime(): void {
  if (!ctx || !masterGain) return;
  const c = ctx;
  const now = c.currentTime;
  const notes = [392.0, 523.25]; // G4 → C5
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const g   = c.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const t = now + i * 0.22;
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    osc.connect(g).connect(masterGain!);
    osc.start(t);
    osc.stop(t + 2.1);
  });
}

/** Ghost arrival: low sine glide + filtered noise swell */
export function ghostSwell(): void {
  if (!ctx || !masterGain) return;
  const c   = ctx;
  const now = c.currentTime;

  // Low sine glide (descending, ghostly)
  const osc = c.createOscillator();
  const og  = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 1.5);
  og.gain.setValueAtTime(0.0, now);
  og.gain.linearRampToValueAtTime(0.18, now + 0.3);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
  osc.connect(og).connect(masterGain);
  osc.start(now);
  osc.stop(now + 1.9);

  // Noise swell
  const buf = makeNoiseBuffer(c, 2);
  const src = c.createBufferSource();
  src.buffer = buf;
  const lp  = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 600;
  const ng  = c.createGain();
  ng.gain.setValueAtTime(0.0, now);
  ng.gain.linearRampToValueAtTime(0.12, now + 0.5);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
  src.connect(lp).connect(ng).connect(masterGain);
  src.start(now);
  src.stop(now + 2.1);
}

export function setLevels(l: Partial<AudioLevels>): void {
  levels = { ...levels, ...l };
  if (rainGain && ctx)  rainGain.gain.setTargetAtTime(levels.rain * 0.25, ctx.currentTime, 0.3);
  if (windGain && ctx)  windGain.gain.setTargetAtTime(levels.wind * 0.18, ctx.currentTime, 0.3);
}
