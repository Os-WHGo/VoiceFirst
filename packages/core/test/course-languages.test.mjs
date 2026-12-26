import test from 'node:test';
import assert from 'node:assert/strict';
import {targetLanguages,canSelectCourseLanguage,canSelectCoursePair,selectableCourseLanguages,hasCompletePlayableCourse,
 firstPublicReleaseReadiness,learningPairs} from '../dist/index.js';

test('all six languages are selectable because each has the complete playable A1–C2 course',()=>{
 for(const lang of targetLanguages){assert.equal(hasCompletePlayableCourse(lang),true,lang);assert.equal(canSelectCourseLanguage(lang),true);}
 assert.deepEqual(selectableCourseLanguages(),[...targetLanguages]);
 assert.equal(canSelectCourseLanguage('unknown'),false);
});
test('all 30 cross-language pairs are selectable; a language never pairs with itself',()=>{
 let n=0;
 for(const known of targetLanguages)for(const target of targetLanguages){
  assert.equal(canSelectCoursePair(known,target),known!==target);if(known!==target)n++;
 }
 assert.equal(n,30);assert.equal(learningPairs().length,30);
});
test('selectability is not a public-release claim',()=>{
 assert.equal(firstPublicReleaseReadiness.status,'not-ready');
});
