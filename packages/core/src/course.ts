/** VoiceFirst curated offline course foundation. All exercise utterances below are original.
 * No LLM/API calls are made here. Not an accredited CEFR curriculum.
 */
import { targetLanguages, type TargetLanguage } from './types.js';
import { extendedOfflineLessons } from './extended-course.js';
import { a1NewLessons } from './a1-course.js';
import { courseLessonOrder } from './curriculum-map.js';
import { a2Lessons } from './a2-course.js';
import { b1Lessons } from './b1-course.js';
import { b2Lessons } from './b2-course.js';
import { c1Lessons } from './c1-course.js';
import { c2Lessons } from './c2-course.js';
import { bridgeLessons } from './bridge-course.js';
import { matchesAnswerPattern } from './answer-patterns.js';

export type CourseStage = 'listen' | 'repeat' | 'recall' | 'checkpoint';
export const MAX_COURSE_RESPONSE_CHARS = 2048; // cap untrusted typed/ASR text before regex and pattern matching
export type RecognitionConfidence = 'high' | 'low' | 'unknown';
export type Evidence = 'not-observed' | 'recognized-phrase' | 'manual-confirmed';
export interface LocalizedText { 'en-CA': string; 'fr-CA': string; es: string; 'pt-BR': string; de: string; it: string }
export interface CourseExercise {
  id: string;
  type: CourseStage;
  utterance: string;
  alternatives: readonly string[];
  /** Further correct answers (e.g. gendered or regional forms) accepted but not presented as model examples. */
  acceptedVariants?: readonly string[];
  /** Answers with a personal-detail slot, e.g. "My name is {name}."; the slot content is never stored. */
  acceptedPatterns?: readonly string[];
  /** Understanding/utterance, not acoustic pronunciation; a local ASR port may supply a transcript. */
  meaning: LocalizedText;
}
export interface OfflineLesson {
  id: string;
  language: TargetLanguage;
  band: 'A0'|'A1'|'A2'|'B1'|'B2'|'C1'|'C2';
  goal: LocalizedText;
  context: string;
  exercises: readonly CourseExercise[];
  prerequisite?: string;
  focusTag: string;
  attribution: 'original';
}
export type Evaluation = { kind: 'match'; recognized: string } | { kind: 'retry'; hint: string } | { kind: 'uncertain'; hint: string };
export interface CourseProgress {
  language: TargetLanguage;
  completed: readonly string[];
  attempts: Readonly<Record<string, number>>;
  /** Number of confidently transcribed independent correct attempts. */
  correct: Readonly<Record<string, number>>;
  due: Readonly<Record<string, string>>;
}

const T = (en: string, fr: string, es: string, pt: string, de: string, it: string): LocalizedText =>
  ({ 'en-CA': en, 'fr-CA': fr, es, 'pt-BR': pt, de, it });
