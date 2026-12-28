import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,normalizedUtterance,targetLanguages,b1TopicKeys,b1Units,b1LessonId,b1BlueprintCoverage,curriculumUnitBlueprint,matchesAuthoredAnswer,evaluateAnswer,answerKeyForExercise,bridgeTopicKeys,bridgeTopicLevel} from '../dist/index.js';

test('B1: 40 playable lessons per language in 8 units, each blueprint family covered',()=>{
 assert.equal(b1TopicKeys.length,40);
 assert.deepEqual(b1Units.flatMap(u=>u.topics).sort(),[...b1TopicKeys,...bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='B1')].sort());
 assert.deepEqual(Object.keys(b1BlueprintCoverage).sort(),[...curriculumUnitBlueprint.B1].sort());
 for(const language of targetLanguages){
  const b1=lessonsFor(language).filter(l=>l.band==='B1');
  assert.equal(b1.length,40+bridgeTopicKeys.filter(k=>bridgeTopicLevel[k]==='B1').length,language);
  for(const topic of b1TopicKeys)assert.ok(b1.some(l=>l.id===b1LessonId(language,topic)),`${language} ${topic}`);
 }
});

test('B1 content: two distinct models, no digits, no duplicate answers within or across lessons',()=>{
 for(const language of targetLanguages){
  const owner=new Map();
  for(const lesson of lessonsFor(language)){
   const e=lesson.exercises[0];
   const answers=[...e.alternatives,...(e.acceptedVariants??[])];
   if(lesson.band==='B1'){
    assert.equal(e.alternatives.length,2,lesson.id);
    for(const a of answers){assert.doesNotMatch(a,/[0-9]/,`${lesson.id}: write numbers as words: ${a}`);assert.ok(a.trim().length>1,lesson.id);}
    for(const p of e.acceptedPatterns??[])assert.equal(p.match(/\{name\}/g)?.length,1,`${lesson.id}: ${p}`);
   }
   const keys=answers.map(a=>normalizedUtterance(a,language));
   assert.equal(new Set(keys).size,keys.length,`${lesson.id}: duplicate normalized answer`);
   for(const k of keys){
    const prev=owner.get(k);
    // Greeting/goodbye words such as "salut" and "ciao" are legitimately both.
    if(prev&&lesson.band==='B1')assert.fail(`${lesson.id} repeats an answer of ${prev}: "${k}"`);
    owner.set(k,lesson.id);
   }
  }
 }
});

test('B1 models are accepted by the course evaluator',()=>{
 for(const language of targetLanguages)for(const lesson of lessonsFor(language).filter(l=>l.band==='B1')){
  const recall=lesson.exercises.find(e=>e.type==='recall');
  for(const answer of [...recall.alternatives,...(recall.acceptedVariants??[])])
   {assert.ok(matchesAuthoredAnswer(recall,answer,language),`${lesson.id}: ${answer}`);
    assert.equal(evaluateAnswer(answerKeyForExercise(recall,language),answer,{kind:'typed'}).outcome.startsWith('correct'),true,`${lesson.id}: ${answer}`);}
 }
});
