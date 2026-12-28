/** Which languages the app lets a learner pick, for the playable A1–C2 course.
 * A language is selectable once its playable course covers every live unit from A1 to C2 (all six do since
 * 2026-12-26). This is NOT a public-release or quality claim: native human review, real-device QA and the
 * dependency gate remain open (see firstPublicReleaseReadiness). The older editorial pilots keep their own
 * three-language scope in first-release-languages.ts.
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import {lessonsFor} from './course.js';
import {courseUnits,unitLessonId} from './curriculum-map.js';

const complete=new Map<TargetLanguage,boolean>();
/** True when every live A1–C2 unit lesson exists in this language's playable catalogue. */
export function hasCompletePlayableCourse(language:TargetLanguage):boolean{
 if(!targetLanguages.includes(language))return false;
 let value=complete.get(language);
 if(value===undefined){
  const ids=new Set(lessonsFor(language).map(lesson=>lesson.id));
  value=courseUnits.every(unit=>unit.topics.every(topic=>ids.has(unitLessonId(unit,language,topic))));
  complete.set(language,value);
 }
 return value;
}
export function canSelectCourseLanguage(language:TargetLanguage):boolean{return hasCompletePlayableCourse(language);}
/** Known (help) language and target must differ and both be selectable. */
export function canSelectCoursePair(known:TargetLanguage,target:TargetLanguage):boolean{
 return known!==target&&canSelectCourseLanguage(known)&&canSelectCourseLanguage(target);
}
export function selectableCourseLanguages():TargetLanguage[]{return targetLanguages.filter(canSelectCourseLanguage);}
