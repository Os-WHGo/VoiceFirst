/** C2 playable lessons (VoiceFirst map v1). Same four-step structure as A1/A2; phrases per language in c2/<lang>.ts.
 * Original text written for VoiceFirst. CEFR C2 is a design reference only, not a certification.
 * Written by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {c2TopicKeys,c2TopicGoals,type C2LessonTopic} from './c2-topics.js';
import * as enCA from './c2/en-CA.js';
import * as frCA from './c2/fr-CA.js';
import * as es from './c2/es.js';
import * as ptBR from './c2/pt-BR.js';
import * as de from './c2/de.js';
import * as it from './c2/it.js';

type C2Content={examples:Readonly<Record<C2LessonTopic,readonly [string,string]>>;variants:Readonly<Partial<Record<C2LessonTopic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<C2LessonTopic,readonly string[]>>>};
export const c2Content:Readonly<Record<TargetLanguage,C2Content>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
export const c2Lessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>c2TopicKeys.map(topic=>{
 const content=c2Content[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${language}-c2-${topic}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:c2TopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id:`${language}-c2-${topic}`,language,band:'C2' as const,goal:c2TopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
