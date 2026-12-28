import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,normalizedUtterance,targetLanguages,a2TopicKeys,a2Units,a2LessonId,a2BlueprintCoverage,curriculumUnitBlueprint,matchesAuthoredAnswer,evaluateAnswer,answerKeyForExercise,bridgeTopicKeys,bridgeTopicLevel} from '../dist/index.js';

test('A2: 40 playable lessons per language in 8 units, each blueprint family covered',()=>{
 assert.equal(a2TopicKeys.length,40);
 assert.deepEqual(a2Units.flatMap(u=>u.topics).sort(),[...a2TopicKeys,...bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='A2')].sort());
 assert.deepEqual(Object.keys(a2BlueprintCoverage).sort(),[...curriculumUnitBlueprint.A2].sort());
 for(const language of targetLanguages){
  const a2=lessonsFor(language).filter(l=>l.band==='A2');
  assert.equal(a2.length,40+bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='A2').length,language);
  for(const topic of a2TopicKeys)assert.ok(a2.some(l=>l.id===a2LessonId(language,topic)),`${language} ${topic}`);
 }
});

test('A2 content: two distinct models, no digits, no duplicate answers within or across lessons',()=>{
 for(const language of targetLanguages){
  const owner=new Map();
  for(const lesson of lessonsFor(language)){
   const e=lesson.exercises[0];
   const answers=[...e.alternatives,...(e.acceptedVariants??[])];
   if(lesson.band==='A2'){
    assert.equal(e.alternatives.length,2,lesson.id);
    for(const a of answers){assert.doesNotMatch(a,/[0-9]/,`${lesson.id}: write numbers as words: ${a}`);assert.ok(a.trim().length>1,lesson.id);}
    for(const p of e.acceptedPatterns??[])assert.equal(p.match(/\{name\}/g)?.length,1,`${lesson.id}: ${p}`);
   }
   const keys=answers.map(a=>normalizedUtterance(a,language));
   assert.equal(new Set(keys).size,keys.length,`${lesson.id}: duplicate normalized answer`);
   for(const k of keys){
    const prev=owner.get(k);
    // Greeting/goodbye words such as "salut" and "ciao" are legitimately both.
    if(prev&&lesson.band==='A2')assert.fail(`${lesson.id} repeats an answer of ${prev}: "${k}"`);
    owner.set(k,lesson.id);
   }
  }
 }
});

test('A2 models are accepted by the course evaluator',()=>{
 for(const language of targetLanguages)for(const lesson of lessonsFor(language).filter(l=>l.band==='A2')){
  const recall=lesson.exercises.find(e=>e.type==='recall');
  for(const answer of [...recall.alternatives,...(recall.acceptedVariants??[])])
   {assert.ok(matchesAuthoredAnswer(recall,answer,language),`${lesson.id}: ${answer}`);
    assert.equal(evaluateAnswer(answerKeyForExercise(recall,language),answer,{kind:'typed'}).outcome.startsWith('correct'),true,`${lesson.id}: ${answer}`);}
 }
});
