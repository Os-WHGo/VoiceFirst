import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,targetLanguages,bridgeTopicKeys,bridgeTopicLevel,bridgeTopicGoals,bridgeTopicIntent,bridgeLessonId,bridgeLessons,
 a2Units,b1Units,b2Units,unitLessonId,courseLessonOrder,unitCefrScales,evaluateAnswer,answerKeyForExercise} from '../dist/index.js';

const bridgeUnits=[...a2Units,...b1Units,...b2Units].filter(u=>['a2-mediation','a2-bridges','b1-clarifying','b1-phone-media','b2-group-talk'].includes(u.id));
test('five bridge units: 25 topics (10 A2, 10 B1, 5 B2), every goal in six languages',()=>{
 assert.equal(bridgeTopicKeys.length,25);
 assert.equal(bridgeUnits.length,5);
 assert.deepEqual(bridgeUnits.flatMap(u=>u.topics).sort(),[...bridgeTopicKeys].sort());
 for(const u of bridgeUnits)for(const topic of u.topics)assert.equal(bridgeTopicLevel[topic],u.level,topic);
 for(const k of bridgeTopicKeys){
  for(const lang of targetLanguages)assert.ok(bridgeTopicGoals[k][lang]?.length>3,`${k} ${lang}`);
  assert.ok(bridgeTopicIntent[k].length>10);
 }
});
test('every bridge lesson is playable in all six languages, in the unit order of the prerequisite chain',()=>{
 assert.equal(bridgeLessons.length,25*6);
 for(const language of targetLanguages){
  const ids=new Set(lessonsFor(language).map(l=>l.id));
  const order=courseLessonOrder(language);
  for(const u of bridgeUnits)for(const topic of u.topics){
   const id=unitLessonId(u,language,topic);
   assert.equal(id,bridgeLessonId(language,topic));
   assert.ok(ids.has(id),id);assert.ok(order.includes(id),id);
  }
 }
});
test('bridge models: two distinct phrases, no digits, the first one is accepted by the evaluator',()=>{
 for(const lesson of bridgeLessons){
  const e=lesson.exercises[0];
  assert.equal(e.alternatives.length,2,lesson.id);
  assert.notEqual(e.alternatives[0],e.alternatives[1],lesson.id);
  for(const a of [...e.alternatives,...(e.acceptedVariants??[])])assert.doesNotMatch(a,/[0-9]/,`${lesson.id}: ${a}`);
  for(const p of e.acceptedPatterns??[])assert.equal(p.match(/\{name\}/g)?.length,1,`${lesson.id}: ${p}`);
  const checkpoint=lesson.exercises.find(x=>x.type==='checkpoint');
  assert.ok(evaluateAnswer(answerKeyForExercise(checkpoint,lesson.language),e.alternatives[0],{kind:'typed'}).outcome.startsWith('correct'),lesson.id);
 }
});
test('the bridge units close the CEFR gaps they were made for',()=>{
 assert.ok(unitCefrScales['a2-mediation'].includes('relaying-specific-information'));
 assert.ok(unitCefrScales['a2-bridges'].includes('plurilingual-comprehension'));
 assert.ok(unitCefrScales['b1-clarifying'].includes('asking-for-clarification'));
 assert.ok(unitCefrScales['b1-phone-media'].includes('using-telecommunications'));
 assert.ok(unitCefrScales['b2-group-talk'].includes('understanding-conversation-between-other-people'));
});
