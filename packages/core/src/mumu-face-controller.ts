/**
 * MUMU face controller: lip-sync + blink + tutor emotions, platform-neutral.
 *
 * Pure TypeScript with no timers and no rendering: callers pass the current time (ms) and draw
 * the returned frame (React Native <Image>, Web <img>/canvas, or the offline video renderer).
 * Driven by the manifest produced by scripts/mumu/mumu_sprites.py
 * (data/mumu/mumu-face-manifest.json).
 *
 * Mouth sources, in priority order:
 *   1. precomputed cues (Rhubarb Lip Sync JSON) for recorded/synthetic voice-pack clips;
 *   2. live amplitude (expo-audio sample listener / Web Audio analyser);
 *   3. word-boundary pulses (expo-speech onBoundary) for system TTS without audio access.
 * The controller never opens a microphone. `isSpeaking` lets the turn manager keep capture closed
 * while MUMU talks, so its own voice is never taken as the learner's answer.
 */

export type MumuViseme = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
export const MUMU_VISEMES: readonly MumuViseme[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X'];

export type MumuTutorState =
  | 'saludo' | 'espera' | 'escucha' | 'habla' | 'pensamiento' | 'explicacion'
  | 'correccion_amable' | 'celebracion' | 'despedida' | 'pista' | 'tu_turno' | 'no_entendi' | 'pausa';
export const MUMU_TUTOR_STATES: readonly MumuTutorState[] = [
  'saludo', 'espera', 'escucha', 'habla', 'pensamiento', 'explicacion',
  'correccion_amable', 'celebracion', 'despedida', 'pista', 'tu_turno', 'no_entendi', 'pausa',
];

/** Rhubarb Lip Sync cue (seconds), as in its JSON export `mouthCues`. */
export interface MumuMouthCue { start: number; end: number; value: MumuViseme }

export interface MumuManifestEntry { id: string; name: string; file: string; darkFile?: string; patch?: string; eyesClosed?: boolean; wink?: boolean; viseme?: MumuViseme }
export interface MumuFaceManifest {
  schema: 'voicefirst.mumu-face-manifest.v1';
  canvas: { width: number; height: number };
  anchor: { name: string; x: number; y: number };
  expressions: MumuManifestEntry[];
  mouths: MumuManifestEntry[];
  eyes: MumuManifestEntry[];
  visemes: Partial<Record<MumuViseme, string[]>>;
  blink: { frames: string[]; frameMs: number };
  tutorStates: Partial<Record<MumuTutorState, string>>;
}

/** Returns a list of problems; empty means the manifest can drive the controller. */
export function validateMumuManifest(m: MumuFaceManifest): string[] {
  const errs: string[] = [];
  if (m.schema !== 'voicefirst.mumu-face-manifest.v1') errs.push(`schema ${String(m.schema)}`);
  const ids = new Set([...m.expressions, ...m.mouths, ...m.eyes].map(e => e.id));
  if (ids.size !== m.expressions.length + m.mouths.length + m.eyes.length) errs.push('duplicate sprite ids');
  for (const v of MUMU_VISEMES) {
    const list = m.visemes[v];
    if (!list || list.length === 0) errs.push(`viseme ${v} has no mouth`);
    else for (const id of list) if (!m.mouths.some(x => x.id === id)) errs.push(`viseme ${v} -> unknown mouth ${id}`);
  }
  for (const s of MUMU_TUTOR_STATES) {
    const id = m.tutorStates[s];
    if (!id) errs.push(`tutor state ${s} unmapped`);
    else if (!m.expressions.some(x => x.id === id)) errs.push(`tutor state ${s} -> unknown expression ${id}`);
  }
  if (m.blink.frames.length === 0 || m.blink.frameMs <= 0) errs.push('blink sequence empty');
  for (const id of m.blink.frames) if (!m.eyes.some(x => x.id === id)) errs.push(`blink -> unknown eye ${id}`);
  for (const e of [...m.expressions, ...m.mouths, ...m.eyes]) {
    if (!/^sprites\/(expressions|mouths|eyes)\/[A-Z]{3}\d{2}\.png$/.test(e.file)) errs.push(`bad file path ${e.file}`);
  }
  return errs;
}

/** Binary search: viseme active at `tSec`; 'X' outside all cues. */
export function visemeAt(cues: readonly MumuMouthCue[], tSec: number): MumuViseme {
  let lo = 0, hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cues[mid]!;
    if (tSec < c.start) hi = mid - 1;
    else if (tSec >= c.end) lo = mid + 1;
    else return c.value;
  }
  return 'X';
}

