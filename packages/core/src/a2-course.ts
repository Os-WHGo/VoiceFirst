/** A2 playable lessons (VoiceFirst map v1). Same four-step structure as A1; phrases per language in a2/<lang>.ts.
 * Original text written for VoiceFirst. CEFR A2 is a design reference only, not a certification.
 * Reviewed by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {a2TopicKeys,a2TopicGoals,type A2Topic} from './a2-topics.js';
import * as enCA from './a2/en-CA.js';
import * as frCA from './a2/fr-CA.js';
import * as es from './a2/es.js';
import * as ptBR from './a2/pt-BR.js';
import * as de from './a2/de.js';
import * as it from './a2/it.js';

type A2Content={examples:Readonly<Record<A2Topic,readonly [string,string]>>;variants:Readonly<Partial<Record<A2Topic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<A2Topic,readonly string[]>>>};
export const a2Content:Readonly<Record<TargetLanguage,A2Content>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
export const a2Lessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>a2TopicKeys.map(topic=>{
 const content=a2Content[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${language}-a2-${topic}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:a2TopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id:`${language}-a2-${topic}`,language,band:'A2' as const,goal:a2TopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
