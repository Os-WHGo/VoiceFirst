/** Interface copy of the Mumu Talk redesign (intro, welcome, tabs, class screen, summary, settings).
 * Follows the interface language. Original drafts written for this app (2026-12-27); native review pending.
 * "Mumu Talk" and "by Makers Unbound" are brand names and stay the same in every language.
 */
import type {TargetLanguage} from './types.js';

export interface MumuTalkUiText {
 brand:string;byline:string;
 introSkip:string;introA11y:string;
 welcomeStep:string;welcomeNext:string;welcomeBack:string;welcomeLater:string;welcomeStart:string;
 w1Title:string;w1Body:string;w2Title:string;w2Body:string;w2Native:string;w2Target:string;w2Interface:string;
 w3Title:string;w3Body:string;w3StartsAt:string;
 tabToday:string;tabCourse:string;tabPractice:string;tabSettings:string;tabsA11y:string;
 todayTitle:string;todayGreeting:string;todayPaused:string;todayLastSummary:string;todayProgress:string;todayReviews:string;
 courseTitle:string;courseSub:string;courseUnitProgress:string;courseDone:string;courseLocked:string;courseNew:string;courseShowUnits:string;courseHideUnits:string;
 practiceTitle:string;practiceSub:string;practiceSituations:string;practiceDialogue:string;practiceOther:string;practiceResources:string;
 settingsTitle:string;settingsLanguages:string;settingsLanguagesNote:string;settingsLearning:string;settingsVoices:string;settingsModels:string;settingsAbout:string;
 settingsIntro:string;settingsIntroOn:string;settingsIntroOff:string;settingsWelcomeAgain:string;
 aboutBody:string;aboutLegal:string;
 classClose:string;classConfirmTitle:string;classConfirmBody:string;classFinish:string;classPauseExit:string;classKeepGoing:string;
 classMore:string;classLess:string;classStep:string;
 micIdle:string;micListening:string;micSpeaking:string;micProcessing:string;micUnavailable:string;micTypeInstead:string;
 summaryTitle:string;summaryBack:string;summaryReview:string;
 stopAll:string;stopAllA11y:string;
}

