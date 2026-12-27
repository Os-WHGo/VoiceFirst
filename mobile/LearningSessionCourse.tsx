/** Mobile integration of the existing authored course and Claude's pure session engine.
 * Foreground, explicit playback/capture, no cloud fallback or acoustic grading.
 */
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AppState,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {courseUnits,unitLessonId,courseLessonStatus,defaultExperiencePreferences,deviceLocalDay,dueObjectiveReviews,lessonsFor,parseVoiceCommand,spokenCommandApproval,voiceCommandProposalPrompt,voiceCommandRetryPrompt,pronunciationReadingFor,readingAidCopy,sessionOpening,sessionNarration,SessionNarrator,resolveSessionVoiceCommand,fasterSessionPlaybackRate,effectivePlaybackRate,voiceChoiceIndex,voiceChoiceConfirmation,voiceChoiceCommandHint,voiceChoiceLabel,summarizeSession,mumuTutorStateFor,mumuTalkUi,type ExperiencePreferences,type LearningSessionEvent,type TargetLanguage,type VoiceCommand} from '@voicefirst/core';
import {useLearningSession} from './use-learning-session';
import {useOnDeviceAnswer} from './use-on-device-answer';
import {playCuratedVoice,stopCuratedVoice} from './curated-voice-output';
import {MumuTutor} from './MumuTutor';
import {color,fill} from './mumu-talk-ui';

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
 es:{enable:'Activar guía de voz',disable:'Detener guía de voz',notice:'La guía lee la sesión y puede activar el micrófono al terminar de hablar. Solo funciona con la app abierta. Confirma respuestas inciertas mediante una orden de voz explícita o usando la pantalla.',speaking:'El tutor está hablando',listening:'Micrófono activo',unavailable:'La voz no está disponible. Puedes continuar por texto o volver a activar la guía.'},
 'en-CA':{enable:'Enable voice guide',disable:'Stop voice guide',notice:'The guide reads the session and may start the microphone after speaking. It works only while the app is open. Confirm uncertain answers with an explicit voice command or on screen.',speaking:'The tutor is speaking',listening:'Microphone active',unavailable:'Voice is unavailable. Continue with text or enable the guide again.'},
 'fr-CA':{enable:'Activer le guide vocal',disable:'Arrêter le guide vocal',notice:'Le guide lit la séance et peut activer le micro après avoir parlé. L’application doit rester ouverte. Confirmez les réponses incertaines par commande vocale explicite ou à l’écran.',speaking:'Le tuteur parle',listening:'Micro actif',unavailable:'La voix est indisponible. Continuez par écrit ou réactivez le guide.'},
 'pt-BR':{enable:'Ativar guia de voz',disable:'Parar guia de voz',notice:'O guia lê a sessão e pode ativar o microfone depois de falar. O aplicativo deve permanecer aberto. Confirme respostas incertas com um comando de voz explícito ou na tela.',speaking:'O tutor está falando',listening:'Microfone ativo',unavailable:'Voz indisponível. Continue por texto ou ative o guia novamente.'},
 de:{enable:'Sprachführung aktivieren',disable:'Sprachführung stoppen',notice:'Die Führung liest die Sitzung vor und kann danach das Mikrofon aktivieren. Die App muss geöffnet bleiben. Unsichere Antworten mit einem ausdrücklichen Sprachbefehl oder am Bildschirm bestätigen.',speaking:'Der Tutor spricht',listening:'Mikrofon aktiv',unavailable:'Sprache nicht verfügbar. Per Text fortfahren oder die Führung erneut aktivieren.'},
 it:{enable:'Attiva guida vocale',disable:'Ferma guida vocale',notice:'La guida legge la sessione e può attivare il microfono dopo aver parlato. L’app deve restare aperta. Conferma le risposte incerte con un comando vocale esplicito oppure sullo schermo.',speaking:'Il tutor sta parlando',listening:'Microfono attivo',unavailable:'Voce non disponibile. Continua per iscritto o riattiva la guida.'},
};
export type CourseScreen='today'|'course'|'models'|'hidden';
/** One mounted instance owns the session, narration and microphones. `screen` picks what it draws in place
 * (Today, Course, the speech-model section of Settings, or nothing); the class and its summary open full screen. */
