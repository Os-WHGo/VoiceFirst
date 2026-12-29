/** Mobile integration of the existing authored course and Claude's pure session engine.
 * Foreground, explicit playback/capture, no cloud fallback or acoustic grading.
 */
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AppState,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {courseUnits,unitLessonId,courseLessonStatus,defaultExperiencePreferences,deviceLocalDay,dueObjectiveReviews,lessonsFor,parseVoiceCommand,spokenCommandApproval,voiceCommandProposalPrompt,voiceCommandRetryPrompt,pronunciationReadingFor,readingAidCopy,sessionOpening,sessionNarration,SessionNarrator,resolveSessionVoiceCommand,fasterSessionPlaybackRate,effectivePlaybackRate,voiceChoiceIndex,voiceChoiceConfirmation,voiceChoiceCommandHint,voiceChoiceLabel,summarizeSession,mumuTutorStateFor,mumuTalkUi,languageNameIn,classCommandExamples,type CommandTouch,type CurriculumUnit,type OfflineLesson,type ExperiencePreferences,type LearningSessionEvent,type TargetLanguage,type VoiceCommand} from '@voicefirst/core';
import {useLearningSession} from './use-learning-session';
import {useOnDeviceAnswer} from './use-on-device-answer';
import {playCuratedVoice,stopCuratedVoice} from './curated-voice-output';
import {MumuTutor} from './MumuTutor';
import {onScreenOffChange,onScreenOffStopRequested,screenOffRunning,startScreenOffClass,stopScreenOffClass} from './screen-off-class';
import {color,fill,fonts,GlassPanel,isWeb,LoadingLine,MumuIcon,PlanetScene,ProgressBar,type,useWide,VoiceStatus,type MumuIconName,type VoiceTone, themed} from './mumu-talk-ui';

// Original draft UI copy, pending native-language review like the session engine's copy.
const labels:Record<TargetLanguage,readonly string[]>={
 es:['Curso local · A1 a C2','Empezar sesión','Reanudar','Pausar','Continuar','Responder','Comprobar','Hablar','Detener voz y micrófono','Repetir','Más lento','Pista','Saltar sin penalización','Terminar y guardar','Confirmar respuesta propuesta','Rechazar y repetir','Escuchar instrucciones','Pedir correcciones','Escuchar resumen','Datos locales no disponibles. Se conservaron. Cierra y vuelve a abrir la aplicación para releerlos.','Recuperando progreso…','Pronunciación no evaluada. Política de repaso provisional. Voces del sistema y micrófono requieren validación física offline.','Mostrar ayuda fonética','Ocultar ayuda fonética','Progreso guardado','Repasos vencidos','Modelo','Sesión guardada en el idioma de ayuda'],
 'en-CA':['Local course · A1 to C2','Start session','Resume','Pause','Continue','Answer','Check','Speak','Stop voice and microphone','Repeat','Slower','Hint','Skip without penalty','Finish and save','Confirm proposed answer','Reject and repeat','Hear instructions','Request corrections','Hear summary','Local data unavailable. Preserved. Close and reopen the app to read it again.','Restoring progress…','Pronunciation is not assessed. Provisional review policy. Offline system voices and microphone need physical validation.','Show pronunciation aid','Hide pronunciation aid','Progress saved','Due reviews','Model','Session saved in the help language'],
 'fr-CA':['Cours local · A1 à C2','Commencer','Reprendre','Pause','Continuer','Réponse','Vérifier','Parler','Arrêter la voix et le micro','Répéter','Plus lentement','Indice','Passer sans pénalité','Terminer et enregistrer','Confirmer la réponse proposée','Refuser et répéter','Écouter les consignes','Demander les corrections','Écouter le résumé','Données locales indisponibles, conservées. Fermez puis rouvrez l’application pour les relire.','Restauration…','Prononciation non évaluée. Politique de révision provisoire. Voix et micro hors ligne à valider sur appareil.','Afficher l’aide phonétique','Masquer l’aide phonétique','Progrès enregistré','Révisions dues','Modèle','Séance enregistrée dans la langue d’aide'],
 'pt-BR':['Curso local · A1 a C2','Iniciar sessão','Retomar','Pausar','Continuar','Resposta','Verificar','Falar','Parar voz e microfone','Repetir','Mais devagar','Dica','Pular sem penalidade','Terminar e salvar','Confirmar resposta proposta','Rejeitar e repetir','Ouvir instruções','Pedir correções','Ouvir resumo','Dados locais indisponíveis, preservados. Feche e reabra o aplicativo para reler.','Restaurando…','Pronúncia não avaliada. Política de revisão provisória. Voz e microfone offline precisam de validação física.','Mostrar ajuda fonética','Ocultar ajuda fonética','Progresso salvo','Revisões pendentes','Modelo','Sessão salva no idioma de apoio'],
 de:['Lokaler Kurs · A1 bis C2','Sitzung starten','Fortsetzen','Pause','Weiter','Antwort','Prüfen','Sprechen','Stimme und Mikrofon stoppen','Wiederholen','Langsamer','Hinweis','Ohne Nachteil überspringen','Beenden und speichern','Vorgeschlagene Antwort bestätigen','Ablehnen und wiederholen','Anweisungen hören','Korrekturen anfordern','Zusammenfassung hören','Lokale Daten nicht verfügbar, aber erhalten. App schließen und erneut öffnen.','Fortschritt laden…','Aussprache nicht bewertet. Vorläufige Wiederholungsregeln. Offline-Stimme und Mikrofon müssen am Gerät geprüft werden.','Aussprachehilfe zeigen','Aussprachehilfe verbergen','Fortschritt gespeichert','Fällige Wiederholungen','Beispiel','Sitzung in der Hilfssprache gespeichert'],
 it:['Corso locale · da A1 a C2','Inizia sessione','Riprendi','Pausa','Continua','Risposta','Verifica','Parla','Ferma voce e microfono','Ripeti','Più lentamente','Indizio','Salta senza penalità','Termina e salva','Conferma risposta proposta','Rifiuta e ripeti','Ascolta istruzioni','Chiedi correzioni','Ascolta riepilogo','Dati locali non disponibili, conservati. Chiudi e riapri l’app per rileggerli.','Ripristino…','Pronuncia non valutata. Regole di ripasso provvisorie. Voce e microfono offline da verificare sul dispositivo.','Mostra aiuto fonetico','Nascondi aiuto fonetico','Progresso salvato','Ripassi dovuti','Modello','Sessione salvata nella lingua di aiuto'],
};
/** Wivra-to-VoiceFirst handoff: request Bluetooth routing, but never claim
 * a headset or Meta glasses microphone until the active native input is read.
 * Current Expo ASR integration has no active-route introspection.
 */