const es:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Saltar',introA11y:'Inicio de Mumu Talk: el logo de Makers Unbound se transforma en MUMU.',
 welcomeStep:'Paso {n} de 3',welcomeNext:'Siguiente',welcomeBack:'Atrás',welcomeLater:'Ajustar después',welcomeStart:'Empezar',
 w1Title:'Hola, soy MUMU',w1Body:'Te acompaño en clases cortas para escuchar y hablar. Tú decides cuándo empieza y termina cada clase.',
 w2Title:'Tus idiomas',w2Body:'Son tres elecciones separadas. Puedes cambiarlas cuando quieras en Ajustes.',
 w2Native:'El idioma que ya hablas: explicaciones y ayuda',w2Target:'El idioma que quieres aprender',w2Interface:'El idioma de los botones y menús',
 w3Title:'Cómo prefieres aprender',w3Body:'Correcciones, instrucciones, ritmo y estímulos. Nada es obligatorio y todo se puede cambiar.',
 w3StartsAt:'Empiezas en A1 · puedes repasar cualquier lección desbloqueada.',
 tabToday:'Hoy',tabCourse:'Curso',tabPractice:'Practicar',tabSettings:'Ajustes',tabsA11y:'Secciones de la app',
 todayTitle:'Hoy',todayGreeting:'¿Practicamos un poco?',todayPaused:'Tienes una clase en pausa.',todayLastSummary:'Última sesión',
 todayProgress:'Lecciones completadas',todayReviews:'Repasos pendientes',
 courseTitle:'Curso A1–C2',courseSub:'Lecciones en orden. Una lección bloqueada se abre al completar la anterior.',
 courseUnitProgress:'{done}/{total} lecciones',courseDone:'Completada',courseLocked:'Bloqueada',courseNew:'Disponible',
 courseShowUnits:'Ver unidades',courseHideUnits:'Ocultar unidades',
 practiceTitle:'Practicar',practiceSub:'Prácticas opcionales. No cambian tu nivel ni tu progreso del curso.',
 practiceSituations:'Situaciones por nivel',practiceDialogue:'Diálogo guiado',practiceOther:'Más prácticas',practiceResources:'Recursos gratuitos',
 settingsTitle:'Ajustes',settingsLanguages:'Idiomas',settingsLanguagesNote:'Idioma que hablas, idioma que aprendes e idioma de la app se guardan por separado.',
 settingsLearning:'Cómo aprendes',settingsVoices:'Voces y narraciones',settingsModels:'Reconocimiento de voz local',settingsAbout:'Acerca de y avisos',
 settingsIntro:'Animación de inicio',settingsIntroOn:'Activada',settingsIntroOff:'Desactivada',settingsWelcomeAgain:'Ver la bienvenida otra vez',
 aboutBody:'Mumu Talk es un prototipo gratuito, sin anuncios ni venta de datos. Funciona sin conexión y no graba audio sin tu permiso explícito.',
 aboutLegal:'El curso no es una certificación MCER. La pronunciación no se evalúa: el texto reconocido no demuestra un error fonético. La app no diagnostica ni etiqueta a nadie. Falta probar la app en iPhone, con Bluetooth y en uso manos libres en dispositivos reales.',
 classClose:'Cerrar clase',classConfirmTitle:'¿Salir de la clase?',classConfirmBody:'Tu progreso ya está guardado.',
 classFinish:'Terminar y guardar',classPauseExit:'Pausar y salir',classKeepGoing:'Seguir con la clase',
 classMore:'Más opciones',classLess:'Menos opciones',classStep:'{n} / {total}',
 micIdle:'Responder con mi voz',micListening:'Te escucho…',micSpeaking:'MUMU está hablando',micProcessing:'Procesando…',
 micUnavailable:'Micrófono no disponible en este dispositivo',micTypeInstead:'Puedes responder por escrito.',
 summaryTitle:'Sesión terminada',summaryBack:'Volver a Hoy',summaryReview:'Ver correcciones',
 stopAll:'Detener voz y micrófono',stopAllA11y:'Detiene de inmediato la voz de MUMU y el micrófono.',
};
const en:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Skip',introA11y:'Mumu Talk start: the Makers Unbound logo turns into MUMU.',
 welcomeStep:'Step {n} of 3',welcomeNext:'Next',welcomeBack:'Back',welcomeLater:'Adjust later',welcomeStart:'Start',
 w1Title:'Hi, I’m MUMU',w1Body:'I’ll join you in short classes for listening and speaking. You decide when each class starts and ends.',
 w2Title:'Your languages',w2Body:'These are three separate choices. You can change them any time in Settings.',
 w2Native:'The language you already speak: explanations and help',w2Target:'The language you want to learn',w2Interface:'The language of buttons and menus',
 w3Title:'How you like to learn',w3Body:'Corrections, instructions, pace and stimulation. Nothing is required and everything can be changed.',
 w3StartsAt:'You start at A1 · you can review any unlocked lesson.',
 tabToday:'Today',tabCourse:'Course',tabPractice:'Practise',tabSettings:'Settings',tabsA11y:'App sections',
 todayTitle:'Today',todayGreeting:'Shall we practise a little?',todayPaused:'You have a paused class.',todayLastSummary:'Last session',
 todayProgress:'Lessons completed',todayReviews:'Reviews due',
 courseTitle:'A1–C2 course',courseSub:'Lessons in order. A locked lesson opens when you complete the one before it.',
 courseUnitProgress:'{done}/{total} lessons',courseDone:'Completed',courseLocked:'Locked',courseNew:'Available',
 courseShowUnits:'Show units',courseHideUnits:'Hide units',
 practiceTitle:'Practise',practiceSub:'Optional practice. It does not change your level or course progress.',
 practiceSituations:'Situations by level',practiceDialogue:'Guided dialogue',practiceOther:'More practice',practiceResources:'Free resources',
 settingsTitle:'Settings',settingsLanguages:'Languages',settingsLanguagesNote:'The language you speak, the language you learn and the app language are saved separately.',
 settingsLearning:'How you learn',settingsVoices:'Voices and narration',settingsModels:'On-device speech recognition',settingsAbout:'About and notices',
 settingsIntro:'Start animation',settingsIntroOn:'On',settingsIntroOff:'Off',settingsWelcomeAgain:'See the welcome again',
 aboutBody:'Mumu Talk is a free prototype, with no ads and no sale of data. It works offline and never records audio without your explicit permission.',
 aboutLegal:'The course is not a CEFR certification. Pronunciation is not assessed: recognised text does not prove a phonetic error. The app does not diagnose or label anyone. iPhone, Bluetooth and hands-free use still need testing on real devices.',
 classClose:'Close class',classConfirmTitle:'Leave the class?',classConfirmBody:'Your progress is already saved.',
 classFinish:'Finish and save',classPauseExit:'Pause and leave',classKeepGoing:'Keep going',
 classMore:'More options',classLess:'Fewer options',classStep:'{n} / {total}',
 micIdle:'Answer with my voice',micListening:'Listening…',micSpeaking:'MUMU is speaking',micProcessing:'Processing…',
 micUnavailable:'Microphone not available on this device',micTypeInstead:'You can type your answer.',
 summaryTitle:'Session finished',summaryBack:'Back to Today',summaryReview:'See corrections',
 stopAll:'Stop voice and microphone',stopAllA11y:'Stops MUMU’s voice and the microphone immediately.',
};
const fr:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Passer',introA11y:'Ouverture de Mumu Talk : le logo de Makers Unbound se transforme en MUMU.',
 welcomeStep:'Étape {n} sur 3',welcomeNext:'Suivant',welcomeBack:'Retour',welcomeLater:'Régler plus tard',welcomeStart:'Commencer',
 w1Title:'Salut, je suis MUMU',w1Body:'Je t’accompagne dans de courtes leçons pour écouter et parler. Tu décides quand chaque leçon commence et se termine.',
 w2Title:'Tes langues',w2Body:'Ce sont trois choix séparés. Tu peux les changer en tout temps dans Réglages.',
 w2Native:'La langue que tu parles déjà : explications et aide',w2Target:'La langue que tu veux apprendre',w2Interface:'La langue des boutons et des menus',
 w3Title:'Ta façon d’apprendre',w3Body:'Corrections, consignes, rythme et stimulation. Rien n’est obligatoire et tout peut changer.',
 w3StartsAt:'Tu commences au niveau A1 · tu peux revoir toute leçon débloquée.',
 tabToday:'Aujourd’hui',tabCourse:'Cours',tabPractice:'Pratique',tabSettings:'Réglages',tabsA11y:'Sections de l’app',
 todayTitle:'Aujourd’hui',todayGreeting:'On pratique un peu?',todayPaused:'Tu as une leçon en pause.',todayLastSummary:'Dernière séance',
 todayProgress:'Leçons terminées',todayReviews:'Révisions à faire',
 courseTitle:'Cours A1–C2',courseSub:'Les leçons sont en ordre. Une leçon verrouillée s’ouvre quand tu termines la précédente.',
 courseUnitProgress:'{done}/{total} leçons',courseDone:'Terminée',courseLocked:'Verrouillée',courseNew:'Disponible',
 courseShowUnits:'Voir les unités',courseHideUnits:'Masquer les unités',
 practiceTitle:'Pratique',practiceSub:'Pratiques facultatives. Elles ne changent ni ton niveau ni ta progression.',
 practiceSituations:'Situations par niveau',practiceDialogue:'Dialogue guidé',practiceOther:'Autres pratiques',practiceResources:'Ressources gratuites',
 settingsTitle:'Réglages',settingsLanguages:'Langues',settingsLanguagesNote:'La langue que tu parles, celle que tu apprends et celle de l’app sont enregistrées séparément.',
 settingsLearning:'Ta façon d’apprendre',settingsVoices:'Voix et narrations',settingsModels:'Reconnaissance vocale locale',settingsAbout:'À propos et avis',
 settingsIntro:'Animation d’ouverture',settingsIntroOn:'Activée',settingsIntroOff:'Désactivée',settingsWelcomeAgain:'Revoir l’accueil',
 aboutBody:'Mumu Talk est un prototype gratuit, sans publicité ni vente de données. L’app fonctionne hors ligne et n’enregistre jamais l’audio sans ta permission explicite.',
 aboutLegal:'Le cours n’est pas une certification CECR. La prononciation n’est pas évaluée : le texte reconnu ne prouve pas une erreur phonétique. L’app ne pose aucun diagnostic ni étiquette. L’iPhone, le Bluetooth et l’usage mains libres restent à tester sur de vrais appareils.',
 classClose:'Fermer la leçon',classConfirmTitle:'Quitter la leçon?',classConfirmBody:'Ta progression est déjà enregistrée.',
 classFinish:'Terminer et enregistrer',classPauseExit:'Mettre en pause et quitter',classKeepGoing:'Continuer la leçon',
 classMore:'Plus d’options',classLess:'Moins d’options',classStep:'{n} / {total}',
 micIdle:'Répondre avec ma voix',micListening:'Je t’écoute…',micSpeaking:'MUMU parle',micProcessing:'Traitement…',
 micUnavailable:'Micro non disponible sur cet appareil',micTypeInstead:'Tu peux répondre par écrit.',
 summaryTitle:'Séance terminée',summaryBack:'Retour à Aujourd’hui',summaryReview:'Voir les corrections',
 stopAll:'Arrêter voix et micro',stopAllA11y:'Arrête immédiatement la voix de MUMU et le micro.',
};
const pt:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Pular',introA11y:'Abertura do Mumu Talk: o logo da Makers Unbound se transforma em MUMU.',
 welcomeStep:'Passo {n} de 3',welcomeNext:'Próximo',welcomeBack:'Voltar',welcomeLater:'Ajustar depois',welcomeStart:'Começar',
 w1Title:'Oi, eu sou o MUMU',w1Body:'Acompanho você em aulas curtas para ouvir e falar. Você decide quando cada aula começa e termina.',
 w2Title:'Seus idiomas',w2Body:'São três escolhas separadas. Você pode mudá-las quando quiser em Ajustes.',
 w2Native:'O idioma que você já fala: explicações e ajuda',w2Target:'O idioma que você quer aprender',w2Interface:'O idioma dos botões e menus',
 w3Title:'Como você prefere aprender',w3Body:'Correções, instruções, ritmo e estímulos. Nada é obrigatório e tudo pode mudar.',
 w3StartsAt:'Você começa no A1 · pode revisar qualquer lição desbloqueada.',
 tabToday:'Hoje',tabCourse:'Curso',tabPractice:'Praticar',tabSettings:'Ajustes',tabsA11y:'Seções do app',
 todayTitle:'Hoje',todayGreeting:'Vamos praticar um pouco?',todayPaused:'Você tem uma aula pausada.',todayLastSummary:'Última sessão',
 todayProgress:'Lições concluídas',todayReviews:'Revisões pendentes',
 courseTitle:'Curso A1–C2',courseSub:'Lições em ordem. Uma lição bloqueada abre quando você conclui a anterior.',
 courseUnitProgress:'{done}/{total} lições',courseDone:'Concluída',courseLocked:'Bloqueada',courseNew:'Disponível',
 courseShowUnits:'Ver unidades',courseHideUnits:'Ocultar unidades',
 practiceTitle:'Praticar',practiceSub:'Práticas opcionais. Não mudam seu nível nem seu progresso no curso.',
 practiceSituations:'Situações por nível',practiceDialogue:'Diálogo guiado',practiceOther:'Mais práticas',practiceResources:'Recursos gratuitos',
 settingsTitle:'Ajustes',settingsLanguages:'Idiomas',settingsLanguagesNote:'O idioma que você fala, o que aprende e o do app são salvos separadamente.',
 settingsLearning:'Como você aprende',settingsVoices:'Vozes e narrações',settingsModels:'Reconhecimento de voz local',settingsAbout:'Sobre e avisos',
 settingsIntro:'Animação de abertura',settingsIntroOn:'Ativada',settingsIntroOff:'Desativada',settingsWelcomeAgain:'Ver as boas-vindas de novo',
 aboutBody:'O Mumu Talk é um protótipo gratuito, sem anúncios nem venda de dados. Funciona sem conexão e nunca grava áudio sem sua permissão explícita.',
 aboutLegal:'O curso não é uma certificação QECR. A pronúncia não é avaliada: o texto reconhecido não prova um erro fonético. O app não faz diagnósticos nem rotula ninguém. Ainda falta testar no iPhone, com Bluetooth e no uso sem as mãos em aparelhos reais.',
 classClose:'Fechar aula',classConfirmTitle:'Sair da aula?',classConfirmBody:'Seu progresso já está salvo.',
 classFinish:'Terminar e salvar',classPauseExit:'Pausar e sair',classKeepGoing:'Continuar a aula',
 classMore:'Mais opções',classLess:'Menos opções',classStep:'{n} / {total}',
 micIdle:'Responder com a minha voz',micListening:'Estou ouvindo…',micSpeaking:'O MUMU está falando',micProcessing:'Processando…',
 micUnavailable:'Microfone indisponível neste aparelho',micTypeInstead:'Você pode responder por escrito.',
 summaryTitle:'Sessão terminada',summaryBack:'Voltar para Hoje',summaryReview:'Ver correções',
 stopAll:'Parar voz e microfone',stopAllA11y:'Para na hora a voz do MUMU e o microfone.',
};
const de:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Überspringen',introA11y:'Start von Mumu Talk: Das Logo von Makers Unbound verwandelt sich in MUMU.',
 welcomeStep:'Schritt {n} von 3',welcomeNext:'Weiter',welcomeBack:'Zurück',welcomeLater:'Später einstellen',welcomeStart:'Loslegen',
 w1Title:'Hallo, ich bin MUMU',w1Body:'Ich begleite dich in kurzen Lektionen zum Hören und Sprechen. Du entscheidest, wann jede Lektion beginnt und endet.',
 w2Title:'Deine Sprachen',w2Body:'Das sind drei getrennte Einstellungen. Du kannst sie jederzeit unter Einstellungen ändern.',
 w2Native:'Die Sprache, die du schon sprichst: Erklärungen und Hilfe',w2Target:'Die Sprache, die du lernen willst',w2Interface:'Die Sprache der Tasten und Menüs',
 w3Title:'So lernst du gern',w3Body:'Korrekturen, Anweisungen, Tempo und Reize. Nichts ist Pflicht, alles lässt sich ändern.',
 w3StartsAt:'Du beginnst bei A1 · du kannst jede freigeschaltete Lektion wiederholen.',
 tabToday:'Heute',tabCourse:'Kurs',tabPractice:'Üben',tabSettings:'Einstellungen',tabsA11y:'Bereiche der App',
 todayTitle:'Heute',todayGreeting:'Wollen wir ein bisschen üben?',todayPaused:'Du hast eine pausierte Lektion.',todayLastSummary:'Letzte Sitzung',
 todayProgress:'Abgeschlossene Lektionen',todayReviews:'Fällige Wiederholungen',
 courseTitle:'Kurs A1–C2',courseSub:'Die Lektionen sind geordnet. Eine gesperrte Lektion öffnet sich, wenn du die vorherige abschließt.',
 courseUnitProgress:'{done}/{total} Lektionen',courseDone:'Abgeschlossen',courseLocked:'Gesperrt',courseNew:'Verfügbar',
 courseShowUnits:'Einheiten zeigen',courseHideUnits:'Einheiten ausblenden',
 practiceTitle:'Üben',practiceSub:'Freiwillige Übungen. Sie ändern weder dein Niveau noch deinen Kursfortschritt.',
 practiceSituations:'Situationen nach Niveau',practiceDialogue:'Geführter Dialog',practiceOther:'Weitere Übungen',practiceResources:'Kostenlose Quellen',
 settingsTitle:'Einstellungen',settingsLanguages:'Sprachen',settingsLanguagesNote:'Deine Sprache, die Lernsprache und die App-Sprache werden getrennt gespeichert.',
 settingsLearning:'So lernst du',settingsVoices:'Stimmen und Ansagen',settingsModels:'Lokale Spracherkennung',settingsAbout:'Info und Hinweise',
 settingsIntro:'Start-Animation',settingsIntroOn:'An',settingsIntroOff:'Aus',settingsWelcomeAgain:'Begrüßung noch einmal ansehen',
 aboutBody:'Mumu Talk ist ein kostenloser Prototyp, ohne Werbung und ohne Datenverkauf. Die App funktioniert offline und nimmt nie ohne deine ausdrückliche Erlaubnis Audio auf.',
 aboutLegal:'Der Kurs ist keine GER-Zertifizierung. Die Aussprache wird nicht bewertet: Erkannter Text beweist keinen Lautfehler. Die App stellt keine Diagnosen und vergibt keine Etiketten. iPhone, Bluetooth und freihändige Nutzung sind auf echten Geräten noch nicht getestet.',
 classClose:'Lektion schließen',classConfirmTitle:'Lektion verlassen?',classConfirmBody:'Dein Fortschritt ist schon gespeichert.',
 classFinish:'Beenden und speichern',classPauseExit:'Pausieren und verlassen',classKeepGoing:'Weitermachen',
 classMore:'Mehr Optionen',classLess:'Weniger Optionen',classStep:'{n} / {total}',
 micIdle:'Mit meiner Stimme antworten',micListening:'Ich höre zu…',micSpeaking:'MUMU spricht',micProcessing:'Wird verarbeitet…',
 micUnavailable:'Mikrofon auf diesem Gerät nicht verfügbar',micTypeInstead:'Du kannst schriftlich antworten.',
 summaryTitle:'Sitzung beendet',summaryBack:'Zurück zu Heute',summaryReview:'Korrekturen ansehen',
 stopAll:'Stimme und Mikro stoppen',stopAllA11y:'Stoppt sofort MUMUs Stimme und das Mikrofon.',
};
const it:MumuTalkUiText={
 brand:'Mumu Talk',byline:'by Makers Unbound',
 introSkip:'Salta',introA11y:'Avvio di Mumu Talk: il logo di Makers Unbound si trasforma in MUMU.',
 welcomeStep:'Passo {n} di 3',welcomeNext:'Avanti',welcomeBack:'Indietro',welcomeLater:'Regola dopo',welcomeStart:'Inizia',
 w1Title:'Ciao, sono MUMU',w1Body:'Ti accompagno in lezioni brevi per ascoltare e parlare. Decidi tu quando ogni lezione inizia e finisce.',
 w2Title:'Le tue lingue',w2Body:'Sono tre scelte separate. Puoi cambiarle quando vuoi in Impostazioni.',
 w2Native:'La lingua che parli già: spiegazioni e aiuto',w2Target:'La lingua che vuoi imparare',w2Interface:'La lingua di pulsanti e menu',
 w3Title:'Come preferisci imparare',w3Body:'Correzioni, istruzioni, ritmo e stimoli. Niente è obbligatorio e tutto si può cambiare.',
 w3StartsAt:'Inizi dall’A1 · puoi ripassare qualsiasi lezione sbloccata.',
 tabToday:'Oggi',tabCourse:'Corso',tabPractice:'Pratica',tabSettings:'Impostazioni',tabsA11y:'Sezioni dell’app',
 todayTitle:'Oggi',todayGreeting:'Facciamo un po’ di pratica?',todayPaused:'Hai una lezione in pausa.',todayLastSummary:'Ultima sessione',
 todayProgress:'Lezioni completate',todayReviews:'Ripassi da fare',
 courseTitle:'Corso A1–C2',courseSub:'Lezioni in ordine. Una lezione bloccata si apre quando completi la precedente.',
 courseUnitProgress:'{done}/{total} lezioni',courseDone:'Completata',courseLocked:'Bloccata',courseNew:'Disponibile',
 courseShowUnits:'Mostra le unità',courseHideUnits:'Nascondi le unità',
 practiceTitle:'Pratica',practiceSub:'Esercizi facoltativi. Non cambiano il tuo livello né i progressi del corso.',
 practiceSituations:'Situazioni per livello',practiceDialogue:'Dialogo guidato',practiceOther:'Altri esercizi',practiceResources:'Risorse gratuite',
 settingsTitle:'Impostazioni',settingsLanguages:'Lingue',settingsLanguagesNote:'La lingua che parli, quella che impari e quella dell’app sono salvate separatamente.',
 settingsLearning:'Come impari',settingsVoices:'Voci e narrazioni',settingsModels:'Riconoscimento vocale locale',settingsAbout:'Informazioni e avvisi',
 settingsIntro:'Animazione iniziale',settingsIntroOn:'Attiva',settingsIntroOff:'Disattiva',settingsWelcomeAgain:'Rivedi il benvenuto',
 aboutBody:'Mumu Talk è un prototipo gratuito, senza pubblicità né vendita di dati. Funziona offline e non registra mai l’audio senza il tuo permesso esplicito.',
 aboutLegal:'Il corso non è una certificazione QCER. La pronuncia non viene valutata: il testo riconosciuto non prova un errore fonetico. L’app non fa diagnosi né etichetta nessuno. iPhone, Bluetooth e uso a mani libere vanno ancora provati su dispositivi reali.',
 classClose:'Chiudi la lezione',classConfirmTitle:'Uscire dalla lezione?',classConfirmBody:'I tuoi progressi sono già salvati.',
 classFinish:'Termina e salva',classPauseExit:'Metti in pausa ed esci',classKeepGoing:'Continua la lezione',
 classMore:'Altre opzioni',classLess:'Meno opzioni',classStep:'{n} / {total}',
 micIdle:'Rispondi con la mia voce',micListening:'Ti ascolto…',micSpeaking:'MUMU sta parlando',micProcessing:'Elaborazione…',
 micUnavailable:'Microfono non disponibile su questo dispositivo',micTypeInstead:'Puoi rispondere per iscritto.',
 summaryTitle:'Sessione terminata',summaryBack:'Torna a Oggi',summaryReview:'Vedi le correzioni',
 stopAll:'Ferma voce e microfono',stopAllA11y:'Ferma subito la voce di MUMU e il microfono.',
};

export const mumuTalkUiTexts:Readonly<Record<TargetLanguage,MumuTalkUiText>>={es,'en-CA':en,'fr-CA':fr,'pt-BR':pt,de,it};
export function mumuTalkUi(language:TargetLanguage):MumuTalkUiText{return mumuTalkUiTexts[language]??es;}