const goals = {
  greet: T('Greet someone naturally', 'Saluer quelqu’un naturellement', 'Saludar con naturalidad', 'Cumprimentar alguém', 'Jemanden begrüßen', 'Salutare qualcuno'),
  help: T('Ask a person for help', 'Demander de l’aide à quelqu’un', 'Pedir ayuda a alguien', 'Pedir ajuda a alguém', 'Um Hilfe bitten', 'Chiedere aiuto'),
};
const meanings = {
  greet: T('Hello', 'Bonjour', 'Hola', 'Olá', 'Hallo', 'Ciao'),
  help: T('Can you help me?', 'Est-ce que tu peux m’aider ?', '¿Me puedes ayudar?', 'Você pode me ajudar?', 'Kannst du mir helfen?', 'Mi puoi aiutare?'),
};
const originals: Record<TargetLanguage, {greet: readonly string[]; help: readonly string[]}> = {
  'en-CA': {greet:['Hello!','Hi!'], help:['Can you help me?', 'Could you give me a hand?']},
  'fr-CA': {greet:['Bonjour!','Salut!'], help:['Est-ce que tu peux m’aider ?', 'Peux-tu m’aider ?']},
  es: {greet:['¡Hola!', 'Buenos días.'], help:['¿Me puedes ayudar?', '¿Podrías ayudarme?']},
  'pt-BR': {greet:['Olá!', 'Oi!'], help:['Você pode me ajudar?', 'Pode me dar uma mão?']},
  de: {greet:['Hallo!', 'Guten Tag!'], help:['Kannst du mir helfen?', 'Können Sie mir helfen?']},
  it: {greet:['Ciao!', 'Buongiorno!'], help:['Mi puoi aiutare?', 'Puoi darmi una mano?']},
};
/** Two foundation micro-lessons per language; the rest of A1 comes from extended-course.ts and a1-course.ts. */
export const offlineLessons: readonly OfflineLesson[] = targetLanguages.flatMap(language => {
  const phrases = originals[language];
  function exercise(stage: CourseStage, topic: 'greet' | 'help', index: number): CourseExercise {
    const alternatives = phrases[topic];
    return { id:`${language}-${topic}-${stage}-${index}`, type:stage, utterance:alternatives[0]!, alternatives, meaning:meanings[topic] };
  }
  return [
    { id:`${language}-a0-greeting`, language, band:'A0', goal:goals.greet, context:'A short first meeting', focusTag:'greeting', attribution:'original' as const,
      exercises:[exercise('listen','greet',1), exercise('repeat','greet',2), exercise('recall','greet',3), exercise('checkpoint','greet',4)] },
    { id:`${language}-a1-help`, language, band:'A1', goal:goals.help, context:'Ask a coworker for assistance', focusTag:'request-help', prerequisite:`${language}-a0-greeting`, attribution:'original' as const,
      exercises:[exercise('listen','help',1), exercise('repeat','help',2), exercise('recall','help',3), exercise('checkpoint','help',4)] }
  ];
});
/** Full playable catalogue (A1 to C2) per language, ordered by the curriculum map and chained: each lesson requires the previous one. */
const catalogue:ReadonlyMap<TargetLanguage,readonly OfflineLesson[]>=new Map(targetLanguages.map(language=>{
  const byId=new Map([...offlineLessons,...extendedOfflineLessons,...a1NewLessons,...a2Lessons,...b1Lessons,...b2Lessons,...c1Lessons,...c2Lessons,...bridgeLessons].filter(l=>l.language===language).map(l=>[l.id,l] as const));
  const order=courseLessonOrder(language);
  if(order.length!==byId.size||order.some(id=>!byId.has(id)))throw new Error(`Curriculum map and lessons disagree for ${language}`);
  return [language,Object.freeze(order.map((id,i)=>{
    const {prerequisite:_old,...lesson}=byId.get(id)!;
    return Object.freeze(i===0?lesson:{...lesson,prerequisite:order[i-1]!});
  }))] as const;
}));
export function lessonsFor(target: TargetLanguage):OfflineLesson[] {return [...(catalogue.get(target)??[])];}
/** Prerequisite chain of the 14 historical lessons before map v1 (2026-12-26). Saved progress made under that
 * order stays valid: a completed lesson needs evidence plus its current OR its historical prerequisite. */
