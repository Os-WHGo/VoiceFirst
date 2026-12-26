/** VoiceFirst curriculum map v1 (2026-12-26): the same units for all six target languages, so every one of the
 * 30 known→target pairings follows one structure. CEFR levels are a design reference only, never a certification.
 * A1 is live (playable, unreviewed lessons). A2–C2 stay planned in learning-paths.ts (curriculumUnitBlueprint);
 * some have editorial drafts for en-CA, fr-CA and es that are not playable.
 */
import type {LocalizedText} from './course.js';
import type {TargetLanguage} from './types.js';

const t=(en:string,fr:string,es:string,pt:string,de:string,it:string):LocalizedText=>({'en-CA':en,'fr-CA':fr,es,'pt-BR':pt,de,it});

export type UnitStatus='live';
export interface CurriculumUnit {
 id:string;
 level:'A1';
 title:LocalizedText;
 /** Topic keys in teaching order. For live units each maps to one playable lesson per language. */
 topics:readonly string[];
 status:UnitStatus;
}

/** A1: 11 units, 58 communicative functions. Order = teaching order and prerequisite chain. */
export const a1Units:readonly CurriculumUnit[]=[
 {id:'a1-contact',level:'A1',status:'live',title:t('First contact','Premier contact','Primer contacto','Primeiro contato','Erster Kontakt','Primo contatto'),
  topics:['greeting','introduce','nice-to-meet','how-are-you','where-from','thanks','goodbye']},
 {id:'a1-communication',level:'A1',status:'live',title:t('Understanding each other','Se comprendre','Entenderse','Como se entender','Sich verständigen','Capirsi'),
  topics:['clarify','slower','dont-understand','how-say','what-mean','little']},
 {id:'a1-about-me',level:'A1',status:'live',title:t('About me','À propos de moi','Sobre mí','Sobre mim','Über mich','Su di me'),
  topics:['live-in','work-in','family','likes']},
 {id:'a1-time',level:'A1',status:'live',title:t('Time and appointments','L’heure et les rendez-vous','La hora y las citas','Horas e compromissos','Uhrzeit und Termine','Orari e appuntamenti'),
  topics:['what-time','what-day','hours','meet-at']},
 {id:'a1-food',level:'A1',status:'live',title:t('Food and drink','Manger et boire','Comida y bebida','Comida e bebida','Essen und Trinken','Mangiare e bere'),
  topics:['water','order-coffee','menu','vegetarian','allergy','bill']},
 {id:'a1-shopping',level:'A1',status:'live',title:t('Shopping','Magasiner','De compras','Compras','Einkaufen','Fare acquisti'),
  topics:['looking-for','price','size','just-looking','payment','that-all']},
 {id:'a1-getting-around',level:'A1',status:'live',title:t('Getting around','Se déplacer','Moverse por la ciudad','Como se locomover','Unterwegs','Muoversi in città'),
  topics:['directions','is-far','washroom','transport','ticket','get-off']},
 {id:'a1-daily-life',level:'A1',status:'live',title:t('Daily life','La vie quotidienne','La vida diaria','O dia a dia','Alltag','La vita quotidiana'),
  topics:['routine','weather','tired','weekend']},
 {id:'a1-work',level:'A1',status:'live',title:t('At work','Au travail','En el trabajo','No trabalho','Bei der Arbeit','Al lavoro'),
  topics:['help','work','meeting','late','done']},
 {id:'a1-health',level:'A1',status:'live',title:t('Health and safety','Santé et sécurité','Salud y seguridad','Saúde e segurança','Gesundheit und Sicherheit','Salute e sicurezza'),
  topics:['feel-sick','pain','pharmacy','doctor','emergency']},
 {id:'a1-social',level:'A1',status:'live',title:t('Social life','Vie sociale','Vida social','Vida social','Soziale Kontakte','Vita sociale'),
  topics:['invite','accept','decline','apologize','birthday']},
];

/** A2–C2 units come from the planning blueprint in learning-paths.ts (8 per level, status planned). */
export const a1UnitIds:readonly string[]=a1Units.map(unit=>unit.id);
export const a1LessonCount:number=a1Units.reduce((n,unit)=>n+unit.topics.length,0);

/** Stable lesson id for an A1 topic, preserving the historical ids of the first lessons. */
export function a1LessonId(language:TargetLanguage,topic:string):string{
 return topic==='greeting'?`${language}-a0-greeting`:`${language}-a1-${topic}`;
}
export function a1LessonOrder(language:TargetLanguage):string[]{
 return a1Units.flatMap(unit=>unit.topics.map(topic=>a1LessonId(language,topic)));
}
export function unitForLesson(lessonId:string,language:TargetLanguage):CurriculumUnit|undefined{
 return a1Units.find(unit=>unit.topics.some(topic=>a1LessonId(language,topic)===lessonId));
}
/** Which live units cover each A1 topic family of the planning blueprint (learning-paths.ts). */
export const a1BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'greetings-and-introductions':['a1-contact'],
 'personal-information':['a1-contact','a1-about-me'],
 'numbers-time-and-dates':['a1-time','a1-shopping'],
 'family-and-people':['a1-about-me','a1-social'],
 'daily-routines':['a1-daily-life','a1-work'],
 'food-and-shopping':['a1-food','a1-shopping'],
 'places-and-directions':['a1-getting-around'],
 'basic-needs-and-help':['a1-communication','a1-health'],
};
