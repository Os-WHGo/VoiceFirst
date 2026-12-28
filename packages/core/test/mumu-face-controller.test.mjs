import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MumuFaceController, validateMumuManifest, visemeAt, stabilizeCues, AmplitudeMouth,
  MUMU_VISEMES, MUMU_TUTOR_STATES, defaultAudioLatencyMs,
} from '../dist/index.js';

const manifest = JSON.parse(readFileSync(new URL('../../../data/mumu/mumu-face-manifest.json', import.meta.url), 'utf8'));
const faceMap = JSON.parse(readFileSync(new URL('../../../data/mumu/mumu-face-map.json', import.meta.url), 'utf8'));

// Rhubarb output for the en-CA "order coffee" synthetic clip (pocketSphinx recognizer).
const COFFEE = [
  { start: 0.00, end: 0.13, value: 'X' }, { start: 0.13, end: 0.21, value: 'C' },
  { start: 0.21, end: 0.27, value: 'X' }, { start: 0.27, end: 0.33, value: 'C' },
  { start: 0.33, end: 0.42, value: 'D' }, { start: 0.42, end: 0.46, value: 'C' },
  { start: 0.46, end: 0.60, value: 'G' }, { start: 0.60, end: 0.83, value: 'B' },
  { start: 0.83, end: 0.92, value: 'A' }, { start: 0.92, end: 1.49, value: 'B' },
  { start: 1.49, end: 1.67, value: 'X' },
];

test('manifest is valid and covers every viseme and tutor state', () => {
  assert.deepEqual(validateMumuManifest(manifest), []);
  for (const v of MUMU_VISEMES) assert.ok(manifest.visemes[v]?.length, v);
  for (const s of MUMU_TUTOR_STATES) assert.ok(manifest.tutorStates[s], s);
  assert.equal(manifest.expressions.length, 16);
  assert.equal(manifest.mouths.length, 12);
  assert.equal(manifest.eyes.length, 12);
});

test('manifest stays in sync with the hand-authored face map', () => {
  assert.deepEqual(manifest.expressions.map(e => [e.id, e.name]), faceMap.expressions.map(e => [e.id, e.name]));
  assert.deepEqual(manifest.mouths.map(e => [e.id, e.viseme]), faceMap.mouths.map(e => [e.id, e.viseme]));
  assert.deepEqual(manifest.tutorStates, faceMap.tutorStates);
  // Grid index matches row-major position in the source sheet.
  for (const e of manifest.expressions) assert.equal(e.qa.row * 4 + e.qa.col, e.index);
  for (const e of [...manifest.mouths, ...manifest.eyes]) assert.equal(e.qa.row * 4 + e.qa.col, e.index);
});

test('manifest keeps art out of the repo and paths relative', () => {
  for (const e of [...manifest.expressions, ...manifest.mouths, ...manifest.eyes]) {
    assert.ok(!e.file.startsWith('/') && !e.file.includes('..'), e.file);
  }
  assert.match(manifest.status, /approval/);
});

test('lip-sync and eye sheets are aligned to one anchor (QA from the pipeline)', () => {
  for (const e of [...manifest.mouths, ...manifest.eyes]) {
    assert.ok(Math.abs(e.qa.scaleApplied - 1) < 0.05, `${e.id} scale ${e.qa.scaleApplied}`);
    assert.equal(e.qa.needsRedraw, false, e.id);
    assert.ok(e.qa.noseMatchScore > 0.95, `${e.id} nose match ${e.qa.noseMatchScore}`);
  }
});

test('visemeAt finds cues and returns X outside them', () => {
  assert.equal(visemeAt(COFFEE, -0.1), 'X');
  assert.equal(visemeAt(COFFEE, 0.15), 'C');
  assert.equal(visemeAt(COFFEE, 0.5), 'G');
  assert.equal(visemeAt(COFFEE, 0.85), 'A');
  assert.equal(visemeAt(COFFEE, 5), 'X');
});

test('stabilizeCues removes flicker shorter than the minimum hold', () => {
  const s = stabilizeCues(COFFEE, 50);
  for (const c of s) assert.ok((c.end - c.start) * 1000 >= 49.9, JSON.stringify(c));
  assert.equal(s[0].start, 0);
  assert.equal(s[s.length - 1].end, 1.67);
  // Coverage is continuous.
  for (let i = 1; i < s.length; i++) assert.ok(Math.abs(s[i].start - s[i - 1].end) < 1e-9);
});

test('speech uses mouth frames, applies latency, then returns to the state pose', () => {
  const c = new MumuFaceController(manifest, { seed: 7, crossFadeMs: 0, blinkEveryMs: [1e9, 1e9] });
  c.setState('saludo', 0);
  assert.equal(c.frame(10).sprite, manifest.tutorStates.saludo);
  c.setState('habla', 100);
  c.startSpeech(1000, { cues: COFFEE });
  assert.equal(c.isSpeaking, true);
  const f = c.frame(1000 + 500); // 0.50 s → G (teeth on lip)
  assert.equal(f.viseme, 'G');
  assert.ok(manifest.visemes.G.includes(f.sprite));
  c.setAudioLatency(200);
  assert.equal(c.frame(1000 + 500).viseme, 'C'); // shown 200 ms later: audio time 0.30 s is cue C
  c.stopSpeech(3000);
  assert.equal(c.isSpeaking, false);
  c.setState('celebracion', 3000);
  assert.equal(c.frame(3100).sprite, manifest.tutorStates.celebracion);
  assert.equal(c.frame(3100).viseme, null);
});