const legacyOrder=['a0-greeting','a1-help','a1-water','a1-thanks','a1-directions','a1-clarify','a1-introduce','a1-price','a1-hours','a1-work','a1-emergency','a1-allergy','a1-payment','a1-transport'];
export function legacyPrerequisite(lessonId:string,language:TargetLanguage):string|undefined{
  const index=legacyOrder.findIndex(suffix=>lessonId===`${language}-${suffix}`);
  return index>0?`${language}-${legacyOrder[index-1]}`:undefined;
}
/** True when the lesson's prerequisite is completed under the current map or, for historical lessons, the old one. */
export function prerequisiteSatisfied(lesson:OfflineLesson,completed:readonly string[]):boolean{
  if(!lesson.prerequisite||completed.includes(lesson.prerequisite))return true;
  const legacy=legacyPrerequisite(lesson.id,lesson.language);
  return legacy!==undefined&&completed.includes(legacy);
}
export function newCourseProgress(language: TargetLanguage): CourseProgress {return {language,completed:[],attempts:{},correct:{},due:{}};}
export function availableLessons(progress: CourseProgress): OfflineLesson[] {return lessonsFor(progress.language).filter(l=>!l.prerequisite || progress.completed.includes(l.prerequisite));}
/** A transcript matcher, NOT a pronunciation or CEFR assessment. Real ASR uncertainty must not count as failure. */
export function normalizedUtterance(input:string, language:TargetLanguage): string {
  if(input.length>MAX_COURSE_RESPONSE_CHARS)return ''; // never normalize unbounded input
  const locale = language === 'en-CA' ? 'en' : language === 'fr-CA' ? 'fr' : language;
  return input.toLocaleLowerCase(locale).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').trim().replace(/\s+/g,' ');
}
export function checkUtterance(exercise:CourseExercise, spoken:string, language:TargetLanguage, confidence:RecognitionConfidence):Evaluation {
  if(spoken.length>MAX_COURSE_RESPONSE_CHARS)return {kind:'uncertain',hint:'Response exceeds the local limit. Shorten it or try again without penalty.'};
  if(confidence!=='high' || !spoken.trim())return {kind:'uncertain',hint:'Audio uncertain. Repeat when ready, or skip without penalty.'};
  return matchesAuthoredAnswer(exercise,spoken,language) ? {kind:'match',recognized:spoken} : {kind:'retry',hint:'Try the example again, or ask to hear it more slowly.'};
}
/** Exact match (after normalization) against model answers, accepted variants or slot patterns of the exercise. */
export function matchesAuthoredAnswer(exercise:CourseExercise, text:string, language:TargetLanguage):boolean {
  const normalized=normalizedUtterance(text,language);
  if(!normalized)return false;
  if([...exercise.alternatives,...(exercise.acceptedVariants??[])].some(a=>normalizedUtterance(a,language)===normalized))return true;
  return (exercise.acceptedPatterns??[]).some(p=>matchesAnswerPattern(p,text,t=>normalizedUtterance(t,language)));
}
/** Two independent successful recalls including a checkpoint, with unlimited time and no negative streaks. */
export function recordCourseAttempt(progress:CourseProgress, exercise:CourseExercise, result:Evaluation, todayISO:string):CourseProgress {
  // Native, storage and UI boundaries can supply malformed runtime values even
  // though TypeScript callers compile. Never convert them into scored attempts.
  if(!exercise||typeof exercise.id!=='string'||!result||
     (result.kind!=='match'&&result.kind!=='retry'&&result.kind!=='uncertain')||
     (result.kind==='match'&&typeof result.recognized!=='string')||
     (result.kind==='retry'&&typeof result.hint!=='string'))return progress;
  if(result.kind==='uncertain') return progress;
  const owner=lessonsFor(progress.language).find(lesson=>lesson.exercises.some(item=>item.id===exercise.id));
  if(!owner)return progress;
  // Do not collect mastery evidence for a locked lesson. Completion already checked
  // prerequisites, but attempts previously could be preloaded before unlocking.
  // A lesson already completed stays reviewable even if a later map version inserted a prerequisite before it.
  if(owner.prerequisite&&!progress.completed.includes(owner.prerequisite)&&!progress.completed.includes(owner.id))return progress;
  const canonical=owner.exercises.find(item=>item.id===exercise.id)!;
  if(canonical.type!==exercise.type)return progress;
  // Listen and repeat provide exposure and imitation, never scored retrieval.
  // Disallow fabricated success events on these steps even if their text matches.
  if(canonical.type!=='recall'&&canonical.type!=='checkpoint')return progress;
  if(result.kind==='match'&&!matchesAuthoredAnswer(canonical,result.recognized,progress.language))return progress;
  const stamp=Date.parse(`${todayISO}T12:00:00Z`);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(todayISO)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==todayISO)throw new Error('Invalid course attempt date');
  const attempts={...progress.attempts,[exercise.id]:(progress.attempts[exercise.id]||0)+1};
  const correct={...progress.correct,[exercise.id]:(progress.correct[exercise.id]||0)+(result.kind==='match'?1:0)};
  // Due next day for known answer; retrying is voluntary, not forced.
  const due={...progress.due};
  if(result.kind==='match')due[exercise.id]=new Date(Date.parse(`${todayISO}T00:00:00Z`)+86400000).toISOString().slice(0,10);
  return {...progress,attempts,correct,due};
}
export function finishLesson(progress:CourseProgress,lesson:OfflineLesson):CourseProgress {
  if(lesson.language!==progress.language)throw new Error('Language mismatch');
  const canonical=lessonsFor(progress.language).find(item=>item.id===lesson.id);
  if(!canonical)return progress;
  if(canonical.prerequisite&&!progress.completed.includes(canonical.prerequisite))return progress;
  lesson=canonical;
  const recall=lesson.exercises.find(e=>e.type==='recall');
  const checkpoint=lesson.exercises.find(e=>e.type==='checkpoint');
  if(!recall||!checkpoint||(progress.correct[recall.id]??0)<1||(progress.correct[checkpoint.id]??0)<1) return progress;
  return {...progress, completed:[...new Set([...progress.completed,lesson.id]) ]};
}
export function nextAudioStep(lesson:OfflineLesson,index:number,native:TargetLanguage): {speech:string;language:TargetLanguage;kind:CourseStage} | null {
  const item=lesson.exercises[index];if(!item)return null;
  // Listen stage is target speech; following stages can ask for a repeat using target-language example.
  return {speech:item.utterance, language:lesson.language, kind:item.type};
}
