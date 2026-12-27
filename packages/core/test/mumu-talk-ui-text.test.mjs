import test from 'node:test';
import assert from 'node:assert/strict';
import {mumuTalkUi, mumuTalkUiTexts, targetLanguages} from '../dist/index.js';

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
  const shared = new Set(['brand','byline','classStep']);
  for (const k of Object.keys(mumuTalkUiTexts.es)) {
    if (shared.has(k)) continue;
    const values = langs.map(l => mumuTalkUiTexts[l][k]);
    assert.ok(new Set(values).size >= 5, `${k} looks untranslated: ${values.join(' | ')}`);
  }
});

test('placeholders are kept in every language', () => {
  for (const l of langs) {
    const u = mumuTalkUi(l);
    assert.match(u.welcomeStep, /\{n\}/, l);
    assert.match(u.courseUnitProgress, /\{done\}.*\{total\}/, l);
    assert.match(u.classStep, /\{n\}.*\{total\}/, l);
  }
});

test('legal notices keep the non-claims (no certification, no pronunciation scoring, no diagnosis, untested devices)', () => {
  const marks = {es:/MCER/, 'en-CA':/CEFR/, 'fr-CA':/CECR/, 'pt-BR':/QECR/, de:/GER/, it:/QCER/};
  for (const l of langs) {
    const legal = mumuTalkUi(l).aboutLegal;
    assert.match(legal, marks[l], l);
    assert.match(legal, /iPhone/, l);
    assert.match(legal, /Bluetooth/, l);
  }
});