/**
 * Merge cues shorter than `minHoldMs` into a neighbour so the mouth never flickers faster than
 * the display can show (one 60 Hz frame is 16.7 ms; below ~2 frames reads as noise).
 */
export function stabilizeCues(cues: readonly MumuMouthCue[], minHoldMs = 50): MumuMouthCue[] {
  const out: MumuMouthCue[] = [];
  for (const c of cues) {
    if (c.end <= c.start) continue;
    const last = out[out.length - 1];
    if (last && last.value === c.value && Math.abs(last.end - c.start) < 1e-6) { last.end = c.end; continue; }
    if ((c.end - c.start) * 1000 < minHoldMs && last) { last.end = c.end; continue; }
    out.push({ ...c });
  }
  // A short first cue is merged forward.
  if (out.length > 1 && (out[0]!.end - out[0]!.start) * 1000 < minHoldMs) {
    out[1]!.start = out[0]!.start;
    out.shift();
  }
  return out;
}

/** Amplitude → viseme with hysteresis (rms in 0..1). Used for live audio without cues. */
export class AmplitudeMouth {
  private level = 0;
  constructor(private readonly open = [0.02, 0.06, 0.12], private readonly hysteresis = 0.006) {}
  push(rms: number): MumuViseme {
    const t = this.open;
    const up = (i: number) => rms >= t[i]! + (this.level > i ? -this.hysteresis : this.hysteresis);
    let lvl = 0;
    if (up(0)) lvl = 1;
    if (up(1)) lvl = 2;
    if (up(2)) lvl = 3;
    this.level = lvl;
    return (['X', 'B', 'C', 'D'] as const)[lvl]!;
  }
}

/** Small deterministic PRNG so blinks are reproducible in tests and offline renders. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MumuFaceOptions {
  seed?: number;
  /** Blink interval range in ms (natural rate is ~15–20 per minute). */
  blinkEveryMs?: [number, number];
  /** Probability that a blink is a double blink. */
  doubleBlink?: number;
  /** Cross-fade between poses. 0 = hard cut. */
  crossFadeMs?: number;
  /** Output latency of the audio route (speaker ~0–40, wired ~0–20, Bluetooth often 150–300). */
  audioLatencyMs?: number;
  /** User preference: fewer, calmer changes (no cross-fade, open/closed mouth only, slower blinks). */
  reducedMotion?: boolean;
  minHoldMs?: number;
}

export interface MumuFrame {
  /** Full-frame sprite id to draw (EXPxx when idle, MOUxx while speaking). */
  sprite: string;
  /** Previous sprite and its opacity during a cross-fade, drawn under `sprite`. */
  fadeFrom: { sprite: string; opacity: number } | null;
  /** Eye patch (EYExx) drawn on top while speaking, for blinks; null when not needed. */
  eyes: string | null;
  viseme: MumuViseme | null;
  state: MumuTutorState;
  speaking: boolean;
}

type SpeechSource =
  | { kind: 'cues'; cues: MumuMouthCue[]; startMs: number }
  | { kind: 'amplitude'; startMs: number; viseme: MumuViseme; lastMs: number }
  | { kind: 'boundary'; startMs: number; pulses: number[] }
  | { kind: 'procedural'; startMs: number; rnd: () => number; v: MumuViseme; until: number; n: number };

export class MumuFaceController {
  private state: MumuTutorState = 'espera';
  private stateSince = 0;
  private prevSprite: string | null = null;
  private speech: SpeechSource | null = null;
  private readonly rnd: () => number;
  private nextBlinkAt: number;
  private blinkStart = -1;
  private blinkRepeat = false;
  private readonly amp = new AmplitudeMouth();
  private readonly opts: Required<MumuFaceOptions>;
  private altCounter = 0;
  private lastVisemeKey = '';
  private lastMouth = '';
  private speechCount = 0;

  constructor(private readonly manifest: MumuFaceManifest, options: MumuFaceOptions = {}) {
    const problems = validateMumuManifest(manifest);
    if (problems.length) throw new Error(`invalid MUMU manifest: ${problems.join('; ')}`);
    this.opts = {
      seed: options.seed ?? 1,
      blinkEveryMs: options.blinkEveryMs ?? (options.reducedMotion ? [5000, 9000] : [2600, 6000]),
      doubleBlink: options.doubleBlink ?? (options.reducedMotion ? 0 : 0.15),
      crossFadeMs: options.reducedMotion ? 0 : (options.crossFadeMs ?? 120),
      audioLatencyMs: options.audioLatencyMs ?? 0,
      reducedMotion: options.reducedMotion ?? false,
      minHoldMs: options.minHoldMs ?? 50,
    };
    this.rnd = mulberry32(this.opts.seed);
    this.nextBlinkAt = this.drawBlinkDelay();
  }