const unverifiedInputCopy:Record<TargetLanguage,string>={
 es:'Fuente del micrófono sin verificar. El sistema puede usar el teléfono o los audífonos; no se ha comprobado audio de lentes inteligentes.',
 'en-CA':'Microphone source unverified. The system may use the phone or headset; smart-glasses audio has not been confirmed.',
 'fr-CA':'Source du microphone non vérifiée. Le système peut utiliser le téléphone ou un casque; le micro des lunettes n’est pas confirmé.',
 'pt-BR':'Fonte do microfone não verificada. O sistema pode usar o celular ou fones; o áudio dos óculos não foi confirmado.',
 de:'Mikrofonquelle nicht geprüft. Das System nutzt möglicherweise Telefon oder Headset; eine Brillenaufnahme ist nicht bestätigt.',
 it:'Origine del microfono non verificata. Il sistema può usare telefono o cuffie; l’audio degli occhiali non è confermato.'
};
const processingCopy:Record<TargetLanguage,string>={
 es:'Procesando la respuesta localmente…',
 'en-CA':'Processing the answer locally…',
 'fr-CA':'Traitement local de la réponse…',
 'pt-BR':'Processando a resposta localmente…',
 de:'Antwort wird lokal verarbeitet…',
 it:'Elaborazione locale della risposta…'
};
const commandLabel:Record<TargetLanguage,string>={es:'Comando de voz', 'en-CA':'Voice command','fr-CA':'Commande vocale','pt-BR':'Comando de voz',de:'Sprachbefehl',it:'Comando vocale'};
const offlineModelCopy:Record<TargetLanguage,{target:string;command:string;installed:string;missing:string;unknown:string;prepare:string;check:string}>={
 es:{target:'Voz para responder',command:'Voz para comandos',installed:'modelo local instalado (sin prueba de micrófono)',missing:'falta modelo local',unknown:'modelo local sin verificar',prepare:'Preparar modelo para comandos',check:'Comprobar modelo para comandos'},
 'en-CA':{target:'Answer recognition',command:'Voice commands',installed:'local model installed (mic not tested)',missing:'local model missing',unknown:'local model unverified',prepare:'Prepare command model',check:'Check command model'},
 'fr-CA':{target:'Reconnaissance des réponses',command:'Commandes vocales',installed:'modèle local installé (micro non testé)',missing:'modèle local manquant',unknown:'modèle local non vérifié',prepare:'Préparer le modèle de commandes',check:'Vérifier le modèle de commandes'},
 'pt-BR':{target:'Reconhecimento de respostas',command:'Comandos de voz',installed:'modelo local instalado (microfone não testado)',missing:'modelo local ausente',unknown:'modelo local não verificado',prepare:'Preparar modelo de comandos',check:'Verificar modelo de comandos'},
 de:{target:'Antworterkennung',command:'Sprachbefehle',installed:'lokales Modell installiert (Mikrofon ungeprüft)',missing:'lokales Modell fehlt',unknown:'lokales Modell nicht geprüft',prepare:'Befehlsmodell vorbereiten',check:'Befehlsmodell prüfen'},
 it:{target:'Riconoscimento risposte',command:'Comandi vocali',installed:'modello locale installato (microfono non testato)',missing:'modello locale mancante',unknown:'modello locale non verificato',prepare:'Prepara modello comandi',check:'Verifica modello comandi'},
};
const modelActions:Record<TargetLanguage,readonly [string,string]>={es:['Preparar modelo local (Android)','Comprobar modelo local'],'en-CA':['Prepare local model (Android)','Check local model'],'fr-CA':['Préparer le modèle local (Android)','Vérifier le modèle local'],'pt-BR':['Preparar modelo local (Android)','Verificar modelo local'],de:['Lokales Modell vorbereiten (Android)','Lokales Modell prüfen'],it:['Prepara modello locale (Android)','Verifica modello locale']};
/** Full-sentence, non-ambiguous opt-in spoken confirmation, with a visual fallback. */
const answerConfirmationCopy:Record<TargetLanguage,string>={
 es:'Para aceptar, di confirmar mi respuesta. Para repetir, di rechazar mi respuesta. También puedes usar los botones.',
 'en-CA':'To accept, say confirm my answer. To retry, say reject my answer. You can also use the buttons.',
 'fr-CA':'Pour accepter, dites confirmer ma réponse. Pour recommencer, dites refuser ma réponse. Vous pouvez aussi utiliser les boutons.',
 'pt-BR':'Para aceitar, diga confirmar minha resposta. Para tentar novamente, diga rejeitar minha resposta. Você também pode usar os botões.',
 de:'Zum Bestätigen sage Antwort bestätigen. Zum Wiederholen sage Antwort ablehnen. Du kannst auch die Tasten verwenden.',
 it:'Per accettare, di conferma la mia risposta. Per riprovare, di rifiuta la mia risposta. Puoi anche usare i pulsanti.',
};
const guideCopy:Record<TargetLanguage,{enable:string;disable:string;notice:string;speaking:string;listening:string;unavailable:string}>={
 es:{enable:'Activar guía de voz',disable:'Detener guía de voz',notice:'La guía lee la sesión y puede activar el micrófono al terminar de hablar. Con la pantalla apagada solo sigue si activaste «Clase con pantalla apagada» en Ajustes. Confirma respuestas inciertas mediante una orden de voz explícita o usando la pantalla.',speaking:'El tutor está hablando',listening:'Micrófono activo',unavailable:'La voz no está disponible. Puedes continuar por texto o volver a activar la guía.'},
 'en-CA':{enable:'Enable voice guide',disable:'Stop voice guide',notice:'The guide reads the session and may start the microphone after speaking. With the screen off it only continues if you turned on “Screen-off class” in Settings. Confirm uncertain answers with an explicit voice command or on screen.',speaking:'The tutor is speaking',listening:'Microphone active',unavailable:'Voice is unavailable. Continue with text or enable the guide again.'},
 'fr-CA':{enable:'Activer le guide vocal',disable:'Arrêter le guide vocal',notice:'Le guide lit la séance et peut activer le micro après avoir parlé. Écran éteint, il continue seulement si tu as activé « Cours écran éteint » dans les réglages. Confirmez les réponses incertaines par commande vocale explicite ou à l’écran.',speaking:'Le tuteur parle',listening:'Micro actif',unavailable:'La voix est indisponible. Continuez par écrit ou réactivez le guide.'},
 'pt-BR':{enable:'Ativar guia de voz',disable:'Parar guia de voz',notice:'O guia lê a sessão e pode ativar o microfone depois de falar. Com a tela apagada só continua se você ativou “Aula com a tela apagada” em Ajustes. Confirme respostas incertas com um comando de voz explícito ou na tela.',speaking:'O tutor está falando',listening:'Microfone ativo',unavailable:'Voz indisponível. Continue por texto ou ative o guia novamente.'},
 de:{enable:'Sprachführung aktivieren',disable:'Sprachführung stoppen',notice:'Die Führung liest die Sitzung vor und kann danach das Mikrofon aktivieren. Bei ausgeschaltetem Bildschirm läuft sie nur weiter, wenn du „Unterricht bei ausgeschaltetem Bildschirm“ in den Einstellungen aktiviert hast. Unsichere Antworten mit einem ausdrücklichen Sprachbefehl oder am Bildschirm bestätigen.',speaking:'Der Tutor spricht',listening:'Mikrofon aktiv',unavailable:'Sprache nicht verfügbar. Per Text fortfahren oder die Führung erneut aktivieren.'},
 it:{enable:'Attiva guida vocale',disable:'Ferma guida vocale',notice:'La guida legge la sessione e può attivare il microfono dopo aver parlato. A schermo spento continua solo se hai attivato «Lezione a schermo spento» nelle impostazioni. Conferma le risposte incerte con un comando vocale esplicito oppure sullo schermo.',speaking:'Il tutor sta parlando',listening:'Microfono attivo',unavailable:'Voce non disponibile. Continua per iscritto o riattiva la guida.'},
};
export type CourseScreen='today'|'course'|'models'|'hidden';
/** One mounted instance owns the session, narration and microphones. `screen` picks what it draws in place
 * (Today, Course, the speech-model section of Settings, or nothing); the class and its summary open full screen. */
