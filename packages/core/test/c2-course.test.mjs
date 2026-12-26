import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,normalizedUtterance,targetLanguages,c2TopicKeys,c2Units,c2LessonId,c2BlueprintCoverage,curriculumUnitBlueprint,matchesAuthoredAnswer,evaluateAnswer,answerKeyForExercise} from '../dist/index.js';

test('C2: 40 playable lessons per language in 8 units, each blueprint family covered',()=>{
 assert.equal(c2TopicKeys.length,40);
 assert.deepEqual(c2Units.flatMap(u=>u.topics).sort(),[...c2TopicKeys].sort());
 assert.deepEqual(Object.keys(c2BlueprintCoverage).sort(),[...curriculumUnitBlueprint.C2].sort());
 for(const language of targetLanguages){
  const c2=lessonsFor(language).filter(l=>l.band==='C2');
  assert.equal(c2.length,40,language);
  for(const topic of c2TopicKeys)assert.ok(c2.some(l=>l.id===c2LessonId(language,topic)),`${language} ${topic}`);
 }
});

test('C2 content: two distinct models, no digits, no duplicate answers within or across lessons',()=>{
 for(const language of targetLanguages){
  const owner=new Map();
  for(const lesson of lessonsFor(language)){
   const e=lesson.exercises[0];
   const answers=[...e.alternatives,...(e.acceptedVariants??[])];
   if(lesson.band==='C2'){
    assert.equal(e.alternatives.length,2,lesson.id);
    for(const a of answers){assert.doesNotMatch(a,/[0-9]/,`${lesson.id}: write numbers as words: ${a}`);assert.ok(a.trim().length>1,lesson.id);}
    for(const p of e.acceptedPatterns??[])assert.equal(p.match(/\{name\}/g)?.length,1,`${lesson.id}: ${p}`);
   }
   const keys=answers.map(a=>normalizedUtterance(a,language));
   assert.equal(new Set(keys).size,keys.length,`${lesson.id}: duplicate normalized answer`);
   for(const k of keys){
    const prev=owner.get(k);
    // Greeting/goodbye words such as "salut" and "ciao" are legitimately both.
    if(prev&&lesson.band==='C2')assert.fail(`${lesson.id} repeats an answer of ${prev}: "${k}"`);
    owner.set(k,lesson.id);
   }
  }
 }
});

test('C2 models are accepted by the course evaluator',()=>{
 for(const language of targetLanguages)for(const lesson of lessonsFor(language).filter(l=>l.band==='C2')){
  const recall=lesson.exercises.find(e=>e.type==='recall');
  for(const answer of [...recall.alternatives,...(recall.acceptedVariants??[])])
   {assert.ok(matchesAuthoredAnswer(recall,answer,language),`${lesson.id}: ${answer}`);
    assert.equal(evaluateAnswer(answerKeyForExercise(recall,language),answer,{kind:'typed'}).outcome.startsWith('correct'),true,`${lesson.id}: ${answer}`);}
 }
});
