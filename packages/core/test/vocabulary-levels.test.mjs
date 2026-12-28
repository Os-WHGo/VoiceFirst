import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {lessonsFor} from '../dist/index.js';
import {words,lessonVocabulary,hasLexicon,loadLexicon,lexiconSources} from '../../../scripts/curriculum/vocabulary-levels.mjs';

const root=new URL('../../../',import.meta.url);
const exceptions=JSON.parse(readFileSync(new URL('data/lexicon/reviewed-exceptions.json',root),'utf8'));
const reviewed=lang=>{const e=exceptions[lang]??{};return new Set(Array.isArray(e.words)?e.words:Object.keys(e).filter(k=>!k.startsWith('_')));};

test('every lexicon file is documented with its licence',()=>{
 const readme=readFileSync(new URL('data/lexicon/README.md',root),'utf8');
 for(const [lang,files] of Object.entries(lexiconSources))for(const f of [...files,'forms.tsv']){
  assert.ok(existsSync(new URL(`data/lexicon/${lang}/${f}`,root)),`${lang}/${f}`);
  assert.ok(readme.includes(`${lang}/${f}`),`README documents ${lang}/${f}`);
 }
 for(const licence of ['CC BY-NC-SA 4.0','CC BY-NC-SA 2.0','ODbL'])assert.ok(readme.includes(licence),licence);
});

test('tokenizer drops elisions and clitics but keeps words',()=>{
 assert.deepEqual(words("Je voudrais l'addition, s'il vous plaît."),['Je','voudrais','addition','il','vous','plaît']);
 assert.deepEqual(words("I don't know where it's"),['I','don','know','where','it']);
 assert.deepEqual(words("Vorrei un caffè, per favore."),['Vorrei','un','caffè','per','favore']);
});

test('inflected forms resolve to their lemma level',()=>{
 assert.equal(loadLexicon('fr-CA').levelOf('voudrais'),loadLexicon('fr-CA').levelOf('vouloir'));
 assert.equal(loadLexicon('en-CA').levelOf('went'),loadLexicon('en-CA').levelOf('go'));
 assert.equal(hasLexicon('pt-BR'),false,'no graded list for Brazilian Portuguese');
});

for(const lang of ['en-CA','fr-CA','it'])
 test(`${lang}: no lesson uses a word 2+ levels above its band unless reviewed`,()=>{
  const ok=reviewed(lang),unreviewed=[];
  for(const lesson of lessonsFor(lang)){
   const r=lessonVocabulary(lesson);
   for(const f of r.flagged)if(!ok.has(f.word))unreviewed.push(`${lesson.id} [${lesson.band}] ${f.word}:${f.level}`);
  }
  assert.deepEqual(unreviewed,[]);
 });