  get isSpeaking(): boolean { return this.speech !== null; }
  get currentState(): MumuTutorState { return this.state; }

  setAudioLatency(ms: number): void { this.opts.audioLatencyMs = Math.max(0, ms); }
  /** Follow the OS / user "reduce motion" preference at runtime. */
  setReducedMotion(on: boolean): void {
    this.opts.reducedMotion = on;
    this.opts.crossFadeMs = on ? 0 : 120;
    this.opts.blinkEveryMs = on ? [5000, 9000] : [2600, 6000];
    this.opts.doubleBlink = on ? 0 : 0.15;
  }

  setState(state: MumuTutorState, nowMs: number): void {
    if (state === this.state) return;
    this.prevSprite = this.idleSprite();
    this.state = state;
    this.stateSince = nowMs;
  }

  /** Start talking. `cues` from Rhubarb for a known clip; otherwise 'amplitude' or 'boundary'. */
  /**
   * `procedural`: talk animation with a syllable-like rhythm when no timing data exists (system TTS
   * without boundary events). It is NOT lip-sync and must not be described as such.
   */
  startSpeech(nowMs: number, source: { cues: readonly MumuMouthCue[] } | 'amplitude' | 'boundary' | 'procedural'): void {
    this.prevSprite = this.speech ? null : this.idleSprite();
    this.stateSince = nowMs;
    if (typeof source === 'object') {
      this.speech = { kind: 'cues', cues: stabilizeCues(source.cues, this.opts.minHoldMs), startMs: nowMs };
    } else if (source === 'amplitude') {
      this.speech = { kind: 'amplitude', startMs: nowMs, viseme: 'X', lastMs: nowMs };
    } else if (source === 'procedural') {
      this.speechCount++;
      this.speech = { kind: 'procedural', startMs: nowMs, rnd: mulberry32(this.opts.seed * 7919 + this.speechCount), v: 'X', until: nowMs, n: 0 };
    } else {
      this.speech = { kind: 'boundary', startMs: nowMs, pulses: [] };
    }
  }

  /** Live RMS sample (0..1) for amplitude mode. */
  pushAmplitude(rms: number, nowMs: number): void {
    if (this.speech?.kind !== 'amplitude') return;
    this.speech.viseme = this.amp.push(rms);
    this.speech.lastMs = nowMs;
  }

  /** Word boundary event (expo-speech onBoundary / Web SpeechSynthesis boundary). */
  wordBoundary(nowMs: number): void {
    if (this.speech?.kind !== 'boundary') return;
    this.speech.pulses.push(nowMs);
    if (this.speech.pulses.length > 8) this.speech.pulses.shift();
  }

  /** Stop talking (clip ended, TTS onDone, user said "pausa", or barge-in on a headset). */
  stopSpeech(nowMs: number): void {
    if (!this.speech) return;
    this.prevSprite = this.lastMouth || null;
    this.speech = null;
    this.stateSince = nowMs;
  }

  private drawBlinkDelay(): number {
    const [a, b] = this.opts.blinkEveryMs;
    return a + this.rnd() * (b - a);
  }

  /** Rest mouth of the lip-sync set: same drawing as the talking frames, so no pop on speech start. */
  private restSprite(): string { return this.manifest.visemes.X![0]!; }

  private idleSprite(): string {
    // Waiting and talking share the lip-sync base; other states show their expression pose.
    if (this.state === 'espera' || this.state === 'habla') return this.restSprite();
    return this.manifest.tutorStates[this.state] ?? this.restSprite();
  }

  private mouthFor(v: MumuViseme, key: string): string {
    let list = this.manifest.visemes[v]!;
    if (this.opts.reducedMotion) list = this.manifest.visemes[v === 'X' || v === 'A' ? v : 'C']!;
    if (key !== this.lastVisemeKey) { this.altCounter++; this.lastVisemeKey = key; }
    // Alternate between equivalent mouths on consecutive cues of the same viseme (less robotic).
    return list[this.altCounter % list.length]!;
  }

