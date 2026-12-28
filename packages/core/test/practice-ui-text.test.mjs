import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceUiTexts,practiceUi,practiceText,regionalSituations,pragmaticsScenarios,regionalIntentIn,regionalUsageNoteIn,pragmaticsHelpIn,practiceHelpCoverage} from '../dist/index.js';

const langs=['en-CA','fr-CA','es','pt-BR','de','it'];
const placeholders=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join();

test('practice interface copy is complete and consistent in the six interface languages',()=>{
 const keys=Object.keys(practiceUiTexts.es).sort();
 for(const k of langs){
  assert.deepEqual(Object.keys(practiceUiTexts[k]).sort(),keys,k);
  for(const key of keys){
   const v=practiceUiTexts[k][key];
   assert.equal(typeof v,'string');assert.ok(v.trim().length>0,`${k}.${key}`);
   assert.equal(placeholders(v),placeholders(practiceUiTexts.es[key]),`${k}.${key} placeholders`);
  }
 }
});

test('non-Spanish interfaces do not fall back to the Spanish strings',()=>{
 const same=['dlgQuestion','regInformal','regQuebec','prgLiteral','a0Lesson','dlgKicker','regNeutral','regUS','regUK','regCanada','regFrance','dlgCompletions','prgChoose','dlgTitle','prgTitle','regTitle','a0Heading','dlgDomainWork','regTopicWork','dlgPending','prgBrief','a0LessonAvailable','a0LessonLocked','dlgTranscript','dlgCorrections'];
 for(const k of langs.filter(x=>x!=='es')){
  // Portuguese and Spanish legitimately share some short labels.
  const sharedPtEs=['dlgHideContext','dlgInstallModel','dlgHideAlternatives'];
  const differing=Object.keys(practiceUiTexts.es).filter(key=>!same.includes(key)&&!(k==='pt-BR'&&sharedPtEs.includes(key))&&practiceUiTexts[k][key]===practiceUiTexts.es[key]);
  assert.deepEqual(differing,[],k);
 }
});

test('no clinical labels or pressure in the practice copy',()=>{
 for(const k of langs)for(const v of Object.values(practiceUiTexts[k])){
  assert.doesNotMatch(v,/\b(autis|TDAH|ADHD|TEA)\b/i);
  assert.doesNotMatch(v,/\b(streak|racha|série de jours)\b/i);
 }
});

test('practiceText fills placeholders and leaves unknown ones visible',()=>{
 assert.equal(practiceText(practiceUi('es').dlgQuestion,{n:2,total:4}),'Pregunta 2/4');
 assert.equal(practiceText(practiceUi('de').regListen,{region:'🇨🇦 Kanada'}),'Anhören: 🇨🇦 Kanada');
 assert.equal(practiceText('{a} {b}',{a:1}),'1 {b}');
 assert.equal(practiceUi('xx'),practiceUiTexts.es);
});

test('regional and pragmatics help exists for every item in every known language',()=>{
 for(const r of practiceHelpCoverage.regional){assert.ok(r.intent,r.id);assert.ok(r.notes,r.id);}
 for(const p of practiceHelpCoverage.pragmatics)assert.ok(p.complete,p.id);
 for(const s of regionalSituations)for(const k of langs){
  const intent=regionalIntentIn(s.id,k);assert.ok(intent.length>5,`${s.id} ${k}`);
  if(k!=='es')assert.notEqual(intent,s.intentEs,`${s.id} ${k}`);
  for(const e of s.examples){
   const note=regionalUsageNoteIn(s.id,e.locale,k);
   if(k==='es')assert.equal(note,e.usageNote);else assert.notEqual(note,e.usageNote,`${s.id} ${e.locale} ${k}`);
  }
 }
 assert.equal(regionalIntentIn('missing','en-CA'),'');
});

test('pragmatics help translates explanations only and keeps the studied phrases unchanged',()=>{
 for(const s of pragmaticsScenarios)for(const k of langs){
  const help=pragmaticsHelpIn(s,k);
  assert.deepEqual(Object.keys(help).sort(),['literal','observableCue','possibleMeaning','uncertainty']);
  if(k!=='es')assert.notEqual(help.possibleMeaning,s.possibleMeaning);
  assert.equal('utterance' in help,false);assert.equal('clarification' in help,false);
 }
 const brief={id:'late-sarcasm-es',possibleMeaning:'x',uncertainty:'y'};
 assert.deepEqual(Object.keys(pragmaticsHelpIn(brief,'en-CA')).sort(),['possibleMeaning','uncertainty']);
});