export function LearningSessionCourse({nativeLanguage,interfaceLanguage=nativeLanguage,target,guideLocale=null,rate=0.88,experience=defaultExperiencePreferences,screen='today',onClassChange,stopSignal=0,showStop=true,extra=null,screenOff=false}:{nativeLanguage:TargetLanguage;interfaceLanguage?:TargetLanguage;target:TargetLanguage;guideLocale?:string|null;rate?:number;experience?:ExperiencePreferences;screen?:CourseScreen;onClassChange?:(visible:boolean)=>void;stopSignal?:number;/** False when the host already shows a global stop control. */showStop?:boolean;/** Host row shown on Today under the voice guide. */extra?:React.ReactNode;/** Learner opted in to keep a guided class running with the screen off (Android). */screenOff?:boolean}){
 const runtime=useLearningSession(target,nativeLanguage,experience);
 const session=runtime.value?.session;
 const known=session?.status!=='finished'&&session?session.known:nativeLanguage;
 // Visual interface follows the interface language; spoken guidance and explanations follow the native language.
 const ui=interfaceLanguage;
 const c=labels[ui];
 const [answer,setAnswer]=useState(''),[speechAnswer,setSpeechAnswer]=useState(false),[audioIssue,setAudioIssue]=useState('');
 const [showReading,setShowReading]=useState(false),[foreground,setForeground]=useState(AppState.currentState==='active');
 const [guideInfoOpen,setGuideInfoOpen]=useState(false);
 const [screenOffOn,setScreenOffOn]=useState(screenOffRunning()),[screenOffIssue,setScreenOffIssue]=useState('');
 // Visible app, or an opt-in screen-off class kept alive by the Android foreground service.
 const awake=foreground||screenOffOn;
 const [heardActivity,setHeardActivity]=useState<string|null>(null);
 const [showLibrary,setShowLibrary]=useState(false);
 const [pendingCommand,setPendingCommand]=useState<{command:VoiceCommand;text:string;sessionId:string;revision:number}|null>(null);
 const [proposedChoice,setProposedChoice]=useState<{sessionId:string;revision:number;activityId:string;optionId:string;optionText:string;index:number}|null>(null);
 const [choiceRetry,setChoiceRetry]=useState(0);
 const [commandRetry,setCommandRetry]=useState(0);
 const [guided,setGuided]=useState(false),[narrating,setNarrating]=useState(false);
 const [playbackRate,setPlaybackRate]=useState(()=>effectivePlaybackRate(rate));
 useEffect(()=>setPlaybackRate(effectivePlaybackRate(rate)),[rate]);
 const guidedRef=useRef(false);guidedRef.current=guided;
 const narrator=useMemo(()=>new SessionNarrator({play:playCuratedVoice,stop:stopCuratedVoice}),[]);
 const epoch=useRef(0),live=useRef(true);
 const requestedNarration=useRef(false);
 const ready=!!session&&session.status==='active'&&!runtime.busy&&!runtime.blocked&&awake;
 const activity=runtime.activities.find(a=>a.id===session?.current?.activityId);
 const current=useRef({ready,id:activity?.id,revision:session?.revision,kind:activity?.kind});current.current={ready,id:activity?.id,revision:session?.revision,kind:activity?.kind};
 const mic=useOnDeviceAnswer(target,(result,id)=>{
  const now=current.current;
  if(!now.ready||id!==`${now.id}:${now.revision}`)return;
  setAnswer(result.text);setSpeechAnswer(true);
  // Native confidence is uncalibrated: submit explicitly as uncertain speech.
  if(guidedRef.current&&now.kind!=='choice'){
   void runtime.transition({type:'answer',response:result.text,source:{kind:'speech',confidence:'unknown'}});
  }
 });
 const commandState=useRef({enabled:false,id:''});
 commandState.current={enabled:!!session&&!runtime.busy&&!runtime.blocked&&awake,id:`${session?.sessionId}:${session?.revision}:command`};
 const commandMic=useOnDeviceAnswer(known,(result,id)=>{
  if(!commandState.current.enabled||id!==commandState.current.id)return;
  if(!session)return;
  const command=parseVoiceCommand(result.text);
  // The current navigation proposal requires a second, deliberate spoken act.
  // This is distinct from confirming a pending learning answer.
  if(pendingCommand&&pendingCommand.sessionId===session.sessionId&&
     pendingCommand.revision===session.revision){
   const approval=spokenCommandApproval(result.text,known);
   if(approval==='cancel'){commandMic.stop();setPendingCommand(null);setCommandRetry(n=>n+1);return;}
   if(approval==='approve'){
    const decision=resolveSessionVoiceCommand(pendingCommand.command,session.status,deviceLocalDay(),
     !!session.current?.pendingConfirmation);
    if(decision.kind==='unsupported'){setPendingCommand(null);setCommandRetry(n=>n+1);return;}
    setPendingCommand(null);
    switch(decision.kind){
     case 'event':send(decision.event);return;
     case 'speed-up':stop();setPlaybackRate(previous=>fasterSessionPlaybackRate(previous));setCommandRetry(n=>n+1);return;
     case 'play-summary':if(summary)play(summary.statements.join(' '),known);return;
     case 'play-current':if(activity)play(activity.cue??activity.model,target);return;
    }
   }
   return; // Unknown words, bare yes/no and answer confirmations are inert.
  }
  const proposed=proposedChoice&&proposedChoice.sessionId===session.sessionId&&
    proposedChoice.revision===session.revision&&proposedChoice.activityId===activity?.id&&
    session.status==='active'&&heardActivity===activity.id;
  // A voice selection is a proposal until the learner explicitly confirms it.
  if(proposed){
   if(command?.type==='CONFIRM_ANSWER'){send({type:'choose',optionId:proposedChoice.optionId});return;}
   if(command?.type==='REJECT_ANSWER'){commandMic.stop();setProposedChoice(null);setChoiceRetry(n=>n+1);return;}
   return;
  }
  if(session.status==='active'&&activity?.kind==='choice'&&heardActivity===activity.id&&
    prompt?.kind==='prompt'&&prompt.activityId===activity.id){
   const index=voiceChoiceIndex(result.text,known,prompt.options?.length??0);
   const option=index!==null?prompt.options?.[index]:undefined;
   if(index!==null&&option){
    setProposedChoice({sessionId:session.sessionId,revision:session.revision,activityId:activity.id,
     optionId:option.id,optionText:option.text,index});
    return;
   }
  }
  if(!command)return;
  const decision=resolveSessionVoiceCommand(command,session.status,deviceLocalDay(),!!session.current?.pendingConfirmation);
  if(decision.kind==='unsupported')return;
  // A second, explicit full-sentence spoken act confirms the *proposal*.
  // The original transcript never auto-grades itself. Screen buttons remain available.
  if(guidedRef.current&&decision.kind==='event'&&
    (decision.event.type==='confirm'||decision.event.type==='reject')){
   send(decision.event);return;
  }
  setPendingCommand({command,text:result.text,sessionId:session.sessionId,revision:session.revision});
 });
 const stop=()=>{epoch.current++;narrator.cancel();mic.stop();commandMic.stop();setNarrating(false);};
 const halt=()=>{guidedRef.current=false;setGuided(false);stop();};
 useEffect(()=>{
  live.current=true;
  const sub=AppState.addEventListener('change',state=>{
   const active=state==='active';setForeground(active);
   if(!active&&!screenOffRunning()){epoch.current++;guidedRef.current=false;setGuided(false);setNarrating(false);narrator.cancel();mic.stop();commandMic.stop();setPendingCommand(null);setProposedChoice(null);setChoiceRetry(0);setCommandRetry(0);}
  });
  return()=>{live.current=false;epoch.current++;guidedRef.current=false;narrator.cancel();mic.stop();commandMic.stop();sub.remove();};
 },[mic.stop,commandMic.stop,narrator]);
 useEffect(()=>{stop();setAnswer('');setSpeechAnswer(false);setShowReading(false);setHeardActivity(null);setPendingCommand(null);setProposedChoice(null);setChoiceRetry(0);setCommandRetry(0);},[activity?.id,session?.sessionId,nativeLanguage]);
 // A just-committed transition can finish after the app moved to the background.
 useEffect(()=>{if(!awake&&!runtime.busy&&session?.status==='active')void runtime.transition({type:'pause'});},[awake,runtime.busy,session?.revision]);
 // Opt-in screen-off class: a microphone foreground service with a persistent "stop" notification runs
 // only while the learner's voice guide drives an active class. Anything else stops it.
 const haltRef=useRef(halt);haltRef.current=halt;
 useEffect(()=>onScreenOffChange(setScreenOffOn),[]);
 useEffect(()=>onScreenOffStopRequested(()=>{if(live.current)haltRef.current();}),[]);
 const wantScreenOff=screenOff&&guided&&session?.status==='active';
 useEffect(()=>{
  if(!wantScreenOff){if(screenOffRunning())void stopScreenOffClass();return;}
  if(screenOffRunning()||!foreground)return;
  const copy=mumuTalkUi(ui);
  void startScreenOffClass({title:copy.screenOffNotifTitle,body:copy.screenOffNotifBody,stop:copy.stopAll,channel:copy.screenOffChannel})
   .then(result=>{if(live.current)setScreenOffIssue(result==='failed'||result==='no-microphone'?copy.screenOffFailed:'');});
 },[wantScreenOff,foreground,ui]);
 useEffect(()=>()=>{void stopScreenOffClass();},[]);
 const send=(event:LearningSessionEvent)=>{stop();requestedNarration.current=['replay','slower','hint'].includes(event.type);setPendingCommand(null);setProposedChoice(null);setChoiceRetry(0);setAnswer('');setSpeechAnswer(false);void runtime.transition(event);};
 const summary=session?summarizeSession(session,runtime.activities,runtime.value?.model):null;
 const prompt=session?sessionOpening(session,runtime.activities).find(o=>o.kind==='prompt'):undefined;
 // Reconstruct the visible prompt after corrections, or immediately after restore.
 const fallback=activity?(activity.instruction?.[known]??activity.meaning[known]):'';
 const instruction=prompt?.kind==='prompt'&&prompt.activityId===activity?.id?prompt.instruction:fallback;
 const messages=runtime.outputs.flatMap(o=>o.kind==='feedback'||o.kind==='message'||o.kind==='hint'||o.kind==='model'||o.kind==='confirm-request'?[o.text]:o.kind==='corrections'?[...o.items]:[]);
 const speech=[...runtime.outputs].reverse().find(o=>'speech' in o&&o.speech);
 const narration=speech&&'speech' in speech?speech.speech:prompt?.kind==='prompt'?prompt.speech:undefined;
 const play=(text:string,language:TargetLanguage,slow=false)=>{
  if(!awake||runtime.blocked||runtime.busy)return;
  halt();setAudioIssue('');setNarrating(true);const token=epoch.current;
  void narrator.run([{text,language,purpose:'target-cue',slower:slow}],playbackRate,()=>{
   if(live.current&&token===epoch.current&&activity?.kind==='choice'&&text===activity.cue&&language===target)setHeardActivity(activity.id);
  }).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);
    // «Continue by text» must be true: without a voice the cue is shown written and the options unlock.
    if(activity?.kind==='choice'&&text===activity.cue&&language===target)setHeardActivity(activity.id);}
  });
 };
 const reading=activity&&guideLocale&&(activity.kind==='listen'||activity.kind==='repeat')?pronunciationReadingFor(activity.model,target,known,guideLocale):null;
 useEffect(()=>{
  if(runtime.busy||!session)return;
  const automatic=guidedRef.current;
  if(!automatic&&!requestedNarration.current)return;
  requestedNarration.current=false;
  if(runtime.blocked||!awake||session.status==='paused')return;
  const originalOutputs=runtime.outputs.length?runtime.outputs:sessionOpening(session,runtime.activities);
  // Failed answers, hints, replay and explicit rejection must leave a listening
  // opportunity. Previously these output-only transitions could strand the guide.
  const repeatRequested=session.status==='active'&&!session.current?.pendingConfirmation&&originalOutputs.some(o=>
   o.kind==='replay'||o.kind==='hint'||o.kind==='model'||
   o.kind==='feedback'&&o.outcome!=='correct'||
   o.kind==='message'&&o.code==='not-heard');
  const followUp=repeatRequested?sessionOpening(session,runtime.activities).find(o=>o.kind==='prompt'):undefined;
  // After rejection, restate the original prompt before listening again.
  const restate=originalOutputs.some(o=>o.kind==='message'&&o.code==='not-heard');
  const outputs=restate&&followUp?[...originalOutputs,followUp]:originalOutputs;
  const lines=sessionNarration(outputs,session.known,target);
  if(session.current?.pendingConfirmation)lines.push({
   text:answerConfirmationCopy[session.known],language:session.known,purpose:'instruction'
  });
  if(!lines.length)return;
  const token=++epoch.current,revision=session.revision;
  mic.stop();commandMic.stop();setAudioIssue('');setNarrating(true);
  void narrator.run(lines,playbackRate,line=>{
   if(!live.current||token!==epoch.current)return;
   if(line.purpose==='target-cue'&&line.activityId===activity?.id&&activity?.kind==='choice'&&line.text===activity.cue&&line.language===target)setHeardActivity(activity.id);
  }).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){
    guidedRef.current=false;setGuided(false);setAudioIssue(guideCopy[ui].unavailable);return;
   }
   if(result.kind!=='completed'||!automatic||!guidedRef.current||!current.current.ready||current.current.revision!==revision)return;
   if(session.current?.pendingConfirmation){
    // Open a separate local command turn only after the answer proposal and
    // its confirmation instructions have finished playing.
    if(commandMic.available)void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
    return;
   }
   const nextPrompt=outputs.find(o=>o.kind==='prompt')??followUp;
   if(!nextPrompt||nextPrompt.kind!=='prompt')return;
   // One explicit awake turn. An uncertain result is proposed, never auto-graded.
   if(nextPrompt.activityKind==='listen'||nextPrompt.activityKind==='choice'){
    if(commandMic.available&&commandMic.model!=='missing')void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
   }else if(mic.available&&mic.model!=='missing')void mic.start(`${activity?.id}:${revision}`,{waitForNativeEnd:true});
  });
 },[runtime.outputs,runtime.busy,guided]);
 // A separately heard, explicit numbered choice is only a *proposal*.
 // Its spoken confirmation must complete before opening a second ASR command turn.
 useEffect(()=>{
  if(!proposedChoice||!guidedRef.current||!awake||runtime.busy||runtime.blocked||
     !session||session.status!=='active'||session.sessionId!==proposedChoice.sessionId||
     session.revision!==proposedChoice.revision||activity?.id!==proposedChoice.activityId||
     heardActivity!==activity.id)return;
  const token=++epoch.current;
  commandMic.stop();setNarrating(true);
  void narrator.run([{text:voiceChoiceConfirmation(known,proposedChoice.index,proposedChoice.optionText),
   language:known,purpose:'instruction'}],playbackRate).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);return;}
   if(result.kind==='completed'&&guidedRef.current&&current.current.ready&&
      current.current.revision===proposedChoice.revision&&commandMic.available&&commandMic.model!=='missing')
      void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
  });
 },[proposedChoice]);
 // A separate, audible confirmation round permits genuine touch-free course
 // navigation while rejecting uncalibrated ASR commands as learning evidence.
 useEffect(()=>{
  if(!pendingCommand||!guidedRef.current||!awake||runtime.busy||runtime.blocked||
     !session||session.sessionId!==pendingCommand.sessionId||
     session.revision!==pendingCommand.revision||session.status==='finished')return;
  const token=++epoch.current;
  commandMic.stop();mic.stop();setNarrating(true);
  void narrator.run([{text:voiceCommandProposalPrompt(known,pendingCommand.command),
   language:known,purpose:'instruction'}],playbackRate).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);return;}
   if(result.kind==='completed'&&guidedRef.current&&awake&&
      session.sessionId===pendingCommand.sessionId&&current.current.revision===pendingCommand.revision&&
      commandMic.available&&commandMic.model!=='missing')
    void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
  });
 },[pendingCommand]);
 useEffect(()=>{
  if(!commandRetry||!guidedRef.current||!awake||runtime.busy||runtime.blocked||
     !session||session.status!=='active'||pendingCommand)return;
  const token=++epoch.current;
  setNarrating(true);
  void narrator.run([{text:voiceCommandRetryPrompt(known),language:known,purpose:'instruction'}],playbackRate).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);return;}
   if(result.kind==='completed'&&guidedRef.current&&current.current.ready&&
      current.current.revision===session.revision&&commandMic.available&&commandMic.model!=='missing')
    void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
  });
 },[commandRetry]);
 useEffect(()=>{
  if(!choiceRetry||!guidedRef.current||!awake||runtime.busy||runtime.blocked||
     !session||session.status!=='active'||activity?.kind!=='choice')return;
  const token=++epoch.current;
  setNarrating(true);
  void narrator.run([{text:voiceChoiceCommandHint(known),language:known,purpose:'instruction'}],playbackRate).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);return;}
   if(result.kind==='completed'&&guidedRef.current&&current.current.ready&&
      current.current.revision===session.revision&&commandMic.available&&commandMic.model!=='missing')
      void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
  });
 },[choiceRetry]);
 const wide=useWide();
 const action=(label:string,fn:()=>void,disabled=runtime.busy||runtime.blocked||!awake,variant:'normal'|'primary'|'quiet'|'stop'='normal',icon?:MumuIconName)=>{
  const fg=disabled?color.disabledText:variant==='primary'?color.onPrimary:variant==='stop'?color.stop:variant==='quiet'?color.accent:color.text;
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,variant==='primary'&&s.primary,variant==='quiet'&&s.quiet,variant==='stop'&&s.stopBtn,disabled&&s.disabled]} onPress={fn}>
   {icon&&<MumuIcon name={icon} size={variant==='stop'?14:20} tint={fg}/>}
   <Text style={[variant==='stop'?s.stopText:s.btnText,{color:fg}]}>{label}</Text>
  </Pressable>;
 };
 /** Square control of the fixed class dock (Repetir / Más lento / Pausar). */
 const tile=(label:string,icon:MumuIconName,fn:()=>void,disabled:boolean)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={fn} style={[s.tile,disabled&&s.tileOff]}>
  <MumuIcon name={icon} size={22} tint={disabled?color.disabledText:color.text}/>
  <Text style={[s.tileText,disabled&&{color:color.disabledText}]}>{label}</Text>
 </Pressable>;
 const notReady=runtime.busy||runtime.blocked||!awake;
 const mumuState=mumuTutorStateFor({sessionStatus:session?.status??null,listening:mic.listening||commandMic.listening,
  processing:mic.capturePhase==='processing'||commandMic.capturePhase==='processing',narrating,outputs:runtime.outputs});
 // --- Mumu Talk V3 layout: the same session instance drives Today, Course, the full-screen class and Settings.
 const u=mumuTalkUi(ui);
 const prevStatus=useRef(session?.status);
 const [summaryFor,setSummaryFor]=useState<string|null>(null);
 const [pausedFor,setPausedFor]=useState<string|null>(null);
 useEffect(()=>{
  // The summary screen opens only for a session that finished while the app was open; a pause taken in class
  // keeps the class open on its paused state until the learner leaves it.
  if(prevStatus.current==='active'&&session?.status==='finished')setSummaryFor(session.sessionId);
  if(prevStatus.current==='active'&&session?.status==='paused')setPausedFor(session.sessionId);
  prevStatus.current=session?.status;
 },[session?.status,session?.sessionId]);
 const showSummary=!!session&&session.status==='finished'&&summaryFor===session.sessionId;
 const pausedInClass=!!session&&session.status==='paused'&&pausedFor===session.sessionId;
 const inClass=session?.status==='active'||pausedInClass;
 const classVisible=inClass||showSummary;
 useEffect(()=>{onClassChange?.(classVisible);},[classVisible]);
 const lastStop=useRef(stopSignal);
 useEffect(()=>{if(stopSignal!==lastStop.current){lastStop.current=stopSignal;halt();}},[stopSignal]);
 const [panel,setPanel]=useState<'class'|'more'|'say'|'finish'>('class');
 const [openLevel,setOpenLevel]=useState<string|null>(null);
 const [allLessons,setAllLessons]=useState<string|null>(null);
 useEffect(()=>{if(!inClass)setPanel('class');},[inClass]);
 const leaveClass=()=>{halt();setPausedFor(null);setPanel('class');};
 const listening=mic.listening||commandMic.listening;
 const processing=mic.capturePhase==='processing'||commandMic.capturePhase==='processing';
 const micLabel=mic.listening?u.stListening:narrating?u.micClosed:mic.capturePhase==='processing'?u.stProcessing:!mic.available||mic.model==='missing'?u.stUnavailable:u.stYourTurn;
 const totalLessons=new Set(runtime.activities.map(a=>a.lessonId)).size;
 const due=runtime.value?dueObjectiveReviews(runtime.value.model,deviceLocalDay()).length:0;
 const languageName=cap(languageNameIn[ui][target]);
 // Course order (level → unit → topic) and where each lesson lives, for Today, the class header and Course.
 const courseIndex=useMemo(()=>{
  const lessons=new Map(lessonsFor(target).map(l=>[l.id,l] as const));
  const order:{unit:CurriculumUnit;lesson:OfflineLesson}[]=[];
  for(const unit of courseUnits)for(const topic of unit.topics){const lesson=lessons.get(unitLessonId(unit,target,topic));if(lesson)order.push({unit,lesson});}
  return {order,byId:new Map(order.map(x=>[x.lesson.id,x] as const))};
 },[target]);
 const progress=runtime.value?.progress;
 const nextLesson=progress?courseIndex.order.find(x=>courseLessonStatus(progress,x.lesson)==='new'):undefined;
 const classLesson=activity?courseIndex.byId.get(activity.lessonId):undefined;
 const stopBar=action(c[8]!,halt,false,'stop','stop');
 const commandButton=session&&session.status!=='finished'&&action(commandLabel[ui],()=>{stop();setPendingCommand(null);void commandMic.start(commandState.current.id);},notReady||!commandMic.available||commandMic.model==='missing','normal','mic');
 const modelNeedsAttention=mic.model==='missing'||(known!==target&&commandMic.model==='missing')||!!mic.issue||(known!==target&&!!commandMic.issue);
 const legal=<Text style={s.note}>{c[21]}</Text>;
 const restoring=<>
  {!runtime.value&&!runtime.blocked&&<LoadingLine label={c[20]!}/>}
  {runtime.blocked&&<View accessibilityRole="alert" style={s.noteBox}><Text style={s.noteWarn}>{c[19]}</Text></View>}
 </>;
 const toggleGuide=()=>{if(guided){halt();return;}stop();guidedRef.current=true;setGuided(true);};
 const guideButton=runtime.value&&action(guided?guideCopy[ui].disable:guideCopy[ui].enable,toggleGuide);
 const guideNotice=<Text style={s.note}>{guideCopy[ui].notice} · {playbackRate.toFixed(2)}×</Text>;
 const modelBlock=<>
  {mic.canDownload&&<View style={s.block}>
   <Text style={s.note}>{offlineModelCopy[ui].target} ({target}): {offlineModelCopy[ui][mic.model]}</Text>
   <View style={s.col}>{action(modelActions[ui][0],()=>{stop();void mic.downloadModel();},undefined,'primary')}{action(modelActions[ui][1],()=>void mic.checkModel())}</View>
  </View>}
  {commandMic.canDownload&&known!==target&&<View style={s.block}>
   <Text style={s.note}>{offlineModelCopy[ui].command} ({known}): {offlineModelCopy[ui][commandMic.model]}</Text>
   <View style={s.col}>{action(offlineModelCopy[ui].prepare,()=>{stop();void commandMic.downloadModel();})}{action(offlineModelCopy[ui].check,()=>void commandMic.checkModel())}</View>
  </View>}
  {!mic.canDownload&&!commandMic.canDownload&&<View style={s.block}><Text style={s.note}>{mic.available?offlineModelCopy[ui][mic.model]:u.stUnavailable}</Text></View>}
  {!!mic.issue&&<Text accessibilityRole="alert" style={s.warning}>{mic.issue}</Text>}
  {!!commandMic.issue&&known!==target&&<Text accessibilityRole="alert" style={s.warning}>{commandMic.issue}</Text>}
 </>;
 const runDecision=(command:VoiceCommand)=>{
  // Revalidate against the current session: recognition and confirmation may be separated by a state change.
  const decision=resolveSessionVoiceCommand(command,session?.status??'finished',deviceLocalDay(),!!session?.current?.pendingConfirmation);
  switch(decision.kind){
   case 'event':send(decision.event);return;
   case 'speed-up':stop();setPlaybackRate(previous=>fasterSessionPlaybackRate(previous));return;
   case 'play-summary':if(summary&&session)play(summary.statements.join(' '),session.known);return;
   case 'play-current':if(activity)play(activity.cue??activity.model,target);return;
   case 'unsupported':return;
  }
 };
 const pendingCommandBlock=pendingCommand&&pendingCommand.sessionId===session?.sessionId&&pendingCommand.revision===session?.revision&&<View style={s.confirmBox}>
  <Text style={s.kicker}>{commandLabel[ui]}</Text>
  <Text style={s.text}>«{pendingCommand.text}»</Text>
  <View style={s.col}>{action(c[14]!,()=>{const command=pendingCommand.command;setPendingCommand(null);runDecision(command);},undefined,'primary')}{action(c[15]!,()=>{stop();setPendingCommand(null);})}</View>
 </View>;
 const messageCards=<View accessibilityLiveRegion="polite" style={s.col}>{runtime.outputs.flatMap((o,i)=>{
  const tone=o.kind==='feedback'?(o.outcome==='correct'?s.msgCorrect:s.msgRetry):o.kind==='hint'?s.msgHint:s.msgInfo;
  // Success, gentle correction and hint carry an icon and a word, not only a colour.
  const tag:[MumuIconName,string,string]|null=o.kind==='feedback'?(o.outcome==='correct'?['check',u.stCorrect,color.correct]:['repeat',u.stRetry,color.warning]):o.kind==='hint'?['chat',u.stHint,color.skyText]:null;
  const texts=o.kind==='feedback'||o.kind==='message'||o.kind==='hint'||o.kind==='model'||o.kind==='confirm-request'?[o.text]:o.kind==='corrections'?[...o.items]:[];
  return texts.map((text,j)=><View key={`${i}-${j}`} style={[s.feedback,tone]}>
   {tag&&j===0&&<View style={s.msgTag}><MumuIcon name={tag[0]} size={16} tint={tag[2]}/><Text style={[s.msgTagText,{color:tag[2]}]}>{tag[1]}</Text></View>}
   <Text style={s.text}>{text}</Text>
  </View>);
 })}</View>;

 // ---- Class (mockups 06–14, 32): no planet, no circle; fixed controls at the bottom.
 const confirming=!!session?.current?.pendingConfirmation||!!(proposedChoice&&proposedChoice.sessionId===session?.sessionId&&proposedChoice.revision===session?.revision&&activity?.id===proposedChoice.activityId);
 const lastFeedback=[...runtime.outputs].reverse().find(o=>o.kind==='feedback');
 const paused=session?.status==='paused';
 const status:[VoiceTone,string]=paused?['paused',u.stPaused]:audioIssue?['unavailable',u.stUnavailable]:listening?['listening',u.stListening]:narrating?['speaking',u.stSpeaking]:
  processing?['processing',u.stProcessing]:confirming?['processing',u.stConfirm]:
  lastFeedback&&lastFeedback.kind==='feedback'?(lastFeedback.outcome==='correct'?['correct',u.stCorrect]:['retry',u.stRetry]):
  runtime.outputs.some(o=>o.kind==='hint')?['hint',u.stHint]:activity?.kind==='choice'&&heardActivity!==activity.id?['idle',u.stListenFirst]:['idle',u.stYourTurn];
 const heading=paused?u.pausedTitle:audioIssue?u.noVoiceTitle:session?.current?.pendingConfirmation?u.proposedTitle:instruction;
 const header=session&&<View style={s.topBar}>
  <Pressable accessibilityRole="button" accessibilityLabel={u.classClose} onPress={()=>{stop();if(paused){leaveClass();return;}setPanel(panel==='finish'?'class':'finish');}} style={s.close}><MumuIcon name="close" size={20} tint={color.text}/></Pressable>
  <View style={{flex:1,minWidth:0}}>
   {!!classLesson&&<Text style={s.kicker} numberOfLines={1}>{classLesson.unit.title[nativeLanguage]} · {classLesson.lesson.band}</Text>}
   <Text style={s.lessonTitle} numberOfLines={2}>{classLesson?.lesson.goal[nativeLanguage]??activity?.goal[known]}</Text>
  </View>
  <View style={s.stepPill}><Text style={s.stepText}>{fill(u.classStep,{n:Math.min(session.position+1,session.queue.length),total:session.queue.length})}</Text></View>
 </View>;
 const track=session&&<View accessibilityRole="progressbar" accessibilityValue={{min:0,max:session.queue.length,now:session.position+1}} style={s.track}><View style={[s.trackFill,{width:`${Math.round((session.position+1)/Math.max(1,session.queue.length)*100)}%`}]}/></View>;
 // One main action per class state: resume, confirm (in the body), listen first, speak (in the body) or continue.
 const needsCue=activity?.kind==='choice'&&heardActivity!==activity.id&&!audioIssue;
 const speakFirst=!!activity&&activity.kind!=='listen'&&activity.kind!=='choice'&&mic.available&&mic.model!=='missing';
 const typedReady=!!activity&&activity.kind!=='listen'&&!!answer.trim();
 const bodyLeads=confirming||speakFirst||typedReady||activity?.kind==='choice'&&!needsCue;
 const phraseShown=!paused&&(activity?.kind==='listen'||activity?.kind==='repeat')&&!session?.current?.pendingConfirmation&&!audioIssue;
 const classBody=session&&inClass&&<>
  <View style={s.mumu}><MumuTutor state={mumuState} speaking={narrating} size={wide?176:150} language={ui}/></View>
  <VoiceStatus tone={status[0]} label={status[1]}/>
  <Text accessibilityRole="header" style={phraseShown?s.instruction:s.heading}>{heading}</Text>
  {paused&&<Text style={s.sub}>{u.pausedBody}</Text>}
  {!paused&&!!audioIssue&&<View style={s.noteBox}><Text style={s.noteWarn}>{audioIssue}</Text></View>}
  {!paused&&(activity?.kind==='listen'||activity?.kind==='repeat')&&<View style={s.phraseCard}>
   <Text style={[s.kicker,{color:color.skyText}]}>{fill(u.listenIn,{language:languageNameIn[ui][target]})}</Text>
   <Text style={[s.phrase,activity.model.length>28&&s.phraseLong]}>{activity.model}</Text>
  </View>}
  {!paused&&activity?.kind==='choice'&&!!audioIssue&&heardActivity===activity.id&&!!activity.cue&&<View style={s.phraseCard}>
   <Text style={[s.kicker,{color:color.skyText}]}>{languageNameIn[ui][target]}</Text>
   <Text style={[s.phrase,activity.cue.length>28&&s.phraseLong]}>{activity.cue}</Text>
  </View>}
  {!paused&&activity?.kind==='choice'&&<View style={s.col}>{(prompt?.kind==='prompt'?prompt.options:undefined)?.map((o,i)=><React.Fragment key={o.id}>{action(`${voiceChoiceLabel(known,i)}: ${o.text}`,()=>send({type:'choose',optionId:o.id}),!ready||heardActivity!==activity.id)}</React.Fragment>)}</View>}
  {!paused&&activity?.kind==='choice'&&<Text style={s.note}>{voiceChoiceCommandHint(known)}</Text>}
  {proposedChoice&&proposedChoice.sessionId===session.sessionId&&proposedChoice.revision===session.revision&&
   activity?.id===proposedChoice.activityId&&<View style={s.confirmBox}>
    <View style={s.msgTag}><MumuIcon name="chat" size={16} tint={color.skyText}/><Text style={[s.kicker,{color:color.skyText}]}>{u.proposedLabel}</Text></View>
    <Text accessibilityLiveRegion="polite" style={s.proposal}>{voiceChoiceConfirmation(known,proposedChoice.index,proposedChoice.optionText)}</Text>
    <View style={s.col}>
     {action(c[14]!,()=>send({type:'choose',optionId:proposedChoice.optionId}),!ready,'primary','check')}
     {action(c[15]!,()=>{commandMic.stop();setProposedChoice(null);setChoiceRetry(n=>n+1);},!ready,'normal','repeat')}
    </View>
   </View>}
  {session.current?.pendingConfirmation&&<View style={s.confirmBox}>
   <View style={s.msgTag}><MumuIcon name="chat" size={16} tint={color.skyText}/><Text style={[s.kicker,{color:color.skyText}]}>{u.proposedLabel}</Text></View>
   <Text style={s.proposal}>{session.current.pendingConfirmation}</Text>
   <Text style={s.note}>{answerConfirmationCopy[known]}</Text>
   <View style={s.col}>{action(c[14]!,()=>send({type:'confirm'}),notReady,'primary','check')}{action(c[15]!,()=>send({type:'reject'}),undefined,'normal','repeat')}</View>
  </View>}
  {!paused&&activity&&activity.kind!=='listen'&&activity.kind!=='choice'&&<View style={s.micRow}>
   <Pressable accessibilityRole="button" accessibilityState={{disabled:!ready||!mic.available||mic.model==='missing'}}
     disabled={!ready||!mic.available||mic.model==='missing'}
     onPress={()=>{if(mic.listening){stop();return;}stop();void mic.start(`${activity.id}:${session.revision}`);}}
     style={[s.micBtn,speakFirst&&!mic.listening&&s.micPrimary,mic.listening&&s.micOn,(!ready||!mic.available||mic.model==='missing')&&s.disabled]}>
    <MumuIcon name={mic.listening?'mic_off':'mic'} size={20} tint={mic.listening||speakFirst?color.onPrimary:(!ready||!mic.available||mic.model==='missing')?color.disabledText:color.text}/>
    <Text style={[s.btnText,{color:mic.listening||speakFirst?color.onPrimary:color.text}]}>{mic.listening?c[8]!:c[7]!}</Text>
   </Pressable>
   <Text accessibilityLiveRegion="polite" style={s.micState}>{micLabel}</Text>
  </View>}
  {!paused&&activity&&activity.kind!=='listen'&&<View style={s.answerRow}>
   <TextInput accessibilityLabel={c[5]} placeholder={u.typeHere} placeholderTextColor={color.secondaryText} style={s.input} value={answer} onChangeText={text=>{setAnswer(text);setSpeechAnswer(false);}} autoCorrect={false}/>
   {action(c[6]!,()=>send({type:'answer',response:answer,source:speechAnswer?{kind:'speech',confidence:'unknown'}:{kind:'typed'}}),!ready||!answer.trim()||activity.kind==='choice'&&heardActivity!==activity.id,answer.trim()&&!speakFirst?'primary':'normal')}
  </View>}
  {!paused&&!!audioIssue&&!guided&&action(u.reactivateGuide,toggleGuide)}
  {messageCards}
  {showReading&&<Text style={s.reading}>{reading?`${reading.reading}\n${reading.approximateSyllables.join(' · ')}\n${reading.prominentSyllableIndex!==null?readingAidCopy[known].emphasis+': '+reading.approximateSyllables[reading.prominentSyllableIndex]+'\n':''}${reading.stressAndArticulation}\n${readingAidCopy[known].disclaimer}`:readingAidCopy[known].unavailable}</Text>}
  {pendingCommandBlock}
  {screenOffOn&&<View style={s.noteBox}><Text style={s.noteWarn}>{u.screenOffActive}</Text></View>}
  {!!screenOffIssue&&<Text accessibilityRole="alert" style={s.warning}>{screenOffIssue}</Text>}
  {narrating&&<Text style={s.noteCenter}>{u.micClosed}</Text>}
  <Text style={s.noteCenter}>{u.notScored}</Text>
  {(mic.available||commandMic.available)&&<Text style={s.noteCenter}>{unverifiedInputCopy[ui]}</Text>}
  {isWeb&&!wide&&<View style={s.noteBox}><Text style={s.noteWarn}>{u.webNoVoice}</Text></View>}
  {session.known!==nativeLanguage&&<Text style={s.warning}>{c[27]}: {session.known}</Text>}
  {!!mic.issue&&<Text accessibilityRole="alert" style={s.warning}>{mic.issue}</Text>}
 </>;
 const dockPrimary=session&&(paused?action(c[2]!,()=>{setPausedFor(session.sessionId);send({type:'resume',day:deviceLocalDay()});},notReady,'primary','play')
  :needsCue&&activity?.cue?action(u.listenNow,()=>play(activity.cue!,target),notReady,'primary','sound')
  :action(c[4]!,()=>send({type:'continue'}),notReady||confirming,bodyLeads?'normal':'primary','arrow'));
 const controls=session&&inClass&&<>
  <View style={s.tiles}>
   {narration?tile(c[9]!,'repeat',()=>play(narration.text,narration.language),notReady||paused):tile(c[16]!,'sound',()=>play(instruction,known),notReady||paused)}
   {narration&&tile(c[10]!,'speed',()=>play(narration.text,narration.language,true),notReady||paused)}
   {paused?tile(c[2]!,'play',()=>{setPausedFor(null);send({type:'resume',day:deviceLocalDay()});},notReady):tile(c[3]!,'pause',()=>send({type:'pause'}),notReady)}
   {tile(u.moreTitle,'folder',()=>{stop();setPanel('more');},paused)}
  </View>
  {/* No voice commands on the web preview: the button only appears where local recognition can exist. */}
  {!isWeb&&commandButton}
  {dockPrimary}
  {stopBar}
 </>;
 const morePanel=session&&<ScrollView style={s.flex} contentContainerStyle={s.panelBody}>
  <Text accessibilityRole="header" style={s.panelTitle}>{u.moreTitle}</Text>
  <Text style={s.sub}>{classLesson?.lesson.goal[nativeLanguage]??activity?.goal[known]} · {fill(u.classStep,{n:Math.min(session.position+1,session.queue.length),total:session.queue.length})}</Text>
  <View style={s.col}>
   {guideButton}
   {guideNotice}
   {action(c[16]!,()=>play(instruction,known),undefined,'normal','sound')}
   {action(c[11]!,()=>{setPanel('class');send({type:'hint'});},notReady)}
   {activity&&(activity.kind==='listen'||activity.kind==='repeat')&&action(showReading?c[23]!:c[22]!,()=>{setShowReading(v=>!v);setPanel('class');})}
   {action(c[17]!,()=>{setPanel('class');send({type:'request-corrections'});},notReady)}
   {action(c[12]!,()=>{setPanel('class');send({type:'skip'});},notReady)}
   {summary&&action(c[18]!,()=>play(summary.statements.join(' '),session.known),undefined,'normal','sound')}
   {action(u.faster,()=>{stop();setPlaybackRate(previous=>fasterSessionPlaybackRate(previous));},notReady,'normal','speed')}
   {activity&&action(u.onlyListen,()=>{setPanel('class');play(activity.cue??activity.model,target);},notReady,'normal','sound')}
   {action(u.whatCanISay,()=>setPanel('say'),false,'normal','chat')}
   {action(c[13]!,()=>setPanel('finish'),false,'quiet')}
  </View>
 </ScrollView>;
 const touchFor:Record<CommandTouch,string>={pauseResume:`${c[3]} / ${c[2]}`,repeat:c[9]!,slowerFaster:`${c[10]} / ${u.faster}`,hint:c[11]!,skip:c[12]!,summary:c[18]!,onlyListen:u.onlyListen,finish:c[13]!,confirmReject:`${c[14]} / ${c[15]}`};
 const sayPanel=<ScrollView style={s.flex} contentContainerStyle={s.panelBody}>
  <Text accessibilityRole="header" style={s.panelTitle}>{u.sayTitle}</Text>
  <Text style={s.sub}>{u.saySub}</Text>
  <View style={s.listCard}>{classCommandExamples[known].map((row,i)=><View key={row.touch} style={[s.sayRow,i>0&&s.sayRowSep]}>
   <View style={s.num}><Text style={s.numText}>{String(i+1).padStart(2,'0')}</Text></View>
   <View style={{flex:1}}><Text style={s.sayPhrase}>{row.phrases.map(p=>`«${p.charAt(0).toLocaleUpperCase()}${p.slice(1)}»`).join(' / ')}</Text><Text style={s.note}>{touchFor[row.touch]}</Text></View>
  </View>)}</View>
  <Text style={s.note}>{u.sayHow}</Text>
 </ScrollView>;
 const finishPanel=session&&<ScrollView style={s.flex} contentContainerStyle={s.panelBody}>
  <Text accessibilityRole="header" style={[s.panelTitle,{textAlign:'center'}]}>{u.finishTitle}</Text>
  <Text style={[s.sub,{textAlign:'center'}]}>{u.finishBody}</Text>
  <View style={s.cardBox}>
   <Text style={s.lessonTitle}>{classLesson?.lesson.goal[nativeLanguage]??activity?.goal[known]}</Text>
   <Text style={s.note}>{classLesson?`${classLesson.unit.title[nativeLanguage]} · `:''}{fill(u.classStep,{n:Math.min(session.position+1,session.queue.length),total:session.queue.length})}</Text>
  </View>
  <View style={s.col}>
   {action(c[13]!,()=>{setPanel('class');send({type:'finish'});},notReady,'primary')}
   {action(u.keepPracticing,()=>setPanel('class'),false)}
  </View>
  <View style={s.noteBox}><Text style={s.noteWarn}>{u.finishNote}</Text></View>
 </ScrollView>;
 const subHeader=(title:string)=><View style={s.subHead}>
  <Pressable accessibilityRole="button" accessibilityLabel={u.backToClass} onPress={()=>setPanel(panel==='say'?'more':'class')} style={s.close}><MumuIcon name="chevron" size={20} tint={color.text} style={{transform:[{rotate:'180deg'}]}}/></Pressable>
  <Text style={[s.lessonTitle,{flex:1,textAlign:'center'}]} numberOfLines={1}>{title}</Text>
  <View style={s.stepPill}><Text style={s.stepText}>{u.betaShort.toUpperCase()}</Text></View>
 </View>;
 const classScreen=session&&inClass&&<View style={s.classRoot}>
  {panel==='class'&&<View style={[s.flex,wide&&s.classWide]}>
   <View style={s.flex}>
    <View style={[s.classHead,wide&&s.classHeadWide]}>{header}{track}</View>
    <ScrollView style={s.flex} contentContainerStyle={[s.classBody,wide&&s.classBodyWide]} keyboardShouldPersistTaps="handled">{classBody}</ScrollView>
   </View>
   <View style={[s.dock,wide&&s.dockWide]}>
    {wide&&<><Text style={s.dockBrand}>{u.brand}</Text><Text style={s.kicker}>{u.classControlsKicker}</Text><Text style={s.dockTitle}>{u.asideKicker}</Text><Text style={s.note}>{u.classControlsSub}</Text></>}
    {controls}
    {wide&&isWeb&&<View style={s.noteBox}><Text style={s.noteWarn}>{u.webNoVoice}</Text></View>}
   </View>
  </View>}
  {panel!=='class'&&<>
   <View style={s.classHead}>{subHeader(panel==='more'?u.moreTitle:panel==='say'?u.sayTitle:c[13]!)}</View>
   <View style={[s.flex,wide&&s.panelWide]}>{panel==='more'?morePanel:panel==='say'?sayPanel:finishPanel}</View>
   <View style={[s.dock,wide&&s.panelWide]}>{stopBar}</View>
  </>}
 </View>;

 // Completed class: a saved-state line with icon and words, what was practised, and one main action kept in view.
 const summaryScreen=showSummary&&session&&summary&&<View style={s.classRoot}>
  <ScrollView style={s.flex} contentContainerStyle={[s.summaryBody,wide&&s.panelWide]}>
   <View style={s.mumu}><MumuTutor state="despedida" speaking={narrating} size={wide?190:160} language={ui}/></View>
   <VoiceStatus tone="correct" label={u.summaryKicker}/>
   <Text accessibilityRole="header" style={[s.panelTitle,{textAlign:'center'}]}>{u.summaryTitle}</Text>
   <View style={s.cardBox}>
    <Text style={s.kicker}>{u.summaryPracticed}</Text>
    {summary.statements.map((text,i)=><Text style={s.text} key={i}>{text}</Text>)}
   </View>
   {messageCards}
   {action(c[18]!,()=>play(summary.statements.join(' '),session.known),undefined,'normal','sound')}
   <View style={s.noteBox}><Text style={s.noteWarn}>{u.summaryCefr} {c[21]}</Text></View>
  </ScrollView>
  <View style={[s.dock,wide&&s.panelWide]}>
   {action(u.summaryBack,()=>{halt();setSummaryFor(null);},false,'primary','arrow')}
   {stopBar}
  </View>
 </View>;

 // ---- Today (mockup 04): Planeta MUMU scene, next lesson and its level progress, one main action, then secondary items.
 const focusLesson=paused?classLesson:nextLesson;
 const levelRows=focusLesson?courseIndex.order.filter(x=>x.unit.level===focusLesson.unit.level):[];
 const levelDone=levelRows.filter(x=>runtime.value?.progress.completed.includes(x.lesson.id)).length;
 const today=<View style={s.wrap}>
  <PlanetScene height={wide?300:280} bleed={wide?0:24} lift={runtime.value?40:0} label={fill(u.planetLine,{language:languageNameIn[ui][target]})}><MumuTutor state={mumuState} speaking={narrating} size={wide?208:184} language={ui}/></PlanetScene>
  {restoring}
  {/* The lesson panel rises over the bottom of the scene: frosted where glass helps, opaque in the calm view. */}
  {runtime.value&&<GlassPanel style={[s.lessonPanel,wide&&s.lessonPanelWide]}>
   <View style={s.nextBox}>
    <Text style={s.kicker}>{paused?u.todayPaused:nextLesson?fill(u.nextLesson,{level:nextLesson.lesson.band}):u.lastSession}</Text>
    {paused&&classLesson?<Text style={s.nextTitle}>{classLesson.lesson.goal[nativeLanguage]}</Text>
     :nextLesson?<Text style={s.nextTitle}>{nextLesson.lesson.goal[nativeLanguage]}</Text>:<Text style={s.text}>{u.allDone}</Text>}
    {!paused&&nextLesson&&<Text style={s.sub}>{nextLesson.unit.title[nativeLanguage]} · {(n=>n===1?u.activitiesOne:fill(u.activities,{n}))(runtime.activities.filter(a=>a.lessonId===nextLesson.lesson.id).length)}</Text>}
   </View>
   {focusLesson&&<View style={s.levelProgress}>
    <View style={s.levelProgressHead}>
     <Text style={s.levelProgressLabel}>{fill(u.levelTitle,{level:focusLesson.unit.level})}</Text>
     <Text style={s.note}>{fill(u.unitProgress,{done:levelDone,total:levelRows.length})}</Text>
    </View>
    <ProgressBar value={levelDone} total={levelRows.length} label={`${fill(u.levelTitle,{level:focusLesson.unit.level})}: ${fill(u.unitProgress,{done:levelDone,total:levelRows.length})}`}/>
   </View>}
   <View style={wide?s.startWide:undefined}>
    {(!session||session.status==='finished')&&action(c[1]!,()=>{stop();void runtime.transition('start');},notReady,'primary','play')}
    {paused&&action(c[2]!,()=>{setPausedFor(session!.sessionId);send({type:'resume',day:deviceLocalDay()});},notReady,'primary','play')}
   </View>
  </GlassPanel>}
  {runtime.value&&<Text style={s.note}>{u.statLessons}: {runtime.value.progress.completed.length}/{totalLessons} · {u.statReviews}: {due}</Text>}
  {runtime.value&&<Pressable accessibilityRole="switch" accessibilityState={{checked:guided,disabled:notReady}} disabled={notReady} accessibilityHint={u.guideSub} onPress={toggleGuide} style={s.guideRow}>
   <Text style={[s.guideTitle]}>{guided?guideCopy[ui].disable:guideCopy[ui].enable}</Text>
   <View style={[s.switch,guided&&s.switchOn]}><View style={[s.knob,guided&&s.knobOn]}/></View>
  </Pressable>}
  {runtime.value&&<View style={s.guideInfo}>
   <Text style={s.note}>{screenOff?u.guideSubScreenOff:u.guideSub} · {playbackRate.toFixed(2)}×</Text>
   <Pressable accessibilityRole="button" accessibilityState={{expanded:guideInfoOpen}} onPress={()=>setGuideInfoOpen(v=>!v)} hitSlop={8} style={s.infoLink}><Text style={s.infoLinkText}>{guideInfoOpen?u.lessInfo:u.moreInfo}</Text></Pressable>
  </View>}
  {runtime.value&&guideInfoOpen&&<Text style={s.note}>{guideCopy[ui].notice}</Text>}
  {!!screenOffIssue&&<Text accessibilityRole="alert" style={s.warning}>{screenOffIssue}</Text>}
  {extra}
  {session&&session.known!==nativeLanguage&&session.status!=='finished'&&<Text style={s.warning}>{c[27]}: {session.known}</Text>}
  {session&&summary&&session.status==='finished'&&!showSummary?<View style={s.cardBox}>
   <Text style={s.kicker}>{u.lastSession}</Text>
   {summary.statements.map((text,i)=><Text style={s.text} key={i}>{text}</Text>)}
   {action(c[18]!,()=>play(summary.statements.join(' '),session.known),undefined,'normal','sound')}
  </View>:runtime.value&&!session&&<Text style={s.note}>{u.summaryLater}</Text>}
  {paused&&commandButton}
  {pendingCommandBlock}
  {!classVisible&&messageCards}
  {modelNeedsAttention&&modelBlock}
  {!!audioIssue&&<Text style={s.warning}>{audioIssue}</Text>}
  {showStop&&stopBar}
  {legal}
 </View>;

 // ---- Course (mockup 05): levels → units → lessons, with status icons and text.
 const levels=[...new Set(courseUnits.map(unit=>unit.level))];
 const currentLevel=nextLesson?.unit.level??levels[0];
 const course=<View style={s.wrap}>
  {restoring}
  {runtime.value&&<View style={s.courseStats}>
   <View style={{flex:1}}><Text style={s.statNum}>{runtime.value.progress.completed.length}<Text style={s.statOf}>/{totalLessons}</Text></Text><Text style={s.note}>{u.courseDoneLabel}</Text></View>
   <View style={s.duePill}><Text style={s.duePillText}>{(due===1?u.reviewsDueOne:fill(u.reviewsDue,{n:due})).toUpperCase()}</Text></View>
  </View>}
  {runtime.value&&levels.map(level=>{
   const rows=courseIndex.order.filter(x=>x.unit.level===level);
   const done=rows.filter(x=>runtime.value!.progress.completed.includes(x.lesson.id)).length;
   const open=(openLevel??currentLevel)===level;
   const units=[...new Map(rows.map(x=>[x.unit.id,x.unit] as const)).values()];
   return <View key={level} style={s.level}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpenLevel(open?'':level)} style={s.levelHead}>
     <View style={s.levelBadge}><Text style={s.levelBadgeText}>{level}</Text></View>
     <View style={{flex:1}}>
      <Text style={s.lessonTitle}>{fill(u.levelTitle,{level})}</Text>
      <Text style={s.note}>{fill(u.unitProgress,{done,total:rows.length})}</Text>
     </View>
     <MumuIcon name="chevron" size={18} tint={color.secondaryText} style={{transform:[{rotate:open?'90deg':'0deg'}]}}/>
    </Pressable>
    {open&&units.map(unit=>{
     const lessons=rows.filter(x=>x.unit.id===unit.id).map(x=>x.lesson);
     const shown=allLessons===unit.id?lessons:lessons.slice(0,3);
     return <View key={unit.id} style={s.unit}>
      <Text style={s.unitTitle}>{unit.level} · {unit.title[nativeLanguage]}</Text>
      <Text style={s.note}>{fill(u.unitProgress,{done:lessons.filter(l=>runtime.value!.progress.completed.includes(l.id)).length,total:lessons.length})}</Text>
      {shown.map(lesson=>{
       const status=courseLessonStatus(runtime.value!.progress,lesson);
       const isDone=status==='completed',locked=status==='locked';
       const label=isDone?u.lessonDone:locked?u.lessonLocked:u.lessonNew;
       return <Pressable key={lesson.id} accessibilityRole="button" accessibilityState={{disabled:notReady||locked}} accessibilityLabel={`${lesson.band} · ${lesson.goal[nativeLanguage]} · ${label}`}
         disabled={notReady||locked} onPress={()=>{stop();void runtime.transition({type:'start-lesson',lessonId:lesson.id});}} style={s.lesson}>
        <View style={[s.lessonIcon,isDone&&s.lessonIconDone,locked&&s.lessonIconLocked]}><MumuIcon name={isDone?'check':locked?'lock':'play'} size={18} tint={isDone?color.correct:locked?color.disabledText:color.accent}/></View>
        <View style={{flex:1}}><Text style={[s.lessonText,locked&&{color:color.disabledText}]}>{lesson.goal[nativeLanguage]}</Text><Text style={s.note}>{label}</Text></View>
       </Pressable>;})}
      {lessons.length>3&&<Pressable accessibilityRole="button" onPress={()=>setAllLessons(allLessons===unit.id?null:unit.id)} style={s.linkBtn}><Text style={s.link}>{allLessons===unit.id?u.showLess:fill(u.showAll,{n:lessons.length})}</Text></Pressable>}
     </View>;})}
   </View>;})}
 </View>;

 return <>
  {screen==='today'&&today}
  {screen==='course'&&course}
  {screen==='models'&&<View style={s.wrap}>{modelBlock}</View>}
  <Modal visible={classVisible} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(showSummary){halt();setSummaryFor(null);}else if(panel!=='class')setPanel('class');else if(paused)leaveClass();else{stop();setPanel('finish');}}}>
   <View style={s.modal}>{classScreen}{summaryScreen}</View>
  </Modal>
 </>;
}
const cap=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);
const s=themed(()=>StyleSheet.create({
 flex:{flex:1},wrap:{gap:16},
 block:{gap:8,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:16,padding:16},
 cardBox:{gap:8,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:16,padding:16,alignSelf:'stretch'},
 text:{...type.body,color:color.text},sub:{...type.body,color:color.secondaryText},
 kicker:{...type.kicker,color:color.secondaryText},
 heading:{...type.title,fontSize:28,lineHeight:34,color:color.text,textAlign:'center'},
 instruction:{...type.body,fontSize:16,lineHeight:24,color:color.secondaryText,textAlign:'center'},
 levelProgress:{gap:8},levelProgressHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',gap:8},
 levelProgressLabel:{...type.label,color:color.text},
 phraseCard:{alignSelf:'stretch',backgroundColor:color.primaryTint,borderRadius:16,paddingVertical:16,paddingHorizontal:16,alignItems:'center',gap:8},
 phrase:{...type.phrase,color:color.text,textAlign:'center'},phraseLong:{fontSize:28,lineHeight:34},
 proposal:{...type.title,color:color.text},
 reading:{...type.body,color:color.text,backgroundColor:color.rowFill,borderRadius:8,padding:12,alignSelf:'stretch'},
 feedback:{gap:4,borderRadius:8,padding:12,borderLeftWidth:3,alignSelf:'stretch'},msgTag:{flexDirection:'row',alignItems:'center',gap:8},msgTagText:{...type.label},
 msgCorrect:{backgroundColor:color.correctTint,borderLeftColor:color.correct},msgRetry:{backgroundColor:color.warningTint,borderLeftColor:color.warning},
 msgHint:{backgroundColor:color.primaryTint,borderLeftColor:color.skyStrong},msgInfo:{backgroundColor:color.rowFill,borderLeftColor:color.border},
 warning:{...type.small,color:color.warning},note:{...type.small,color:color.secondaryText},
 noteCenter:{...type.small,color:color.secondaryText,textAlign:'center'},
 noteBox:{alignSelf:'stretch',backgroundColor:color.warningTint,borderLeftWidth:3,borderLeftColor:color.warning,borderRadius:6,paddingVertical:8,paddingHorizontal:12},
 noteWarn:{...type.small,color:color.warning},
 col:{gap:8,alignSelf:'stretch'},
 button:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:12,paddingVertical:12,paddingHorizontal:16,minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
 btnText:{...type.label,textAlign:'center',flexShrink:1},
 primary:{backgroundColor:color.primary,borderColor:color.primary,minHeight:56},
 quiet:{backgroundColor:'transparent',borderColor:'transparent',minHeight:48},
 disabled:{backgroundColor:color.disabled,borderColor:color.border},
 stopBtn:{borderColor:color.stopBorder,borderWidth:1.5,minHeight:48},stopText:{...type.label,textAlign:'center',flexShrink:1},
 tiles:{flexDirection:'row',gap:8},
 tile:{flex:1,minHeight:56,borderRadius:12,backgroundColor:color.tile,alignItems:'center',justifyContent:'center',gap:4,paddingVertical:8,paddingHorizontal:4},
 tileOff:{backgroundColor:color.disabled},tileText:{...type.label,fontSize:13,lineHeight:20,color:color.text,textAlign:'center'},
 micRow:{alignItems:'center',gap:8,alignSelf:'stretch'},
 micBtn:{minHeight:56,borderRadius:12,borderWidth:1,borderColor:color.border,backgroundColor:color.surface,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:24,alignSelf:'stretch'},
 micPrimary:{backgroundColor:color.primary,borderColor:color.primary},micOn:{backgroundColor:color.correct,borderColor:color.correct},
 micState:{...type.small,color:color.secondaryText,textAlign:'center'},half:{flex:1},
 input:{flex:1,borderColor:color.inputBorder,borderWidth:1,borderRadius:12,paddingHorizontal:16,minHeight:56,color:color.text,...type.body,backgroundColor:color.surface},
 answerRow:{flexDirection:'row',gap:8,alignSelf:'stretch',alignItems:'center'},
 confirmBox:{gap:8,alignSelf:'stretch',borderColor:color.border,borderWidth:1,borderLeftWidth:3,borderLeftColor:color.skyStrong,borderRadius:12,padding:16,backgroundColor:color.surface},
 modal:{flex:1,backgroundColor:color.background},classRoot:{flex:1,backgroundColor:color.background},
 classHead:{paddingHorizontal:24,paddingTop:16,gap:8},classHeadWide:{paddingHorizontal:40,paddingTop:24},
 topBar:{flexDirection:'row',alignItems:'center',gap:12},
 close:{width:48,height:48,borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:color.surface,borderWidth:1,borderColor:color.border},
 lessonTitle:{...type.label,fontSize:16,color:color.text},
 stepPill:{backgroundColor:color.tile,borderRadius:8,paddingHorizontal:8,paddingVertical:4},stepText:{...type.caption,fontFamily:fonts.regularBold,color:color.secondaryText},
 track:{height:5,borderRadius:3,backgroundColor:color.border,overflow:'hidden'},trackFill:{height:5,borderRadius:3,backgroundColor:color.skyStrong},
 subHead:{flexDirection:'row',alignItems:'center',gap:8,minHeight:56},
 classBody:{paddingHorizontal:24,paddingTop:16,paddingBottom:24,gap:16,alignItems:'center'},
 classBodyWide:{maxWidth:760,width:'100%',alignSelf:'center',paddingTop:24},
 classWide:{flexDirection:'row'},
 mumu:{alignItems:'center',justifyContent:'center',alignSelf:'center'},
 dock:{gap:8,paddingHorizontal:24,paddingTop:8,paddingBottom:16,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border,backgroundColor:color.surface},
 dockWide:{width:370,borderTopWidth:0,borderLeftWidth:StyleSheet.hairlineWidth,borderLeftColor:color.border,paddingTop:24,paddingHorizontal:24},
 dockBrand:{...type.label,color:color.text},dockTitle:{...type.title,color:color.text},
 dockRow:{flexDirection:'row',gap:8},
 panelBody:{paddingHorizontal:24,paddingTop:8,paddingBottom:24,gap:16},
 panelWide:{maxWidth:640,width:'100%',alignSelf:'center'},
 panelTitle:{...type.screen,color:color.text},
 listCard:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:16,paddingHorizontal:16},
 sayRow:{flexDirection:'row',gap:12,alignItems:'center',paddingVertical:8},sayRowSep:{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border},
 num:{width:38,height:38,borderRadius:8,backgroundColor:color.primaryTint,alignItems:'center',justifyContent:'center'},numText:{...type.label,fontSize:13,color:color.text},
 sayPhrase:{...type.label,color:color.text},
 summaryBody:{padding:24,gap:16,paddingTop:32},
 planetLine:{...type.caption,fontFamily:fonts.regularBold,color:color.secondaryText,marginTop:-6},
 nextBox:{gap:4},lessonPanel:{marginTop:-56,gap:16},lessonPanelWide:{marginHorizontal:24},nextTitle:{...type.title,fontSize:28,lineHeight:34,color:color.text},
 startWide:{alignSelf:'flex-start',minWidth:240},
 stats:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:color.border,paddingVertical:8},
 stat:{flex:1,gap:2},statSep:{borderLeftWidth:StyleSheet.hairlineWidth,borderLeftColor:color.border,paddingLeft:16},
 statNum:{...type.title,color:color.text},statOf:{...type.body,color:color.secondaryText},
 guideRow:{minHeight:56,flexDirection:'row',alignItems:'center',gap:12},
 guideInfo:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:8},infoLink:{minHeight:48,justifyContent:'center'},infoLinkText:{color:color.accent,fontFamily:'Nunito-Bold',fontSize:13},
 guideTitle:{...type.label,color:color.text,flex:1},
 switch:{width:48,height:28,borderRadius:14,backgroundColor:color.switchOff,padding:4,justifyContent:'center'},switchOn:{backgroundColor:color.skyStrong},
 knob:{width:20,height:20,borderRadius:10,backgroundColor:color.surface},knobOn:{alignSelf:'flex-end'},
 courseStats:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:16,padding:16},
 duePill:{backgroundColor:color.primaryTint,borderRadius:8,paddingHorizontal:8,paddingVertical:8},duePillText:{...type.caption,fontFamily:fonts.regularBold,color:color.text,letterSpacing:0.5},
 level:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:16,overflow:'hidden'},
 levelHead:{flexDirection:'row',alignItems:'center',gap:12,padding:16,minHeight:56},
 levelBadge:{minWidth:40,height:34,borderRadius:8,backgroundColor:color.primaryTint,alignItems:'center',justifyContent:'center',paddingHorizontal:8},
 levelBadgeText:{...type.label,color:color.text},
 unit:{paddingHorizontal:16,paddingBottom:12,gap:4,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border,paddingTop:8},
 unitTitle:{...type.label,color:color.text},
 lesson:{flexDirection:'row',alignItems:'center',gap:12,minHeight:56,paddingVertical:8},
 lessonIcon:{width:36,height:36,borderRadius:8,backgroundColor:color.coralTint,alignItems:'center',justifyContent:'center'},
 lessonIconDone:{backgroundColor:color.correctTint},lessonIconLocked:{backgroundColor:color.disabled},
 lessonText:{...type.label,color:color.text},
 linkBtn:{minHeight:48,justifyContent:'center'},link:{...type.label,color:color.accent},
}));
