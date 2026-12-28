import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { MumuFaceController, mumuTutorStateFor, MUMU_TRANSIENT_STATES, MUMU_TUTOR_STATES } from '../dist/index.js';

const root = new URL('../../../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const manifest = JSON.parse(read('data/mumu/mumu-face-manifest.json'));
const sig = o => ({ sessionStatus: 'active', listening: false, processing: false, narrating: false, outputs: [], ...o });

test('app copy of the manifest is identical to data/mumu', () => {
  assert.equal(read('mobile/assets/mumu/manifest.json'), read('data/mumu/mumu-face-manifest.json'));
});

test('every sprite and eye the controller can return is bundled, light and dark', () => {
  const src = read('mobile/mumu-sources.ts');
  for (const e of [...manifest.expressions, ...manifest.mouths]) {
    assert.ok(src.includes(` ${e.id}:require('./assets/mumu/light/${e.id}.png')`), e.id);
    assert.ok(src.includes(` '${e.id}@dark':require('./assets/mumu/dark/${e.id}.png')`), `${e.id}@dark`);
    assert.ok(existsSync(new URL(`mobile/assets/mumu/light/${e.id}.png`, root)));
    assert.ok(existsSync(new URL(`mobile/assets/mumu/dark/${e.id}.png`, root)));
  }
  for (const e of manifest.eyes) {
    assert.ok(src.includes(` ${e.id}:require('./assets/mumu/eyes/${e.id}.png')`), e.id);
    assert.ok(existsSync(new URL(`mobile/assets/mumu/eyes/${e.id}.png`, root)));
  }
});

test('lesson signals map to tutor states; microphone and voice win over outputs', () => {
  assert.equal(mumuTutorStateFor(sig({ sessionStatus: null })), 'saludo');
  assert.equal(mumuTutorStateFor(sig({ listening: true, narrating: true })), 'escucha');
  assert.equal(mumuTutorStateFor(sig({ processing: true })), 'pensamiento');
  assert.equal(mumuTutorStateFor(sig({ narrating: true, outputs: [{ kind: 'feedback', outcome: 'correct' }] })), 'habla');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'feedback', outcome: 'correct' }] })), 'celebracion');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'feedback', outcome: 'correct-variant' }] })), 'celebracion');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'feedback', outcome: 'needs-confirmation' }] })), 'tu_turno');
  for (const outcome of ['minor-error', 'meaning-error', 'needs-review'])
    assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'feedback', outcome }] })), 'correccion_amable');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'hint' }] })), 'pista');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'message', code: 'not-heard' }] })), 'no_entendi');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'corrections' }] })), 'explicacion');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'confirm-request' }] })), 'tu_turno');
  assert.equal(mumuTutorStateFor(sig({ sessionStatus: 'paused' })), 'pausa');
  assert.equal(mumuTutorStateFor(sig({ sessionStatus: 'finished' })), 'despedida');
  assert.equal(mumuTutorStateFor(sig({ outputs: [{ kind: 'prompt' }] })), 'espera');
  for (const s of MUMU_TRANSIENT_STATES) assert.ok(MUMU_TUTOR_STATES.includes(s));
});

test('procedural talk opens and closes the mouth in syllable-like steps, deterministically', () => {
  const run = () => {
    const c = new MumuFaceController(manifest, { seed: 3, crossFadeMs: 0 });
    c.startSpeech(0, 'procedural');
    const seq = [];
    for (let t = 0; t < 3000; t += 20) seq.push(c.frame(t).viseme);
    return seq;
  };
  const a = run();
  assert.deepEqual(a, run());
  const changes = a.filter((v, i) => i && v !== a[i - 1]).length;
  assert.ok(changes >= 15 && changes <= 45, `changes ${changes}`);
  assert.ok(a.includes('X'), 'short rests between phrases');
  assert.ok(a.some(v => ['C', 'D', 'E', 'F'].includes(v)) && a.some(v => ['A', 'B'].includes(v)));
});

test('reduced motion can be switched at runtime', () => {
  const c = new MumuFaceController(manifest, { seed: 3 });
  c.setReducedMotion(true);
  c.startSpeech(0, 'procedural');
  const allowed = new Set([...manifest.visemes.X, ...manifest.visemes.A, ...manifest.visemes.C]);
  for (let t = 0; t < 2000; t += 20) assert.ok(allowed.has(c.frame(t).sprite), c.frame(t).sprite);
  c.setState('celebracion', 2000);
  assert.equal(c.frame(2010).fadeFrom, null);
});

test('the app shows MUMU on home and in lessons without touching the microphone', () => {
  const tutor = read('mobile/MumuTutor.tsx');
  assert.ok(!/useOnDeviceAnswer|\.start\(|expo-audio|ExpoSpeechRecognition/.test(tutor));
  assert.ok(read('mobile/LearningSessionCourse.tsx').includes('<MumuTutor state={mumuState} speaking={narrating}'));
  // Mumu Talk: MUMU greets in the welcome and leads Today, the full-screen class and the summary.
  assert.ok(read('mobile/WelcomeFlow.tsx').includes('<MumuTutor'));
  assert.ok(read('mobile/LearningSessionCourse.tsx').includes('<MumuTutor state="despedida"'));
  assert.ok(read('mobile/App.tsx').includes('<WelcomeFlow') && read('mobile/App.tsx').includes('<OfflineCourse'));
});
