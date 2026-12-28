/** C1 playable lessons (VoiceFirst map v1). Same four-step structure as A1/A2; phrases per language in c1/<lang>.ts.
 * Original text written for VoiceFirst. CEFR C1 is a design reference only, not a certification.
 * Written by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {c1TopicKeys,c1TopicGoals,type C1LessonTopic} from './c1-topics.js';
import * as enCA from './c1/en-CA.js';
import * as frCA from './c1/fr-CA.js';
import * as es from './c1/es.js';
import * as ptBR from './c1/pt-BR.js';
import * as de from './c1/de.js';
import * as it from './c1/it.js';

type C1Content={examples:Readonly<Record<C1LessonTopic,readonly [string,string]>>;variants:Readonly<Partial<Record<C1LessonTopic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<C1LessonTopic,readonly string[]>>>};
export const c1Content:Readonly<Record<TargetLanguage,C1Content>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
export const c1Lessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>c1TopicKeys.map(topic=>{
 const content=c1Content[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${language}-c1-${topic}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:c1TopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id:`${language}-c1-${topic}`,language,band:'C1' as const,goal:c1TopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
