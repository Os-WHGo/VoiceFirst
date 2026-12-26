/** B2 playable lessons (VoiceFirst map v1). Same four-step structure as A1/A2; phrases per language in b2/<lang>.ts.
 * Original text written for VoiceFirst. CEFR B2 is a design reference only, not a certification.
 * Written by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {b2TopicKeys,b2TopicGoals,type B2LessonTopic} from './b2-topics.js';
import * as enCA from './b2/en-CA.js';
import * as frCA from './b2/fr-CA.js';
import * as es from './b2/es.js';
import * as ptBR from './b2/pt-BR.js';
import * as de from './b2/de.js';
import * as it from './b2/it.js';

type B2Content={examples:Readonly<Record<B2LessonTopic,readonly [string,string]>>;variants:Readonly<Partial<Record<B2LessonTopic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<B2LessonTopic,readonly string[]>>>};
export const b2Content:Readonly<Record<TargetLanguage,B2Content>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
export const b2Lessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>b2TopicKeys.map(topic=>{
 const content=b2Content[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${language}-b2-${topic}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:b2TopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id:`${language}-b2-${topic}`,language,band:'B2' as const,goal:b2TopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