test('alternate mouths rotate on consecutive cues of the same viseme', () => {
  const cues = [
    { start: 0, end: 0.1, value: 'B' }, { start: 0.1, end: 0.2, value: 'A' },
    { start: 0.2, end: 0.3, value: 'B' }, { start: 0.3, end: 0.4, value: 'A' }, { start: 0.4, end: 0.5, value: 'B' },
  ];
  const c = new MumuFaceController(manifest, { crossFadeMs: 0, blinkEveryMs: [1e9, 1e9] });
  c.startSpeech(0, { cues });
  const seen = new Set([50, 250, 450].map(t => c.frame(t).sprite));
  assert.ok(seen.size >= 2, [...seen].join(','));
});

test('blinks are deterministic per seed and only overlay the aligned base', () => {
  const run = (seed) => {
    const c = new MumuFaceController(manifest, { seed, crossFadeMs: 0 });
    const out = [];
    for (let t = 0; t < 20000; t += 20) { const f = c.frame(t); if (f.eyes) out.push(t); }
    return out;
  };
  const a = run(3), b = run(3), d = run(4);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, d);
  assert.ok(a.length > 0, 'blinked at least once in 20 s');
  // Expression poses never get an eye overlay.
  const c = new MumuFaceController(manifest, { seed: 3, crossFadeMs: 0 });
  c.setState('celebracion', 0);
  for (let t = 0; t < 20000; t += 20) assert.equal(c.frame(t).eyes, null);
});

test('amplitude mode has hysteresis and goes silent without samples', () => {
  const m = new AmplitudeMouth();
  assert.equal(m.push(0.0), 'X');
  assert.equal(m.push(0.07), 'C');
  assert.equal(m.push(0.058), 'C'); // within hysteresis band: stays open
  assert.equal(m.push(0.01), 'X');
  const c = new MumuFaceController(manifest, { crossFadeMs: 0, blinkEveryMs: [1e9, 1e9] });
  c.startSpeech(0, 'amplitude');
  c.pushAmplitude(0.2, 10);
  assert.equal(c.frame(20).viseme, 'D');
  assert.equal(c.frame(400).viseme, 'X');
});

test('word-boundary mode opens and closes the mouth per word', () => {
  const c = new MumuFaceController(manifest, { crossFadeMs: 0, blinkEveryMs: [1e9, 1e9] });
  c.startSpeech(0, 'boundary');
  assert.equal(c.frame(5).viseme, 'X');
  c.wordBoundary(100);
  assert.notEqual(c.frame(130).viseme, 'X');
  assert.equal(c.frame(220).viseme, 'B'); // half-open after ~90 ms
  assert.equal(c.frame(300).viseme, 'A');
  assert.equal(c.frame(500).viseme, 'X');
});

test('reduced motion: no cross-fade and only open/closed mouths', () => {
  const c = new MumuFaceController(manifest, { reducedMotion: true, blinkEveryMs: [1e9, 1e9] });
  c.setState('saludo', 0);
  assert.equal(c.frame(1).fadeFrom, null);
  c.startSpeech(0, { cues: COFFEE });
  const allowed = new Set([...manifest.visemes.X, ...manifest.visemes.A, ...manifest.visemes.C]);
  for (let t = 0; t < 1700; t += 10) assert.ok(allowed.has(c.frame(t).sprite));
});

test('cross-fade between poses lasts the configured time', () => {
  const c = new MumuFaceController(manifest, { crossFadeMs: 120, blinkEveryMs: [1e9, 1e9] });
  c.setState('pensamiento', 1000);
  const f = c.frame(1060);
  assert.ok(f.fadeFrom && f.fadeFrom.opacity > 0.4 && f.fadeFrom.opacity < 0.6);
  assert.equal(c.frame(1200).fadeFrom, null);
});

test('invalid manifests are rejected', () => {
  const bad = structuredClone(manifest);
  delete bad.visemes.G;
  assert.throws(() => new MumuFaceController(bad), /viseme G/);
  assert.ok(defaultAudioLatencyMs('bluetooth') > defaultAudioLatencyMs('wired'));
});

test('a blink due during a pose waits for the aligned base instead of being lost', () => {
  const c = new MumuFaceController(manifest, { seed: 5, crossFadeMs: 0, blinkEveryMs: [1000, 1000] });
  c.setState('celebracion', 0);
  for (let t = 0; t < 5000; t += 20) assert.equal(c.frame(t).eyes, null);
  c.setState('espera', 5000);
  let blinked = false;
  for (let t = 5000; t < 5300; t += 20) if (c.frame(t).eyes) blinked = true;
  assert.ok(blinked, 'blinks right after returning to the base');
});

test('mumu never claims the microphone: speaking flag is the only signal for the turn manager', () => {
  const c = new MumuFaceController(manifest);
  assert.equal(c.isSpeaking, false);
  c.startSpeech(0, 'boundary');
  assert.equal(c.isSpeaking, true);
  c.stopSpeech(10);
  assert.equal(c.isSpeaking, false);
  assert.equal('openMicrophone' in c, false);
});
