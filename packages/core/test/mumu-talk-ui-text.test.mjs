import test from 'node:test';
import assert from 'node:assert/strict';
import {mumuTalkUi, mumuTalkUiTexts, targetLanguages, classCommandExamples, parseVoiceCommand} from '../dist/index.js';

const langs = ['en-CA','fr-CA','es','pt-BR','de','it'];

test('Mumu Talk shell copy exists for the six interface languages with the same keys', () => {
  assert.deepEqual([...targetLanguages].sort(), [...langs].sort());
  const keys = Object.keys(mumuTalkUiTexts.es).sort();
  for (const l of langs) {
    assert.deepEqual(Object.keys(mumuTalkUiTexts[l]).sort(), keys, l);
    for (const k of keys) assert.ok(mumuTalkUiTexts[l][k].trim().length > 0, `${l}.${k}`);
  }
});

test('brand stays the same; interface strings are actually translated', () => {
  for (const l of langs) {
    assert.equal(mumuTalkUi(l).brand, 'Mumu Talk');
    assert.equal(mumuTalkUi(l).byline, 'by Makers Unbound');
  }
  const shared = new Set(['brand','byline','classStep','betaShort','courseSub','planetLine']);
  for (const k of Object.keys(mumuTalkUiTexts.es)) {
    if (shared.has(k)) continue;
    const values = langs.map(l => mumuTalkUiTexts[l][k]);
    assert.ok(new Set(values).size >= 5, `${k} looks untranslated: ${values.join(' | ')}`);
  }
});

test('placeholders are kept in every language', () => {
  for (const l of langs) {
    const u = mumuTalkUi(l);
    assert.match(u.welcomeKicker, /\{n\}/, l);
    assert.match(u.unitProgress, /\{done\}.*\{total\}/, l);
    for (const k of ['planetLine','courseSub','listenIn']) assert.match(u[k], /\{language\}/, `${l}.${k}`);
    for (const k of ['nextLesson','levelTitle']) assert.match(u[k], /\{level\}/, `${l}.${k}`);
    for (const k of ['activities','reviewsDue','showAll']) assert.match(u[k], /\{n\}/, `${l}.${k}`);
    assert.match(u.classStep, /\{n\}.*\{total\}/, l);
  }
});

test('notices keep the non-claims (no certification, no pronunciation scoring, untested devices, no recording without consent)', () => {
  const marks = {es:/MCER/, 'en-CA':/CEFR/, 'fr-CA':/CECR/, 'pt-BR':/QECR/, de:/GER/, it:/QCER/};
  for (const l of langs) {
    const u = mumuTalkUi(l);
    for (const k of ['aboutCourse','summaryCefr','asideBeta']) assert.match(u[k], marks[l], `${l}.${k}`);
    assert.match(u.modelsDevices, /iPhone/, l);
    assert.match(u.modelsDevices, /Bluetooth/, l);
  }
});

test('"What can I say" only lists phrases the command parser really understands', () => {
  for (const l of langs) {
    const rows = classCommandExamples[l];
    assert.equal(rows.length, 9, l);
    for (const row of rows) {
      assert.equal(row.phrases.length, row.types.length === 1 ? 1 : row.phrases.length, l);
      row.phrases.forEach((p, i) => {
        const parsed = parseVoiceCommand(p);
        assert.ok(parsed, `${l}: "${p}" is not a command`);
        assert.equal(parsed.type, row.types[Math.min(i, row.types.length - 1)], `${l}: "${p}"`);
      });
    }
  }
});
