/** Bridge-unit playable lessons (A2–B2; VoiceFirst map v1.1). Same four-step structure as the other levels; phrases
 * per language in bridge/<lang>.ts. Original text written for VoiceFirst. CEFR is a design reference only.
 * Reviewed by AI acting as native teachers only: human native review pending (docs/CURRICULUM_MAP_2026_12_26.md).
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import type {OfflineLesson,CourseStage,CourseExercise} from './course.js';
import {bridgeTopicKeys,bridgeTopicGoals,bridgeTopicLevel,type BridgeTopic} from './bridge-topics.js';
import * as enCA from './bridge/en-CA.js';
import * as frCA from './bridge/fr-CA.js';
import * as es from './bridge/es.js';
import * as ptBR from './bridge/pt-BR.js';
import * as de from './bridge/de.js';
import * as it from './bridge/it.js';

type BridgeContent={examples:Readonly<Record<BridgeTopic,readonly [string,string]>>;variants:Readonly<Partial<Record<BridgeTopic,readonly string[]>>>;
 patterns:Readonly<Partial<Record<BridgeTopic,readonly string[]>>>};
export const bridgeContent:Readonly<Record<TargetLanguage,BridgeContent>>={'en-CA':enCA,'fr-CA':frCA,es,'pt-BR':ptBR,de,it};

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stages:readonly CourseStage[]=['listen','repeat','recall','checkpoint'];
/** Lesson id of a bridge topic: `${language}-${level}-${topic}`, the same shape unitLessonId uses for its level. */
export function bridgeLessonId(language:TargetLanguage,topic:BridgeTopic):string{return `${language}-${bridgeTopicLevel[topic].toLowerCase()}-${topic}`;}
export const bridgeLessons:readonly OfflineLesson[]=targetLanguages.flatMap(language=>bridgeTopicKeys.map(topic=>{
 const content=bridgeContent[language];
 const alternatives=content.examples[topic];
 const seen=new Set(alternatives.map(fold));
 const acceptedVariants=(content.variants[topic]??[]).filter(v=>{const k=fold(v);if(seen.has(k))return false;seen.add(k);return true;});
 const acceptedPatterns=[...new Set(content.patterns[topic]??[])];
 const id=bridgeLessonId(language,topic);
 const exercises:CourseExercise[]=stages.map((stage,n)=>({id:`${id}-${stage}-${n+1}`,type:stage,utterance:alternatives[0],alternatives,
  meaning:bridgeTopicGoals[topic],...(acceptedVariants.length?{acceptedVariants}:{}),...(acceptedPatterns.length?{acceptedPatterns}:{})}));
 return {id,language,band:bridgeTopicLevel[topic],goal:bridgeTopicGoals[topic],context:topic,exercises,focusTag:topic,attribution:'original' as const};
}));
