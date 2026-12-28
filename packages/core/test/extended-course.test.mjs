import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonsFor,newCourseProgress,availableLessons,courseLessonCount,courseLessonOrder,a1Units,a2Units,a1LessonCount,recordCourseAttempt,targetLanguages} from '../dist/index.js';
test('six languages each expose the full A1 map as offline authored lessons',()=>{
 for(const locale of ['en-CA','fr-CA','es','pt-BR','de','it']){
  const lessons=lessonsFor(locale);
  assert.equal(lessons.length,courseLessonCount);
  assert.equal(new Set(lessons.map(l=>l.id)).size,courseLessonCount);
  assert.ok(lessons.every(l=>l.exercises.length===4&&l.attribution==='original'));
  assert.equal(availableLessons(newCourseProgress(locale)).length,1);
 }
});
test('every prerequisite points to a lesson in the same language',()=>{
 for(const locale of ['en-CA','fr-CA','es','pt-BR','de','it']){
  const lessons=lessonsFor(locale), ids=new Set(lessons.map(l=>l.id));
  assert.ok(lessons.every(l=>!l.prerequisite||ids.has(l.prerequisite)));
 }
});

test('lessons follow the curriculum map: each unit in order, each lesson requires the previous one',()=>{
 assert.equal(a1Units.length,11);
 assert.equal(a2Units.length,10,'8 blueprint units + 2 bridge units (mediation, plurilingual)');
 assert.equal(courseLessonCount,a1LessonCount+225,'A2 50 + B1 50 + B2 45 + C1 40 + C2 40');
 for(const locale of targetLanguages){
  const lessons=lessonsFor(locale),order=courseLessonOrder(locale);
  // A2 starts right after the last A1 lesson and requires it.
  const firstA2=lessons.findIndex(l=>l.band==='A2');
  assert.equal(firstA2,a1LessonCount);
  const firstB1=lessons.findIndex(l=>l.band==='B1');
  assert.equal(firstB1,a1LessonCount+50);
  assert.ok(lessons.slice(0,firstA2).every(l=>l.band==='A0'||l.band==='A1')&&lessons.slice(firstA2,firstB1).every(l=>l.band==='A2')&&lessons.slice(firstB1,firstB1+50).every(l=>l.band==='B1')&&lessons.slice(firstB1+50,firstB1+95).every(l=>l.band==='B2')&&lessons.slice(firstB1+95,firstB1+135).every(l=>l.band==='C1')&&lessons.slice(firstB1+135).every(l=>l.band==='C2'));
  assert.equal(lessons[firstB1+135].prerequisite,lessons[firstB1+134].id);
  assert.equal(lessons[firstB1+80].prerequisite,lessons[firstB1+79].id);
  assert.equal(lessons[firstB1+40].prerequisite,lessons[firstB1+39].id);
  assert.equal(lessons[firstB1].prerequisite,lessons[firstB1-1].id);
  assert.equal(lessons[firstA2].prerequisite,lessons[firstA2-1].id);
  assert.deepEqual(lessons.map(l=>l.id),order);
  assert.equal(lessons[0].id,`${locale}-a0-greeting`);
  assert.equal(lessons[0].prerequisite,undefined);
  lessons.slice(1).forEach((l,i)=>assert.equal(l.prerequisite,order[i],l.id));
  assert.ok(lessons.every(l=>l.exercises.every(e=>e.alternatives.length===2)));
  for(const historical of ['help','water','thanks','directions','clarify','introduce','price','hours','work','emergency','allergy','payment','transport'])
   assert.ok(order.includes(`${locale}-a1-${historical}`),'historical lesson id kept: '+historical);
 }
});

test('a lesson completed under an earlier map stays reviewable after new prerequisites are inserted before it',()=>{
 const water=lessonsFor('es').find(l=>l.id==='es-a1-water');
 const recall=water.exercises.find(e=>e.type==='recall');
 const old={...newCourseProgress('es'),completed:['es-a0-greeting','es-a1-help','es-a1-water']};
 assert.ok(!old.completed.includes(water.prerequisite),'the new prerequisite was not completed');
 const after=recordCourseAttempt(old,recall,{kind:'match',recognized:recall.utterance},'2026-12-26');
 assert.equal(after.correct[recall.id],1);
 const fresh=recordCourseAttempt(newCourseProgress('es'),recall,{kind:'match',recognized:recall.utterance},'2026-12-26');
 assert.equal(fresh.correct[recall.id],undefined,'a locked, never completed lesson still collects no evidence');
});

test('all A1 lessons have reachable acyclic prerequisites and distinct exercises',()=>{
 let total=0;
 const globalIds=new Set();
 for(const locale of ['en-CA','fr-CA','es','pt-BR','de','it']){
  const lessons=lessonsFor(locale);
  const byId=new Map(lessons.map(l=>[l.id,l]));
  for(const lesson of lessons){
   const seen=new Set();
   let cursor=lesson;
   while(cursor){
    assert.ok(!seen.has(cursor.id),`Cycle in ${locale}: ${cursor.id}`);
    seen.add(cursor.id);
    cursor=cursor.prerequisite?byId.get(cursor.prerequisite):undefined;
    if(cursor===undefined)assert.ok(!lesson.prerequisite||seen.size>1||lesson===lessons[0]);
   }
   for(const exercise of lesson.exercises){
    assert.ok(!globalIds.has(exercise.id),`Duplicate exercise ${exercise.id}`);
    globalIds.add(exercise.id);
    assert.ok(exercise.alternatives.every(x=>typeof x==='string'&&x.trim().length>0));
    total++;
   }
  }
 }
 assert.equal(total,24*courseLessonCount);
 assert.equal(globalIds.size,24*courseLessonCount);
});

test('progress saved under the historical 14-lesson order still loads, but forged completions do not',async()=>{
 const {loadCourseState,courseLessonStatus}=await import('../dist/index.js');
 for(const locale of targetLanguages){
  const lessons=lessonsFor(locale);
  const old=['a0-greeting','a1-help','a1-water','a1-thanks'].map(x=>`${locale}-${x}`);
  const correct={};
  for(const id of old)for(const e of lessons.find(l=>l.id===id).exercises)if(e.type==='recall'||e.type==='checkpoint')correct[e.id]=1;
  const loaded=loadCourseState(JSON.stringify({language:locale,completed:old,attempts:correct,correct,due:{}}),locale);
  assert.equal(loaded.kind,'ok',locale);
  assert.equal(courseLessonStatus(loaded.progress,lessons.find(l=>l.id===`${locale}-a1-water`)),'completed');
  // Skipping a lesson in BOTH orders is still rejected.
  const forged=[`${locale}-a0-greeting`,`${locale}-a1-thanks`];
  const c2={};for(const id of forged)for(const e of lessons.find(l=>l.id===id).exercises)if(e.type==='recall'||e.type==='checkpoint')c2[e.id]=1;
  assert.equal(loadCourseState(JSON.stringify({language:locale,completed:forged,attempts:c2,correct:c2,due:{}}),locale).kind,'invalid');
 }
});