export function LearningSessionCourse({nativeLanguage,interfaceLanguage=nativeLanguage,target,guideLocale=null,rate=0.88,experience=defaultExperiencePreferences,screen='today',onClassChange,stopSignal=0,showStop=true}:{nativeLanguage:TargetLanguage;interfaceLanguage?:TargetLanguage;target:TargetLanguage;guideLocale?:string|null;rate?:number;experience?:ExperiencePreferences;screen?:CourseScreen;onClassChange?:(visible:boolean)=>void;stopSignal?:number;/** False when the host already shows a global stop control. */showStop?:boolean}){
 const runtime=useLearningSession(target,nativeLanguage,experience);
 const session=runtime.value?.session;
 const known=session?.status!=='finished'&&session?session.known:nativeLanguage;
 // Visual interface follows the interface language; spoken guidance and explanations follow the native language.
 const ui=interfaceLanguage;
 const c=labels[ui];
 const [answer,setAnswer]=useState(''),[speechAnswer,setSpeechAnswer]=useState(false),[audioIssue,setAudioIssue]=useState('');
 const [showReading,setShowReading]=useState(false),[foreground,setForeground]=useState(AppState.currentState==='active');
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
 const ready=!!session&&session.status==='active'&&!runtime.busy&&!runtime.blocked&&foreground;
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
 commandState.current={enabled:!!session&&!runtime.busy&&!runtime.blocked&&foreground,id:`${session?.sessionId}:${session?.revision}:command`};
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
   if(!active){epoch.current++;guidedRef.current=false;setGuided(false);setNarrating(false);narrator.cancel();mic.stop();commandMic.stop();setPendingCommand(null);setProposedChoice(null);setChoiceRetry(0);setCommandRetry(0);}
  });
  return()=>{live.current=false;epoch.current++;guidedRef.current=false;narrator.cancel();mic.stop();commandMic.stop();sub.remove();};
 },[mic.stop,commandMic.stop,narrator]);
 useEffect(()=>{stop();setAnswer('');setSpeechAnswer(false);setShowReading(false);setHeardActivity(null);setPendingCommand(null);setProposedChoice(null);setChoiceRetry(0);setCommandRetry(0);},[activity?.id,session?.sessionId,nativeLanguage]);
 // A just-committed transition can finish after the app moved to the background.
 useEffect(()=>{if(!foreground&&!runtime.busy&&session?.status==='active')void runtime.transition({type:'pause'});},[foreground,runtime.busy,session?.revision]);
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
  if(!foreground||runtime.blocked||runtime.busy)return;
  halt();setAudioIssue('');setNarrating(true);const token=epoch.current;
  void narrator.run([{text,language,purpose:'target-cue',slower:slow}],playbackRate,()=>{
   if(live.current&&token===epoch.current&&activity?.kind==='choice'&&text===activity.cue&&language===target)setHeardActivity(activity.id);
  }).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);if(result.kind==='failed')setAudioIssue(guideCopy[ui].unavailable);
  });
 };
 const reading=activity&&guideLocale&&(activity.kind==='listen'||activity.kind==='repeat')?pronunciationReadingFor(activity.model,target,known,guideLocale):null;
 useEffect(()=>{
  if(runtime.busy||!session)return;
  const automatic=guidedRef.current;
  if(!automatic&&!requestedNarration.current)return;
  requestedNarration.current=false;
  if(runtime.blocked||!foreground||session.status==='paused')return;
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
   // One explicit foreground turn. An uncertain result is proposed, never auto-graded.
   if(nextPrompt.activityKind==='listen'||nextPrompt.activityKind==='choice'){
    if(commandMic.available&&commandMic.model!=='missing')void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
   }else if(mic.available&&mic.model!=='missing')void mic.start(`${activity?.id}:${revision}`,{waitForNativeEnd:true});
  });
 },[runtime.outputs,runtime.busy,guided]);
 // A separately heard, explicit numbered choice is only a *proposal*.
 // Its spoken confirmation must complete before opening a second ASR command turn.
 useEffect(()=>{
  if(!proposedChoice||!guidedRef.current||!foreground||runtime.busy||runtime.blocked||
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
  if(!pendingCommand||!guidedRef.current||!foreground||runtime.busy||runtime.blocked||
     !session||session.sessionId!==pendingCommand.sessionId||
     session.revision!==pendingCommand.revision||session.status==='finished')return;
  const token=++epoch.current;
  commandMic.stop();mic.stop();setNarrating(true);
  void narrator.run([{text:voiceCommandProposalPrompt(known,pendingCommand.command),
   language:known,purpose:'instruction'}],playbackRate).then(result=>{
   if(!live.current||token!==epoch.current)return;
   setNarrating(false);
   if(result.kind==='failed'){setAudioIssue(guideCopy[ui].unavailable);return;}
   if(result.kind==='completed'&&guidedRef.current&&foreground&&
      session.sessionId===pendingCommand.sessionId&&current.current.revision===pendingCommand.revision&&
      commandMic.available&&commandMic.model!=='missing')
    void commandMic.start(commandState.current.id,{waitForNativeEnd:true});
  });
 },[pendingCommand]);
 useEffect(()=>{
  if(!commandRetry||!guidedRef.current||!foreground||runtime.busy||runtime.blocked||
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
  if(!choiceRetry||!guidedRef.current||!foreground||runtime.busy||runtime.blocked||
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
 const action=(label:string,fn:()=>void,disabled=runtime.busy||runtime.blocked||!foreground,variant:'normal'|'primary'|'quiet'|'stop'='normal')=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,variant==='primary'&&s.primary,variant==='quiet'&&s.quiet,variant==='stop'&&s.stopBtn,disabled&&s.disabled]} onPress={fn}><Text style={variant==='primary'?s.primaryText:variant==='quiet'?s.quietText:variant==='stop'?s.stopText:s.text}>{label}</Text></Pressable>;
 const notReady=runtime.busy||runtime.blocked||!foreground;
 const mumuState=mumuTutorStateFor({sessionStatus:session?.status??null,listening:mic.listening||commandMic.listening,
  processing:mic.capturePhase==='processing'||commandMic.capturePhase==='processing',narrating,outputs:runtime.outputs});
 // --- Mumu Talk layout: the same session instance drives Today, Course, the full-screen class and Settings.
 const u=mumuTalkUi(ui);
 const prevStatus=useRef(session?.status);
 const [summaryFor,setSummaryFor]=useState<string|null>(null);
 useEffect(()=>{
  // The summary screen opens only for a session that finished while the app was open.
  if(prevStatus.current==='active'&&session?.status==='finished')setSummaryFor(session.sessionId);
  prevStatus.current=session?.status;
 },[session?.status,session?.sessionId]);
 const showSummary=!!session&&session.status==='finished'&&summaryFor===session.sessionId;
 const inClass=session?.status==='active';
 const classVisible=inClass||showSummary;
 useEffect(()=>{onClassChange?.(classVisible);},[classVisible]);
 const lastStop=useRef(stopSignal);
 useEffect(()=>{if(stopSignal!==lastStop.current){lastStop.current=stopSignal;halt();}},[stopSignal]);
 const [more,setMore]=useState(false),[confirmClose,setConfirmClose]=useState(false);
 const [openLevel,setOpenLevel]=useState<string|null>(null);
 useEffect(()=>{if(!inClass){setConfirmClose(false);setMore(false);}},[inClass]);
 const listening=mic.listening||commandMic.listening;
 const processing=mic.capturePhase==='processing'||commandMic.capturePhase==='processing';
 const statusLine=listening?guideCopy[ui].listening:narrating?guideCopy[ui].speaking:processing?processingCopy[ui]:'';
 const micLabel=mic.listening?u.micListening:narrating?u.micSpeaking:mic.capturePhase==='processing'?u.micProcessing:!mic.available||mic.model==='missing'?u.micUnavailable:u.micIdle;
 const totalLessons=new Set(runtime.activities.map(a=>a.lessonId)).size;
 const due=runtime.value?dueObjectiveReviews(runtime.value.model,deviceLocalDay()).length:0;
 const stopBar=action(c[8]!,halt,false,'stop');
 const commandButton=session&&session.status!=='finished'&&action(commandLabel[ui],()=>{stop();setPendingCommand(null);void commandMic.start(commandState.current.id);},notReady||!commandMic.available||commandMic.model==='missing','quiet');
 const modelNeedsAttention=mic.model==='missing'||(known!==target&&commandMic.model==='missing')||!!mic.issue||(known!==target&&!!commandMic.issue);
 const legal=<Text style={s.note}>{c[21]}</Text>;
 const restoring=<>
  {!runtime.value&&!runtime.blocked&&<Text style={s.text}>{c[20]}</Text>}
  {runtime.blocked&&<Text accessibilityRole="alert" style={s.warning}>{c[19]}</Text>}
 </>;
 const guideToggle=runtime.value&&<>
  {action(guided?guideCopy[ui].disable:guideCopy[ui].enable,()=>{if(guided){halt();return;}stop();guidedRef.current=true;setGuided(true);})}
  <Text style={s.note}>{guideCopy[ui].notice} · {playbackRate.toFixed(2)}×</Text>
 </>;
 const modelBlock=<>
  {mic.canDownload&&<View style={s.block}>
   <Text style={s.note}>{offlineModelCopy[ui].target} ({target}): {offlineModelCopy[ui][mic.model]}</Text>
   <View style={s.row}>{action(modelActions[ui][0],()=>{stop();void mic.downloadModel();})}{action(modelActions[ui][1],()=>void mic.checkModel())}</View>
  </View>}
  {commandMic.canDownload&&known!==target&&<View style={s.block}>
   <Text style={s.note}>{offlineModelCopy[ui].command} ({known}): {offlineModelCopy[ui][commandMic.model]}</Text>
   <View style={s.row}>{action(offlineModelCopy[ui].prepare,()=>{stop();void commandMic.downloadModel();})}{action(offlineModelCopy[ui].check,()=>void commandMic.checkModel())}</View>
  </View>}
  {!mic.canDownload&&!commandMic.canDownload&&<Text style={s.note}>{mic.available?offlineModelCopy[ui][mic.model]:u.micUnavailable}</Text>}
  {!!mic.issue&&<Text accessibilityRole="alert" style={s.warning}>{mic.issue}</Text>}
  {!!commandMic.issue&&known!==target&&<Text accessibilityRole="alert" style={s.warning}>{commandMic.issue}</Text>}
 </>;
 const pendingCommandBlock=pendingCommand&&pendingCommand.sessionId===session?.sessionId&&pendingCommand.revision===session?.revision&&<View style={s.block}>
  <Text style={s.text}>{commandLabel[ui]}: {pendingCommand.text}</Text>
  <View style={s.row}>{action(c[14]!,()=>{
   // Revalidate against the current session: recognition and confirmation may be separated by a state change.
   const decision=resolveSessionVoiceCommand(pendingCommand.command,session?.status??'finished',deviceLocalDay(),!!session?.current?.pendingConfirmation);
   setPendingCommand(null);
   switch(decision.kind){
    case 'event':send(decision.event);return;
    case 'speed-up':stop();setPlaybackRate(previous=>fasterSessionPlaybackRate(previous));return;
    case 'play-summary':if(summary&&session)play(summary.statements.join(' '),session.known);return;
    case 'play-current':if(activity)play(activity.cue??activity.model,target);return;
    case 'unsupported':return;
   }
  })}{action(c[15]!,()=>{stop();setPendingCommand(null);})}</View>
 </View>;

 const classScreen=session?.status==='active'&&<View style={s.classRoot}>
  <View style={s.topBar}>
   <Pressable accessibilityRole="button" accessibilityLabel={u.classClose} onPress={()=>{stop();setConfirmClose(v=>!v);}} style={s.close}><Text style={s.closeText}>✕</Text></Pressable>
   <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:session.queue.length,now:session.position+1}} style={s.track}><View style={[s.trackFill,{width:`${Math.round((session.position+1)/Math.max(1,session.queue.length)*100)}%`}]}/></View>
   <Text style={s.stepCount}>{fill(u.classStep,{n:session.position+1,total:session.queue.length})}</Text>
  </View>
  {confirmClose&&<View style={s.sheet}>
   <Text accessibilityRole="header" style={s.sheetTitle}>{u.classConfirmTitle}</Text>
   <Text style={s.note}>{u.classConfirmBody}</Text>
   {action(c[13]!,()=>{setConfirmClose(false);send({type:'finish'});},notReady,'primary')}
   {action(u.classPauseExit,()=>{setConfirmClose(false);send({type:'pause'});},notReady)}
   {action(u.classKeepGoing,()=>setConfirmClose(false),false,'quiet')}
  </View>}
  <ScrollView style={s.classScroll} contentContainerStyle={s.classBody} keyboardShouldPersistTaps="handled">
   <View style={s.mumuStage}><MumuTutor state={mumuState} speaking={narrating} size={168} language={ui}/></View>
   <Text accessibilityLiveRegion="polite" style={s.status}>{statusLine}</Text>
   {(mic.available||commandMic.available)&&<Text style={s.note}>{unverifiedInputCopy[ui]}</Text>}
   <Text style={s.step}>{activity?.goal[known]}</Text>
   <Text style={s.phrase}>{instruction}</Text>
   {(activity?.kind==='listen'||activity?.kind==='repeat')&&<View style={s.focus}><Text style={s.model}>{activity.model}</Text></View>}
   {activity?.kind==='choice'&&<View style={s.col}>{(prompt?.kind==='prompt'?prompt.options:undefined)?.map((o,i)=><React.Fragment key={o.id}>{action(`${voiceChoiceLabel(known,i)}: ${o.text}`,()=>send({type:'choose',optionId:o.id}),!ready||heardActivity!==activity.id)}</React.Fragment>)}</View>}
   {activity?.kind==='choice'&&<Text style={s.note}>{voiceChoiceCommandHint(known)}</Text>}
   {proposedChoice&&proposedChoice.sessionId===session.sessionId&&proposedChoice.revision===session.revision&&
    activity?.id===proposedChoice.activityId&&<View style={s.confirmBox}>
     <Text accessibilityLiveRegion="polite" style={s.phrase}>{voiceChoiceConfirmation(known,proposedChoice.index,proposedChoice.optionText)}</Text>
     <View style={s.row}>
      {action(c[14]!,()=>send({type:'choose',optionId:proposedChoice.optionId}),!ready,'primary')}
      {action(c[15]!,()=>{commandMic.stop();setProposedChoice(null);setChoiceRetry(n=>n+1);},!ready)}
     </View>
    </View>}
   {session.current?.pendingConfirmation&&<View style={s.confirmBox}>
    <Text style={s.phrase}>{session.current.pendingConfirmation}</Text>
    <Text style={s.note}>{answerConfirmationCopy[known]}</Text>
    <View style={s.row}>{action(c[14]!,()=>send({type:'confirm'}),notReady,'primary')}{action(c[15]!,()=>send({type:'reject'}))}</View>
   </View>}
   {activity&&activity.kind!=='listen'&&<View style={s.answerRow}>
    <TextInput accessibilityLabel={c[5]} placeholder={c[5]} placeholderTextColor="#8E8AB8" style={s.input} value={answer} onChangeText={text=>{setAnswer(text);setSpeechAnswer(false);}} autoCorrect={false}/>
    {action(c[6]!,()=>send({type:'answer',response:answer,source:speechAnswer?{kind:'speech',confidence:'unknown'}:{kind:'typed'}}),!ready||!answer.trim()||activity.kind==='choice'&&heardActivity!==activity.id)}
   </View>}
   <View accessibilityLiveRegion="polite">{messages.map((text,i)=><Text style={s.feedback} key={i}>{text}</Text>)}</View>
   {showReading&&<Text style={s.text}>{reading?`${reading.reading}\n${reading.approximateSyllables.join(' · ')}\n${reading.prominentSyllableIndex!==null?readingAidCopy[known].emphasis+': '+reading.approximateSyllables[reading.prominentSyllableIndex]+'\n':''}${reading.stressAndArticulation}\n${readingAidCopy[known].disclaimer}`:readingAidCopy[known].unavailable}</Text>}
   {pendingCommandBlock}
   {session.known!==nativeLanguage&&<Text style={s.warning}>{c[27]}: {session.known}</Text>}
   {!!audioIssue&&<Text style={s.warning}>{audioIssue}</Text>}
   {!!mic.issue&&<Text accessibilityRole="alert" style={s.warning}>{mic.issue}</Text>}
  </ScrollView>
  <View style={s.dock}>
   {activity&&activity.kind!=='listen'&&activity.kind!=='choice'&&<Pressable accessibilityRole="button" accessibilityState={{disabled:!ready||!mic.available||mic.model==='missing'}}
     disabled={!ready||!mic.available||mic.model==='missing'}
     onPress={()=>{if(mic.listening){stop();return;}stop();void mic.start(`${activity.id}:${session.revision}`);}}
     style={[s.mic,mic.listening&&s.micOn,narrating&&s.micBusy,(!ready||!mic.available||mic.model==='missing')&&s.disabled]}>
    <View style={[s.micDot,mic.listening&&s.micDotOn]}/>
    <Text style={s.micText}>{mic.listening?c[8]!:c[7]!}</Text>
   </Pressable>}
   {activity&&activity.kind!=='listen'&&activity.kind!=='choice'&&<Text accessibilityLiveRegion="polite" style={s.micState}>{micLabel}</Text>}
   {activity&&activity.kind!=='listen'&&(!mic.available||mic.model==='missing')&&<Text style={s.note}>{u.micTypeInstead}</Text>}
   <View style={s.dockRow}>
    {narration?action(c[9]!,()=>play(narration.text,narration.language)):action(c[16]!,()=>play(instruction,known))}
    {narration&&action(c[10]!,()=>play(narration.text,narration.language,true))}
    {action(c[4]!,()=>send({type:'continue'}),notReady,'primary')}
   </View>
   <View style={s.dockRow}>
    {commandButton&&<View style={s.half}>{commandButton}</View>}
    <View style={s.half}>{action(more?u.classLess:u.classMore,()=>setMore(v=>!v),false,'quiet')}</View>
   </View>
   {more&&<View style={s.moreGrid}>
    {action(c[16]!,()=>play(instruction,known))}
    {action(c[11]!,()=>send({type:'hint'}),notReady)}
    {action(c[12]!,()=>send({type:'skip'}),notReady)}
    {action(c[17]!,()=>send({type:'request-corrections'}),notReady)}
    {action(c[3]!,()=>send({type:'pause'}),notReady)}
    {activity&&(activity.kind==='listen'||activity.kind==='repeat')&&action(showReading?c[23]!:c[22]!,()=>setShowReading(v=>!v))}
    {guideToggle}
   </View>}
   {stopBar}
  </View>
 </View>;

 const summaryScreen=showSummary&&session&&summary&&<ScrollView style={s.classRoot} contentContainerStyle={s.summaryBody}>
  <View style={s.mumuStage}><MumuTutor state="despedida" speaking={narrating} size={176} language={ui}/></View>
  <Text accessibilityRole="header" style={s.sheetTitle}>{u.summaryTitle}</Text>
  {summary.statements.map((text,i)=><Text style={s.text} key={i}>{text}</Text>)}
  <View accessibilityLiveRegion="polite">{messages.map((text,i)=><Text style={s.feedback} key={i}>{text}</Text>)}</View>
  {action(c[18]!,()=>play(summary.statements.join(' '),session.known))}
  {action(u.summaryBack,()=>{halt();setSummaryFor(null);},false,'primary')}
  {stopBar}
  {legal}
 </ScrollView>;

 const today=<View style={s.wrap}>
  <View style={s.hero}>
   <View style={s.halo}><MumuTutor state={mumuState} speaking={narrating} size={176} language={ui}/></View>
   <Text accessibilityRole="header" style={s.heroTitle}>{session?.status==='paused'?u.todayPaused:u.todayGreeting}</Text>
   {restoring}
   {runtime.value&&(!session||session.status==='finished')&&action(c[1]!,()=>{stop();void runtime.transition('start');},notReady,'primary')}
   {session?.status==='paused'&&action(c[2]!,()=>send({type:'resume',day:deviceLocalDay()}),notReady,'primary')}
  </View>
  {runtime.value&&<View style={s.stats}>
   <View style={s.stat}><Text style={s.statNum}>{runtime.value.progress.completed.length}<Text style={s.statOf}> / {totalLessons}</Text></Text><Text style={s.note}>{u.todayProgress}</Text></View>
   <View style={s.stat}><Text style={s.statNum}>{due}</Text><Text style={s.note}>{u.todayReviews}</Text></View>
  </View>}
  {guideToggle}
  {session&&session.known!==nativeLanguage&&session.status!=='finished'&&<Text style={s.warning}>{c[27]}: {session.known}</Text>}
  {session&&summary&&session.status==='finished'&&!showSummary&&<View style={s.block}>
   <Text style={s.step}>{u.todayLastSummary}</Text>
   {summary.statements.map((text,i)=><Text style={s.text} key={i}>{text}</Text>)}
   {action(c[18]!,()=>play(summary.statements.join(' '),session.known))}
  </View>}
  {session?.status==='paused'&&commandButton}
  {pendingCommandBlock}
  {!classVisible&&messages.length>0&&<View accessibilityLiveRegion="polite">{messages.map((text,i)=><Text style={s.feedback} key={i}>{text}</Text>)}</View>}
  {modelNeedsAttention&&modelBlock}
  {!!audioIssue&&<Text style={s.warning}>{audioIssue}</Text>}
  {showStop&&stopBar}
  {legal}
 </View>;

 const levels=[...new Set(courseUnits.map(unit=>unit.level))];
 const course=<View style={s.wrap}>
  <Text accessibilityRole="header" style={s.title}>{u.courseTitle}</Text>
  <Text style={s.note}>{u.courseSub}</Text>
  {restoring}
  {runtime.value&&levels.map(level=>{
   const units=courseUnits.filter(unit=>unit.level===level).map(unit=>({unit,lessons:unit.topics.map(topic=>lessonsFor(target).find(l=>l.id===unitLessonId(unit,target,topic))).filter(l=>l!==undefined)}));
   const all=units.flatMap(x=>x.lessons);
   const done=all.filter(l=>runtime.value!.progress.completed.includes(l.id)).length;
   const open=openLevel===level;
   return <View key={level} style={s.level}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpenLevel(open?null:level)} style={s.levelHead}>
     <Text style={s.levelBadge}>{level}</Text>
     <View style={{flex:1}}>
      <View style={s.levelTrack}><View style={[s.levelFill,{width:`${all.length?Math.round(done/all.length*100):0}%`}]}/></View>
      <Text style={s.note}>{fill(u.courseUnitProgress,{done,total:all.length})}</Text>
     </View>
     <Text style={s.chev}>{open?'▾':'▸'}</Text>
    </Pressable>
    {open&&units.map(({unit,lessons})=><View key={unit.id} style={s.unit}>
     <Text style={s.unitTitle}>{unit.title[nativeLanguage]} · {lessons.filter(l=>runtime.value!.progress.completed.includes(l.id)).length}/{lessons.length}</Text>
     {lessons.map(lesson=>{
      const status=courseLessonStatus(runtime.value!.progress,lesson);
      const isDone=runtime.value!.progress.completed.includes(lesson.id);
      const locked=status==='locked';
      return <Pressable key={lesson.id} accessibilityRole="button" accessibilityState={{disabled:notReady||locked}} accessibilityLabel={`${lesson.band} · ${lesson.goal[nativeLanguage]} · ${isDone?u.courseDone:locked?u.courseLocked:u.courseNew}`}
        disabled={notReady||locked} onPress={()=>{stop();void runtime.transition({type:'start-lesson',lessonId:lesson.id});}} style={[s.lesson,locked&&s.lessonLocked]}>
       <Text style={[s.lessonMark,isDone&&s.lessonDone]}>{isDone?'✓':locked?'🔒':'•'}</Text>
       <Text style={s.lessonText}>{lesson.goal[nativeLanguage]}</Text>
       <Text style={s.lessonState}>{isDone?u.courseDone:locked?u.courseLocked:u.courseNew}</Text>
      </Pressable>;})}
    </View>)}
   </View>;})}
 </View>;

 return <>
  {screen==='today'&&today}
  {screen==='course'&&course}
  {screen==='models'&&<View style={s.wrap}>{modelBlock}</View>}
  <Modal visible={classVisible} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(showSummary){halt();setSummaryFor(null);}else{stop();setConfirmClose(true);}}}>
   <View style={s.modal}>{classScreen}{summaryScreen}</View>
  </Modal>
 </>;
}
const s=StyleSheet.create({
 wrap:{gap:14},block:{gap:10,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:20,padding:16},
 title:{color:color.text,fontSize:24,fontWeight:'800'},text:{color:color.text,fontSize:16,lineHeight:23},
 phrase:{color:color.cream,fontSize:19,lineHeight:27,textAlign:'center'},step:{color:color.lavender,fontSize:14,fontWeight:'700',lineHeight:20,textAlign:'center'},
 status:{color:color.sky,fontSize:15,fontWeight:'700',minHeight:22,textAlign:'center'},
 feedback:{color:color.text,fontSize:15,lineHeight:22,backgroundColor:'#1B2352',borderRadius:14,padding:12,marginTop:6},
 track:{flex:1,height:8,borderRadius:4,backgroundColor:'#26306A',overflow:'hidden'},trackFill:{height:8,borderRadius:4,backgroundColor:color.sky},
 focus:{backgroundColor:color.bgDeep,borderColor:color.violet,borderWidth:1,borderRadius:22,paddingVertical:24,paddingHorizontal:16,alignItems:'center',alignSelf:'stretch'},
 model:{color:color.text,fontSize:30,lineHeight:38,fontWeight:'800',textAlign:'center'},
 primary:{backgroundColor:color.sky,borderColor:color.sky},primaryText:{color:color.onSky,fontSize:16,fontWeight:'800',lineHeight:22,textAlign:'center'},
 quiet:{backgroundColor:'transparent',borderColor:color.border},quietText:{color:color.muted,fontSize:15,lineHeight:21,textAlign:'center',fontWeight:'600'},
 warning:{color:color.warning,fontSize:14,lineHeight:21},note:{color:color.muted,fontSize:13,lineHeight:19},
 row:{flexDirection:'row',flexWrap:'wrap',gap:8},col:{gap:8,alignSelf:'stretch'},
 button:{backgroundColor:color.surface2,borderColor:color.border,borderWidth:1,borderRadius:16,paddingVertical:12,paddingHorizontal:16,minHeight:48,justifyContent:'center'},
 disabled:{opacity:0.45},
 stopBtn:{backgroundColor:'#2A1630',borderColor:color.blush},stopText:{color:color.blush,fontSize:15,fontWeight:'800',lineHeight:21,textAlign:'center'},
 micState:{color:color.muted,fontSize:13,textAlign:'center'},half:{flex:1},
 input:{flex:1,borderColor:color.border,borderWidth:1,borderRadius:16,paddingHorizontal:14,minHeight:52,color:color.text,fontSize:17,backgroundColor:color.bgDeep},
 answerRow:{flexDirection:'row',gap:8,alignSelf:'stretch',alignItems:'center'},
 confirmBox:{gap:10,alignSelf:'stretch',borderColor:color.lavender,borderWidth:1,borderRadius:18,padding:14,backgroundColor:'#211F55'},
 modal:{flex:1,backgroundColor:color.bg},classRoot:{flex:1,backgroundColor:color.bg},
 topBar:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:18,paddingBottom:8},
 close:{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:color.surface2,borderWidth:1,borderColor:color.border},
 closeText:{color:color.text,fontSize:20,fontWeight:'700'},stepCount:{color:color.muted,fontSize:14,fontWeight:'700',minWidth:44,textAlign:'right'},
 sheet:{marginHorizontal:16,gap:10,backgroundColor:color.surface,borderColor:color.lavender,borderWidth:1,borderRadius:22,padding:16},
 sheetTitle:{color:color.text,fontSize:22,fontWeight:'800',textAlign:'center'},
 classScroll:{flex:1},classBody:{paddingHorizontal:20,paddingBottom:16,gap:12,alignItems:'center'},
 summaryBody:{padding:22,gap:14,paddingTop:36},
 mumuStage:{alignItems:'center',justifyContent:'center',width:200,height:200,borderRadius:100,backgroundColor:'#1A2257',borderWidth:2,borderColor:'#3A3F8F',alignSelf:'center'},
 dock:{gap:10,paddingHorizontal:16,paddingTop:12,paddingBottom:20,borderTopWidth:1,borderTopColor:color.border,backgroundColor:color.bgDeep},
 dockRow:{flexDirection:'row',gap:8,flexWrap:'wrap',justifyContent:'center'},
 moreGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},
 mic:{minHeight:64,borderRadius:32,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,backgroundColor:color.violet,paddingHorizontal:20},
 micOn:{backgroundColor:color.sky},micBusy:{backgroundColor:'#5B4A9E'},
 micDot:{width:16,height:16,borderRadius:8,backgroundColor:color.cream},micDotOn:{backgroundColor:color.blush},
 micText:{color:'#FFFFFF',fontSize:17,fontWeight:'800'},
 hero:{alignItems:'center',gap:14,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:28,padding:22},
 halo:{width:212,height:212,borderRadius:106,alignItems:'center',justifyContent:'center',backgroundColor:'#1B2260',borderWidth:2,borderColor:'#3E4AA0'},
 heroTitle:{color:color.text,fontSize:24,fontWeight:'800',textAlign:'center'},
 stats:{flexDirection:'row',gap:10},stat:{flex:1,backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:20,padding:14,gap:4},
 statNum:{color:color.sky,fontSize:26,fontWeight:'800'},statOf:{color:color.muted,fontSize:16,fontWeight:'600'},
 level:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:20,overflow:'hidden'},
 levelHead:{flexDirection:'row',alignItems:'center',gap:14,padding:14,minHeight:64},
 levelBadge:{color:color.onSky,backgroundColor:color.lavender,fontWeight:'800',fontSize:16,borderRadius:12,paddingHorizontal:10,paddingVertical:6,overflow:'hidden'},
 levelTrack:{height:6,borderRadius:3,backgroundColor:'#26306A',overflow:'hidden',marginBottom:6},levelFill:{height:6,backgroundColor:color.violet},
 chev:{color:color.muted,fontSize:18},
 unit:{paddingHorizontal:14,paddingBottom:12,gap:6},unitTitle:{color:color.lavender,fontSize:14,fontWeight:'700',marginTop:6},
 lesson:{flexDirection:'row',alignItems:'center',gap:10,minHeight:48,paddingHorizontal:12,borderRadius:14,backgroundColor:color.surface2},
 lessonLocked:{opacity:0.55},lessonMark:{color:color.muted,width:22,textAlign:'center',fontSize:15},lessonDone:{color:color.sky,fontWeight:'800'},
 lessonText:{flex:1,color:color.text,fontSize:15},lessonState:{color:color.muted,fontSize:12},
});
