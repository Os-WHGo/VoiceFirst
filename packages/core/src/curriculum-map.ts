/** VoiceFirst curriculum map v1 (2026-12-26): the same units for all six target languages, so every one of the
 * 30 known→target pairings follows one structure. CEFR levels are a design reference only, never a certification.
 * A1 to C2 are all live (playable lessons, AI-written/reviewed, no human native review yet). Nothing stays planned in learning-paths.ts (curriculumUnitBlueprint);
 * some have editorial drafts for en-CA, fr-CA and es that are not playable.
 */
import type {LocalizedText} from './course.js';
import type {TargetLanguage} from './types.js';

const t=(en:string,fr:string,es:string,pt:string,de:string,it:string):LocalizedText=>({'en-CA':en,'fr-CA':fr,es,'pt-BR':pt,de,it});

export type UnitStatus='live';
export interface CurriculumUnit {
 id:string;
 level:'A1'|'A2'|'B1'|'B2'|'C1'|'C2';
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

const a2:(id:string,title:LocalizedText,topics:readonly string[])=>CurriculumUnit=(id,title,topics)=>({id,level:'A2',status:'live',title,topics});
/** A2: 8 units (one per blueprint family), 40 communicative functions. Follows A1 in the prerequisite chain. */
export const a2Units:readonly CurriculumUnit[]=[
 a2('a2-past',t('Past experiences','Expériences passées','Experiencias pasadas','Experiências passadas','Erlebnisse','Esperienze passate'),['last-weekend','yesterday','been-to','used-to','past-trip']),
 a2('a2-plans',t('Plans and invitations','Projets et invitations','Planes e invitaciones','Planos e convites','Pläne und Verabredungen','Programmi e inviti'),['plans-tonight','going-to','suggest-plan','change-plans','confirm-plan']),
 a2('a2-housing',t('Home and services','Logement et services','Vivienda y servicios','Moradia e serviços','Wohnen und Dienstleistungen','Casa e servizi'),['rent-apartment','something-broken','bank-account','post-office','haircut']),
 a2('a2-health',t('Health and well-being','Santé et bien-être','Salud y bienestar','Saúde e bem-estar','Gesundheit und Wohlbefinden','Salute e benessere'),['appointment','symptoms-since','medicine-instructions','feel-better','exercise']),
 a2('a2-work-study',t('Work and study','Travail et études','Trabajo y estudios','Trabalho e estudos','Arbeit und Ausbildung','Lavoro e studio'),['job-experience','enroll-course','ask-deadline','describe-job','day-off']),
 a2('a2-travel',t('Travel problems','Problèmes en voyage','Problemas de viaje','Problemas na viagem','Probleme auf Reisen','Problemi in viaggio'),['lost-luggage','missed-train','hotel-problem','lost-way','refund']),
 a2('a2-opinions',t('Opinions and preferences','Opinions et préférences','Opiniones y preferencias','Opiniões e preferências','Meinungen und Vorlieben','Opinioni e preferenze'),['prefer','opinion-think','agree','disagree-politely','recommend']),
 a2('a2-stories',t('Everyday stories','Raconter le quotidien','Contar lo cotidiano','Histórias do dia a dia','Alltagsgeschichten','Raccontare la vita quotidiana'),['what-happened','then-after','surprise','compare-past','describe-person']),
 // Bridge units (map v1.1): mediation and plurilingual strategies from A2, per the CEFR Companion Volume gap analysis.
 a2('a2-mediation',t('Helping someone understand','Aider quelqu’un à comprendre','Ayudar a alguien a entender','Ajudar alguém a entender','Jemandem beim Verstehen helfen','Aiutare qualcuno a capire'),['relay-message','explain-sign','tell-what-said','help-visitor','say-it-simply']),
 a2('a2-bridges',t('Using the languages you know','Utiliser les langues que tu connais','Aprovechar los idiomas que sabes','Aproveitar as línguas que você sabe','Die Sprachen nutzen, die man kann','Usare le lingue che conosci'),['similar-word','guess-from-similar','false-friend','languages-i-speak','language-helps']),
];
export const a2LessonCount:number=a2Units.reduce((n,unit)=>n+unit.topics.length,0);
const b1:(id:string,title:LocalizedText,topics:readonly string[])=>CurriculumUnit=(id,title,topics)=>({id,level:'B1',status:'live',title,topics});
/** B1: 8 units (one per blueprint family), 40 communicative functions. Follows A2 in the prerequisite chain. */
export const b1Units:readonly CurriculumUnit[]=[
 b1('b1-narrating',t('Telling stories','Raconter des histoires','Contar historias','Contar histórias','Geschichten erzählen','Raccontare storie'),['tell-anecdote','was-doing','had-already','how-felt','story-ending']),
 b1('b1-opinions',t('Explaining opinions','Expliquer ses opinions','Explicar opiniones','Explicar opiniões','Meinungen begründen','Spiegare le opinioni'),['explain-why','pros-cons','it-depends','change-mind','convince']),
 b1('b1-workplace',t('Working together','Travailler en équipe','Trabajar en equipo','Trabalhar em equipe','Zusammenarbeiten','Lavorare in squadra'),['propose-idea','divide-tasks','give-update','ask-feedback','solve-conflict']),
 b1('b1-media-culture',t('Media and culture','Médias et culture','Medios y cultura','Mídia e cultura','Medien und Kultur','Media e cultura'),['recommend-film','describe-book','news-story','music-taste','cultural-difference']),
 b1('b1-unexpected',t('When things go wrong','Quand ça ne va pas comme prévu','Cuando algo sale mal','Quando algo dá errado','Wenn etwas schiefgeht','Quando qualcosa va storto'),['make-complaint','report-theft','wrong-order','explain-delay','ask-alternative']),
 b1('b1-goals',t('Goals and wishes','Objectifs et souhaits','Metas y deseos','Objetivos e desejos','Ziele und Wünsche','Obiettivi e desideri'),['future-goals','learning-progress','if-could','wish-regret','give-advice']),
 b1('b1-community',t('Community and society','Communauté et société','Comunidad y sociedad','Comunidade e sociedade','Gemeinschaft und Gesellschaft','Comunità e società'),['volunteer','neighbourhood-problem','environment','local-event','public-services']),
 b1('b1-conversation',t('Longer conversations','Conversations plus longues','Conversaciones más largas','Conversas mais longas','Längere Gespräche','Conversazioni più lunghe'),['follow-up-question','interrupt-politely','what-i-mean','agree-partly','end-conversation']),
 b1('b1-clarifying',t('Checking understanding','Vérifier la compréhension','Comprobar que entendiste','Conferir se entendeu','Verständnis sichern','Verificare di aver capito'),['confirm-i-understood','did-you-mean','say-another-way','summarize-back','ask-example']),
 b1('b1-phone-media',t('Phone calls and recordings','Appels et enregistrements','Llamadas y grabaciones','Ligações e gravações','Telefonate und Aufnahmen','Telefonate e registrazioni'),['leave-voicemail','bad-line','call-back','heard-podcast','announcement-change']),
];
export const b1LessonCount:number=b1Units.reduce((n,unit)=>n+unit.topics.length,0);
const b2:(id:string,title:LocalizedText,topics:readonly string[])=>CurriculumUnit=(id,title,topics)=>({id,level:'B2',status:'live',title,topics});
/** B2: 8 units (one per blueprint family), 40 functions. Voice-first: "critical reading" and "extended writing" are taught
 * as speaking about a text and as long formal spoken messages. Follows B1 in the prerequisite chain. */
export const b2Units:readonly CurriculumUnit[]=[
 b2('b2-argument',t('Arguing with evidence','Argumenter avec des preuves','Argumentar con datos','Argumentar com dados','Mit Belegen argumentieren','Argomentare con dati'),['support-claim','give-example','counter-argument','draw-conclusion','cause-effect']),
 b2('b2-instructions',t('Complex instructions','Consignes complexes','Instrucciones complejas','Instruções complexas','Komplexe Anleitungen','Istruzioni complesse'),['explain-process','give-warning','troubleshoot','check-understood','set-conditions']),
 b2('b2-professional',t('Professional communication','Communication professionnelle','Comunicación profesional','Comunicação profissional','Berufliche Kommunikation','Comunicazione professionale'),['formal-request','present-results','handle-objection','delegate-politely','follow-up-message']),
 b2('b2-abstract',t('Abstract topics','Sujets abstraits','Temas abstractos','Temas abstratos','Abstrakte Themen','Temi astratti'),['past-hypothesis','speculate','express-values','weigh-abstract','generalize-carefully']),
 b2('b2-negotiation',t('Negotiating','Négocier','Negociar','Negociar','Verhandeln','Negoziare'),['make-offer','counter-offer','find-compromise','attach-condition','close-deal']),
 b2('b2-critical-reading',t('Talking about what you read','Parler de ce qu’on lit','Hablar de lo que lees','Falar do que você lê','Über Gelesenes sprechen','Parlare di ciò che leggi'),['summarize-text','cite-source','question-reliability','main-argument','author-view']),
 b2('b2-formal-messages',t('Long formal messages','Longs messages formels','Mensajes formales largos','Mensagens formais longas','Lange förmliche Nachrichten','Messaggi formali lunghi'),['formal-opening','structure-message','formal-closing','request-information','formal-apology']),
 b2('b2-debate',t('Debating','Débattre','Debatir','Debater','Diskutieren','Dibattere'),['take-the-floor','concede-point','rebut','clarify-position','sum-up-debate']),
 b2('b2-group-talk',t('Following group conversations','Suivre une conversation de groupe','Seguir una conversación de grupo','Acompanhar uma conversa em grupo','Gruppengesprächen folgen','Seguire una conversazione di gruppo'),['join-conversation','what-missed','catch-up-summary','invite-to-speak','back-to-topic']),
];
export const b2LessonCount:number=b2Units.reduce((n,unit)=>n+unit.topics.length,0);
const c1:(id:string,title:LocalizedText,topics:readonly string[])=>CurriculumUnit=(id,title,topics)=>({id,level:'C1',status:'live',title,topics});
/** C1: 8 units (one per blueprint family), 40 functions, all practised as speech. Follows B2 in the prerequisite chain. */
export const c1Units:readonly CurriculumUnit[]=[
 c1('c1-register',t('Nuance and register','Nuance et registre','Matiz y registro','Nuance e registro','Nuancen und Register','Sfumature e registro'),['soften-criticism','shift-register','hedge-claim','tactful-refusal','understatement']),
 c1('c1-implicit',t('Implicit meaning','Le sens implicite','Lo que no se dice','O que fica nas entrelinhas','Unausgesprochenes','Il non detto'),['read-between-lines','hint-politely','irony','imply-disagreement','unspoken-expectation']),
 c1('c1-academic',t('Academic argument','Argumentation universitaire','Argumentación académica','Argumentação acadêmica','Wissenschaftlich argumentieren','Argomentazione accademica'),['frame-thesis','acknowledge-limits','qualify-evidence','theoretical-view','research-gap']),
 c1('c1-presentations',t('Professional presentations','Présentations professionnelles','Presentaciones profesionales','Apresentações profissionais','Berufliche Präsentationen','Presentazioni professionali'),['open-presentation','signpost-talk','handle-question','emphasize-key-point','close-presentation']),
 c1('c1-text-analysis',t('Analysing texts','Analyser des textes','Analizar textos','Analisar textos','Texte analysieren','Analizzare testi'),['analyze-tone','identify-bias','compare-perspectives','evaluate-argument','interpret-subtext']),
 c1('c1-intercultural',t('Intercultural communication','Communication interculturelle','Comunicación intercultural','Comunicação intercultural','Interkulturelle Kommunikation','Comunicazione interculturale'),['cultural-misunderstanding','adapt-to-audience','repair-offence','explain-custom','bridge-cultures']),
 c1('c1-synthesis',t('Complex synthesis','Synthèse complexe','Síntesis compleja','Síntese complexa','Komplexe Synthese','Sintesi complessa'),['synthesize-views','reconcile-data','summarize-complex','weigh-tradeoffs','recommend-action']),
 c1('c1-precision',t('Precision and style','Précision et style','Precisión y estilo','Precisão e estilo','Präzision und Stil','Precisione e stile'),['precise-word','rephrase-precisely','avoid-ambiguity','vivid-description','concise-version']),
];
export const c1LessonCount:number=c1Units.reduce((n,unit)=>n+unit.topics.length,0);
const c2:(id:string,title:LocalizedText,topics:readonly string[])=>CurriculumUnit=(id,title,topics)=>({id,level:'C2',status:'live',title,topics});
/** C2: 8 units (one per blueprint family), 40 functions, all practised as speech. Follows C1 in the prerequisite chain.
 * No claim of "near-native" attainment is made for learners: the unit name describes the practised function. */
export const c2Units:readonly CurriculumUnit[]=[
 c2('c2-idiomatic',t('Idiomatic language','Langue idiomatique','Lenguaje idiomático','Linguagem idiomática','Idiomatische Sprache','Lingua idiomatica'),['idiom-in-context','play-on-words','proverb-twist','colloquial-ease','set-phrase']),
 c2('c2-implications',t('Subtle implications','Sous-entendus subtils','Implicaciones sutiles','Implicações sutis','Feine Andeutungen','Implicazioni sottili'),['double-meaning','veiled-warning','damning-praise','strategic-vagueness','loaded-question']),
 c2('c2-specialized',t('Specialized discourse','Discours spécialisé','Discurso especializado','Discurso especializado','Fachsprache','Linguaggio specialistico'),['technical-to-lay','define-term','legal-precision','medical-explanation','policy-language']),
 c2('c2-multi-source',t('Many sources, one view','Plusieurs sources, une vue d’ensemble','Muchas fuentes, una visión','Muitas fontes, uma visão','Viele Quellen, ein Überblick','Molte fonti, una visione'),['triangulate-sources','map-debate','resolve-contradiction','meta-summary','attribute-nuance']),
 c2('c2-rhetoric',t('Rhetorical control','Maîtrise rhétorique','Dominio retórico','Domínio retórico','Rhetorische Wirkung','Controllo retorico'),['rhetorical-question','build-climax','contrast-device','callback','persuasive-close']),
 c2('c2-literary',t('Literary interpretation','Interprétation littéraire','Interpretación literaria','Interpretação literária','Literarische Deutung','Interpretazione letteraria'),['interpret-metaphor','narrator-reliability','theme-analysis','style-comment','ambiguous-ending']),
 c2('c2-high-stakes',t('High-stakes communication','Communication à fort enjeu','Comunicación delicada','Comunicação delicada','Heikle Kommunikation','Comunicazione delicata'),['deliver-bad-news','de-escalate','crisis-statement','negotiate-deadlock','formal-condolence']),
 c2('c2-flexibility',t('Flexible speaking','Aisance et souplesse','Flexibilidad al hablar','Flexibilidade ao falar','Flexibel sprechen','Flessibilità nel parlare'),['switch-register-mid','paraphrase-on-the-fly','self-correct-gracefully','humour-timing','improvise-answer']),
];
export const c2LessonCount:number=c2Units.reduce((n,unit)=>n+unit.topics.length,0);
/** Live units in teaching order (A1 to C2). */
export const courseUnits:readonly CurriculumUnit[]=[...a1Units,...a2Units,...b1Units,...b2Units,...c1Units,...c2Units];
export const courseLessonCount:number=a1LessonCount+a2LessonCount+b1LessonCount+b2LessonCount+c1LessonCount+c2LessonCount;
export function a2LessonId(language:TargetLanguage,topic:string):string{return `${language}-a2-${topic}`;}
export function b1LessonId(language:TargetLanguage,topic:string):string{return `${language}-b1-${topic}`;}
export function b2LessonId(language:TargetLanguage,topic:string):string{return `${language}-b2-${topic}`;}
export function c1LessonId(language:TargetLanguage,topic:string):string{return `${language}-c1-${topic}`;}
export function c2LessonId(language:TargetLanguage,topic:string):string{return `${language}-c2-${topic}`;}
/** Lesson id of a topic inside a live unit, at that unit's level. */
export function unitLessonId(unit:CurriculumUnit,language:TargetLanguage,topic:string):string{
 return unit.level==='A1'?a1LessonId(language,topic):unit.level==='A2'?a2LessonId(language,topic):unit.level==='B1'?b1LessonId(language,topic):unit.level==='B2'?b2LessonId(language,topic):unit.level==='C1'?c1LessonId(language,topic):c2LessonId(language,topic);
}
/** Whole playable course order: the prerequisite chain runs from A1 through C2. */
export function courseLessonOrder(language:TargetLanguage):string[]{
 return courseUnits.flatMap(unit=>unit.topics.map(topic=>unitLessonId(unit,language,topic)));
}
export function courseUnitForLesson(lessonId:string,language:TargetLanguage):CurriculumUnit|undefined{
 return courseUnits.find(unit=>unit.topics.some(topic=>unitLessonId(unit,language,topic)===lessonId));
}
/** Which live A2 unit covers each A2 family of the planning blueprint (learning-paths.ts). */
export const a2BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'past-experiences':['a2-past'],'plans-and-invitations':['a2-plans'],'housing-and-services':['a2-housing'],
 'health-and-wellbeing':['a2-health'],'work-and-study':['a2-work-study'],'travel-problems':['a2-travel'],
 'opinions-and-preferences':['a2-opinions'],'everyday-storytelling':['a2-stories','a2-past'],
};
/** Which live B1 unit covers each B1 family of the planning blueprint (learning-paths.ts). */
export const b1BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'narrating-events':['b1-narrating'],'explaining-opinions':['b1-opinions'],'workplace-collaboration':['b1-workplace'],
 'media-and-culture':['b1-media-culture'],'handling-unexpected-situations':['b1-unexpected'],'personal-goals':['b1-goals'],
 'community-and-society':['b1-community'],'extended-conversations':['b1-conversation'],
};
/** Which live B2 unit covers each B2 family of the planning blueprint (learning-paths.ts). */
export const b2BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'argument-and-evidence':['b2-argument'],'complex-instructions':['b2-instructions'],'professional-communication':['b2-professional'],
 'abstract-topics':['b2-abstract'],'negotiation':['b2-negotiation'],'critical-reading':['b2-critical-reading'],
 'extended-writing':['b2-formal-messages'],'discussion-and-debate':['b2-debate'],
};
/** Which live C1 unit covers each C1 family of the planning blueprint (learning-paths.ts). */
export const c1BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'nuance-and-register':['c1-register'],'implicit-meaning':['c1-implicit'],'academic-argument':['c1-academic'],
 'professional-presentations':['c1-presentations'],'advanced-text-analysis':['c1-text-analysis'],'intercultural-pragmatics':['c1-intercultural'],
 'complex-synthesis':['c1-synthesis'],'precision-and-style':['c1-precision'],
};
/** Which live C2 unit covers each C2 family of the planning blueprint (learning-paths.ts). */
export const c2BlueprintCoverage:Readonly<Record<string,readonly string[]>>={
 'idiomatic-mastery':['c2-idiomatic'],'subtle-implications':['c2-implications'],'specialized-discourse':['c2-specialized'],
 'multi-source-synthesis':['c2-multi-source'],'rhetorical-control':['c2-rhetoric'],'literary-interpretation':['c2-literary'],
 'high-stakes-communication':['c2-high-stakes'],'near-native-flexibility':['c2-flexibility'],
};