  private currentViseme(nowMs: number): { v: MumuViseme; key: string } {
    const s = this.speech!;
    const t = nowMs - this.opts.audioLatencyMs;
    if (s.kind === 'cues') {
      const sec = (t - s.startMs) / 1000;
      const v = visemeAt(s.cues, sec);
      const idx = s.cues.findIndex(c => sec >= c.start && sec < c.end);
      return { v, key: `c${idx}` };
    }
    if (s.kind === 'amplitude') {
      // No fresh sample for 250 ms → treat as silence.
      const v = nowMs - s.lastMs > 250 ? 'X' : s.viseme;
      return { v, key: `a${v}` };
    }
    if (s.kind === 'procedural') {
      // Syllables of 70–150 ms alternating open/closed shapes; a short rest every 4–7 syllables.
      while (t >= s.until) {
        s.n++;
        const rest = s.n % (4 + Math.floor(s.rnd() * 4)) === 0;
        if (rest) { s.v = 'X'; s.until += 140 + s.rnd() * 120; continue; }
        const shapes: readonly MumuViseme[] = s.v === 'X' || s.v === 'A' || s.v === 'B' ? ['C', 'D', 'E', 'C', 'F'] : ['B', 'A', 'B', 'G', 'H'];
        s.v = shapes[Math.floor(s.rnd() * shapes.length)]!;
        s.until += 70 + s.rnd() * 80;
        if (s.until < t - 1000) s.until = t; // after a long stall, resume at the current time
      }
      return { v: s.v, key: `p${s.n}` };
    }
    // Boundary pulses: each word opens the mouth ~90 ms, then half-open, then closes.
    const last = s.pulses[s.pulses.length - 1];
    if (last === undefined) return { v: 'X', key: 'bX' };
    const dt = t - last;
    const n = s.pulses.length;
    const open: MumuViseme = (['C', 'D', 'B', 'E'] as const)[n % 4]!;
    if (dt < 0) return { v: 'X', key: 'bX' };
    if (dt < 90) return { v: open, key: `b${n}o` };
    if (dt < 170) return { v: 'B', key: `b${n}h` };
    if (dt < 260) return { v: 'A', key: `b${n}c` };
    return { v: 'X', key: 'bX' };
  }

  /** A due blink waits (is not consumed) while a pose without eye layers is shown. */
  private blinkEyes(nowMs: number, canBlink: boolean): string | null {
    const frames = this.manifest.blink.frames;
    const dur = frames.length * this.manifest.blink.frameMs * (this.opts.reducedMotion ? 1.5 : 1);
    if (this.blinkStart < 0 && nowMs >= this.nextBlinkAt && canBlink) {
      this.blinkStart = nowMs;
      this.blinkRepeat = this.rnd() < this.opts.doubleBlink;
    }
    if (this.blinkStart >= 0) {
      const dt = nowMs - this.blinkStart;
      if (dt < dur) return frames[Math.min(frames.length - 1, Math.floor((dt / dur) * frames.length))]!;
      if (this.blinkRepeat && dt < dur + 60) return null;
      if (this.blinkRepeat && dt < 2 * dur + 60) {
        const d2 = dt - dur - 60;
        return frames[Math.min(frames.length - 1, Math.floor((d2 / dur) * frames.length))]!;
      }
      this.blinkStart = -1;
      this.nextBlinkAt = nowMs + this.drawBlinkDelay();
    }
    return null;
  }

  /** Compute what to draw at `nowMs`. Call once per display frame (or per video frame). */
  frame(nowMs: number): MumuFrame {
    const speaking = this.speech !== null;
    let sprite: string;
    let viseme: MumuViseme | null = null;
    let eyes: string | null = null;
    const canBlink = speaking || this.idleSprite() === this.restSprite();
    const blink = this.blinkEyes(nowMs, canBlink);
    if (speaking) {
      const { v, key } = this.currentViseme(nowMs);
      viseme = v;
      sprite = this.mouthFor(v, key);
      this.lastMouth = sprite;
      eyes = blink; // mouth frames have open eyes; the patch closes them during a blink
    } else {
      sprite = this.idleSprite();
      // Expression poses are single drawings with their own eyes: no blink overlay there.
      // The talking base (rest mouth) is aligned with the eye patches, so it can blink.
      eyes = sprite === this.restSprite() ? blink : null;
    }
    let fadeFrom: MumuFrame['fadeFrom'] = null;
    const fade = this.opts.crossFadeMs;
    if (fade > 0 && this.prevSprite && this.prevSprite !== sprite) {
      const k = (nowMs - this.stateSince) / fade;
      if (k < 1) fadeFrom = { sprite: this.prevSprite, opacity: 1 - Math.max(0, k) };
      else this.prevSprite = null;
    }
    return { sprite, fadeFrom, eyes, viseme, state: this.state, speaking };
  }
}

/** Typical output latency per route; calibrate per device in the sync test (docs/MUMU_FACE_PIPELINE.md). */
export function defaultAudioLatencyMs(route: 'speaker' | 'wired' | 'bluetooth' | 'usb'): number {
  switch (route) {
    case 'speaker': return 30;
    case 'wired': return 15;
    case 'usb': return 20;
    case 'bluetooth': return 200;
  }
}
