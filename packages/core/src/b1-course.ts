/** B1 playable lessons (VoiceFirst map v1). Same four-step structure as A1/A2; phrases per language in b1/<lang>.ts.
 * Original text written for VoiceFirst. CEFR B1 is a design reference only, not a certification.
 * Written by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {b1TopicKeys,b1TopicGoals,type B1LessonTopic} from './b1-topics.js';
import * as enCA from './b1/en-CA.js';
import * as frCA from './b1/fr-CA.js';
import * as es from './b1/es.js';
import * as ptBR from './b1/pt-BR.js';
import * as de from './b1/de.js';
import * as it from './b1/it.js';

type B1Content={examples:Readonly<Record<B1LessonTopic,readonly [string,string]>>;variants:Readonly<Partial<Record<B1LessonTopic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<B1LessonTopic,readonly string[]>>>};
export const b1Content:Readonly<Record<TargetLanguage,B1Content>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
export const b1Lessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>b1TopicKeys.map(topic=>{
 const content=b1Content[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${language}-b1-${topic}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:b1TopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id:`${language}-b1-${topic}`,language,band:'B1' as const,goal:b1TopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
