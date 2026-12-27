import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,normalizedUtterance,targetLanguages,b2TopicKeys,b2Units,b2LessonId,b2BlueprintCoverage,curriculumUnitBlueprint,matchesAuthoredAnswer,evaluateAnswer,answerKeyForExercise,bridgeTopicKeys,bridgeTopicLevel} from '../dist/index.js';

test('B2: 40 playable lessons per language in 8 units, each blueprint family covered',()=>{
 assert.equal(b2TopicKeys.length,40);
 assert.deepEqual(b2Units.flatMap(u=>u.topics).sort(),[...b2TopicKeys,...bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='B2')].sort());
 assert.deepEqual(Object.keys(b2BlueprintCoverage).sort(),[...curriculumUnitBlueprint.B2].sort());
 for(const language of targetLanguages){
  const b2=lessonsFor(language).filter(l=>l.band==='B2');
  assert.equal(b2.length,40+bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='B2').length,language);
  for(const topic of b2TopicKeys)assert.ok(b2.some(l=>l.id===b2LessonId(language,topic)),`${language} ${topic}`);
 }
});

test('B2 content: two distinct models, no digits, no duplicate answers within or across lessons',()=>{
 for(const language of targetLanguages){
  const owner=new Map();
  for(const lesson of lessonsFor(language)){
   const e=lesson.exercises[0];
   const answers=[...e.alternatives,...(e.acceptedVariants??[])];
   if(lesson.band==='B2'){
    assert.equal(e.alternatives.length,2,lesson.id);
    for(const a of answers){assert.doesNotMatch(a,/[0-9]/,`${lesson.id}: write numbers as words: ${a}`);assert.ok(a.trim().length>1,lesson.id);}
    for(const p of e.acceptedPatterns??[])assert.equal(p.match(/\{name\}/g)?.length,1,`${lesson.id}: ${p}`);
   }
   const keys=answers.map(a=>normalizedUtterance(a,language));
   assert.equal(new Set(keys).size,keys.length,`${lesson.id}: duplicate normalized answer`);
   for(const k of keys){
    const prev=owner.get(k);
    // Greeting/goodbye words such as "salut" and "ciao" are legitimately both.
    if(prev&&lesson.band==='B2')assert.fail(`${lesson.id} repeats an answer of ${prev}: "${k}"`);
    owner.set(k,lesson.id);
   }
  }
 }
});

test('B2 models are accepted by the course evaluator',()=>{
 for(const language of targetLanguages)for(const lesson of lessonsFor(language).filter(l=>l.band==='B2')){
  const recall=lesson.exercises.find(e=>e.type==='recall');
  for(const answer of [...recall.alternatives,...(recall.acceptedVariants??[])])
   {assert.ok(matchesAuthoredAnswer(recall,answer,language),`${lesson.id}: ${answer}`);
    assert.equal(evaluateAnswer(answerKeyForExercise(recall,language),answer,{kind:'typed'}).outcome.startsWith('correct'),true,`${lesson.id}: ${answer}`);}
 }
});
