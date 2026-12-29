/** Offline-first curated dialogue practice with resumable progress and on-device ASR.
 * - No remote transcription or generative model is invoked here.
 * - The native ASR plugin REQUIRES an iOS/Android development build; Expo Go may lack it.
 * - On-device capability and locale depend on the OS/device and may require installed models.
 * - Background/locked-screen capture is not claimed or enabled in this prototype.
 * - Transcript matching is NOT pronunciation, CEFR or complete semantic assessment.
 */
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,TextInput,StyleSheet,AppState} from 'react-native';
import * as Speech from 'expo-speech';
import {selectGuidedDialogues,newDialogueRun,dialogueAudioCue,evaluateDialogueTurn,
  getSavedDialogueRun,newLearningProgress,chooseDialogue,saveDialogueAttempt,startDialogueReview,
  decideTutorFeedback,tutorFeedbackForLanguage,practiceUi,practiceText,makeProgressWriter,type DialogueAttempt,type LocalLearningProgress,type TargetLanguage,type LearningFocus,
  type GuidedDialogue,type ExperiencePreferences,defaultExperiencePreferences,audioCueForDialogue,answerAudioCuesForDialogue,currentVoiceTurn,voiceTranscriptDisposition,lessonDisplayPolicy} from '@voicefirst/core';
import {loadLocalProgress,storeSerializedLocalProgress} from './progress-storage';
import {playCuratedVoice,stopCuratedVoice} from './curated-voice-output';
import {useOnDeviceAnswer,type DictationResult} from './use-on-device-answer';
import {themed, color} from './mumu-talk-ui';

const localDay=()=>{const now=new Date(),year=now.getFullYear();return `${year}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;};
const finishedSpeech:Record<TargetLanguage,string>={
 'en-CA':'Practice finished. You can choose another situation.',
 'fr-CA':'Exercice terminé. Vous pouvez choisir une autre situation.',
 es:'Práctica terminada. Puedes elegir otra situación.',
 'pt-BR':'Prática concluída. Você pode escolher outra situação.',
 de:'Übung abgeschlossen. Du kannst eine weitere Situation wählen.',
 it:'Esercizio completato. Puoi scegliere un’altra situazione.'
};

export function GuidedDialoguePractice({nativeLanguage,interfaceLanguage=nativeLanguage,target,focus,rate=0.88,experience=defaultExperiencePreferences}:{
  nativeLanguage:TargetLanguage;interfaceLanguage?:TargetLanguage;target:TargetLanguage;focus:LearningFocus;rate?:number;
  experience?:ExperiencePreferences;
}){
  const u=practiceUi(interfaceLanguage);
  const {correctionTiming,instructionFormat}=experience;
  const selection=useMemo(()=>selectGuidedDialogues(target,focus,'adult'),[target,focus]);
  const dialogues=selection.dialogues;
  const [progress,setProgress]=useState<LocalLearningProgress|null>(null);
  const [storageError,setStorageError]=useState('');
  const [dialogueId,setDialogueId]=useState<string|null>(null);
  const [draft,setDraft]=useState('');
  const [feedback,setFeedback]=useState('');
  const [pendingSuggestion,setPendingSuggestion]=useState('');
  const [deferredCorrections,setDeferredCorrections]=useState<string[]>([]);
  const [showSupport,setShowSupport]=useState(false);
  const [showExamples,setShowExamples]=useState(false);
  const [showOtherSituations,setShowOtherSituations]=useState(false);
  const [handsFree,setHandsFree]=useState(false);
  const [latestSpeech,setLatestSpeech]=useState('');
  const voiceEpoch=useRef(0);
  const onFinal=useRef<(r:DictationResult,id:string)=>void>(()=>undefined);
  const onPartial=useRef<(text:string,id:string)=>void>(()=>undefined);
  const mounted=useRef(true);
  const progressRef=useRef<LocalLearningProgress|null>(null);
  const autoNextRef=useRef(false);
  const writer=useMemo(()=>makeProgressWriter(raw=>storeSerializedLocalProgress(target,raw)),[target]);
  const dialogue=dialogues.find(x=>x.id===dialogueId)??dialogues[0]??null;
  const run=progress&&dialogue?getSavedDialogueRun(progress,dialogue):null;
  const turn=run&&dialogue?dialogue.turns[run.turnIndex]:undefined;
  const mic=useOnDeviceAnswer(target,(r,id)=>onFinal.current(r,id),(text,id)=>onPartial.current(text,id));

  useEffect(()=>{
    mounted.current=true;progressRef.current=null;autoNextRef.current=false;setProgress(null);setStorageError('');setFeedback('');setDraft('');setHandsFree(false);
    let valid=true;
    void loadLocalProgress(target).then(result=>{
      if(!valid)return;
      if(result.kind==='blocked'){setStorageError(result.reason);return;}
      const p=result.value;progressRef.current=p;setProgress(p);
      const selected=chooseDialogue(p,dialogues,localDay());
      const previous=p.lastDialogueId ? dialogues.find(d=>d.id===p.lastDialogueId) : undefined;
      const overdue=selected && p.dialogues[selected.id]?.run.completed && p.dialogues[selected.id]?.reviewDueOn && p.dialogues[selected.id]?.reviewDueOn!<=localDay();
      const unfinishedPrevious=experience.returnToLastStep && previous && !p.dialogues[previous.id]?.run.completed ? previous : undefined;
      setDialogueId(overdue ? selected!.id : unfinishedPrevious?.id??selected?.id??null);
    });
    return()=>{valid=false;mounted.current=false;};
  },[target]); // interest changes only ordering, never erases per-language progress
  useEffect(()=>()=>{void stopCuratedVoice();},[]);
  const stopListening=useCallback(()=>{voiceEpoch.current++;mic.stop();},[mic.stop]);
  // Do not keep an unexpected microphone open after the app leaves foreground;
  // background audio and lock screen will need explicit OS-specific tests and consent.
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{
      if(state!=='active'){stopListening();setHandsFree(false);void stopCuratedVoice();}
    });
    return()=>sub.remove();
  },[stopListening]);

  const applyAttempt=useCallback((attempt:DialogueAttempt,d:GuidedDialogue)=>{
    const previous=progressRef.current;
    if(!previous||previous.target!==d.target)return;
    const next=saveDialogueAttempt(previous,d,attempt,localDay());
    if(next!==previous){
      progressRef.current=next;setProgress(next);
      void writer(next).catch(()=>{if(mounted.current){setStorageError(u.dlgSaveFailed);setHandsFree(false);}});
    }
  },[writer]);

  const speak=useCallback((hint=false,onDone?:()=>void)=>{
    if(!dialogue||!run||run.completed)return;
    const cue=dialogueAudioCue(dialogue,run.turnIndex,nativeLanguage,hint);
    if(!cue)return;
    if(!hint && turn){
      const authored=audioCueForDialogue(dialogue.id,turn.id);
      if(authored){void playCuratedVoice(authored,rate,onDone,message=>setFeedback(message));return;}
    }
    void stopCuratedVoice();
    Speech.speak(cue.text,{language:cue.language,rate,onDone,onError:()=>setFeedback(u.dlgVoiceUnavailable)});
  },[dialogue,run,turn,nativeLanguage,rate]);
  const speakModelAnswer=()=>{
    if(!dialogue||!turn)return;
    const model=answerAudioCuesForDialogue(dialogue.id,turn.id)[0];
    if(model)void playCuratedVoice(model,rate,undefined,message=>setFeedback(message));
  };

  const beginRecognition=useCallback(async():Promise<boolean>=>{
    if(!dialogue||!turn||!progress||storageError){setFeedback(u.dlgPracticeUnavailable);return false;}
    const ok=await mic.start(`${dialogue.id}:${turn.id}`);
    if(!ok)setFeedback(u.dlgMicFailed);
    return ok;
  },[dialogue,turn,progress,storageError,mic.start]);
  const startVoiceLesson=()=>{
    if(!mic.available){setHandsFree(false);setFeedback(u.dlgNeedModel);return;}
    const token=++voiceEpoch.current;
    setHandsFree(true);
    speak(false,()=>{if(voiceEpoch.current===token&&mounted.current)void beginRecognition();});
  };
  onPartial.current=(text,id)=>{
    if(!currentVoiceTurn(dialogue&&turn?`${dialogue.id}:${turn.id}`:null,id,!storageError))return;
    setDraft(text);setLatestSpeech(text);
  };
  onFinal.current=(result,id)=>{
    if(!currentVoiceTurn(dialogue&&turn?`${dialogue.id}:${turn.id}`:null,id,!storageError))return;
    const spoken=result.text;
    setDraft(spoken);setLatestSpeech(spoken);
    const disposition=voiceTranscriptDisposition({text:spoken,confidence:result.confidence,answerControl:experience.answerControl,final:true});
    if(disposition==='ignore')return;
    if(disposition==='confirm'){
      setHandsFree(false);
      setFeedback(result.confidence==='unknown'
        ?u.dlgLowConfidence
        :practiceText(u.dlgRecognized,{confirm:u.dlgConfirm}));
      return;
    }
    const outcome=evaluateDialogueTurn(turn!,spoken,target,'high');
    const tutor=decideTutorFeedback(turn!,outcome,run?.attempts[turn!.id]??0);
    applyAttempt(outcome,dialogue!);
    const suggestion=outcome.verdict==='accepted'?u.dlgInCatalog:u.dlgNotInExamples;
    if(correctionTiming==='on-request'){setPendingSuggestion(suggestion);setFeedback(u.dlgOnRequest);}
    else if(correctionTiming==='after-exercise'){
      setDeferredCorrections(old=>[...old,suggestion].slice(-15));
      setFeedback(outcome.verdict==='accepted'?u.dlgAccepted:u.dlgNotYet);
    }else setFeedback(tutorFeedbackForLanguage(tutor,nativeLanguage)+' '+suggestion);
    if(outcome.verdict==='accepted'&&handsFree&&experience.answerControl==='auto-after-silence'){
      autoNextRef.current=true;setLatestSpeech('');
    }
  };

  // Continue the next authored question after the previous accepted voice turn.
  // This is foreground-only; uncertain or unmatched ASR never auto-advances.
  useEffect(()=>{
    if(!autoNextRef.current||!run||!dialogue)return;
    autoNextRef.current=false;
    if(run.completed){setHandsFree(false);Speech.speak(finishedSpeech[nativeLanguage],{language:nativeLanguage,rate});return;}
    speak(false,()=>void beginRecognition());
  },[run?.turnIndex,run?.completed,dialogue?.id,speak,beginRecognition]);

  const verifyTyped=()=>{
    if(!turn||!dialogue||!draft.trim())return;
    stopListening();
    const outcome=evaluateDialogueTurn(turn,draft,target,'high'); // explicitly user-confirmed transcript, not a phonetic score
    applyAttempt(outcome,dialogue);
    const suggestion=outcome.verdict==='accepted'?u.dlgTypedAdmitted:u.dlgTypedMaybeValid;
    if(correctionTiming==='on-request'){setPendingSuggestion(suggestion);setFeedback('Respuesta guardada. Puedes pedir una sugerencia cuando quieras.');}
    else if(correctionTiming==='after-exercise'){
      setDeferredCorrections(old=>[...old,suggestion].slice(-15));
      setFeedback(outcome.verdict==='accepted'?u.dlgTypedSaved:u.dlgTypedNotAccepted);
    }else setFeedback(suggestion);
    if(outcome.verdict==='accepted'){setDraft('');setShowExamples(false);}
  };
  const changeDialogue=(id:string)=>{
    stopListening();void stopCuratedVoice();autoNextRef.current=false;setHandsFree(false);
    setDialogueId(id);setShowOtherSituations(false);setDraft('');setFeedback('');setShowExamples(false);setPendingSuggestion('');setDeferredCorrections([]);setShowSupport(false);
  };
  const repeatCompleted=()=>{
    if(!progress||!dialogue)return;
    const next=startDialogueReview(progress,dialogue);
    progressRef.current=next;setProgress(next);void writer(next).catch(()=>setStorageError(u.dlgReviewSaveFailed));
    setDraft('');setFeedback('');setShowExamples(false);setPendingSuggestion('');setDeferredCorrections([]);
  };
  const downloadOfflineModel=async()=>{await mic.downloadModel();};
  if(!dialogue)return null;
  const display=lessonDisplayPolicy(experience.sensoryPresentation,showOtherSituations);
  return <View style={[s.wrap,display.calm&&s.calmWrap]}>
    {display.calm&&<Text style={s.calmNotice}>{u.dlgCalmNotice}</Text>}
    {storageError?<Text style={s.warning}>{storageError}</Text>:null}
    {!progress && !storageError?<Text style={s.sub}>{u.dlgLoading}</Text>:null}
    {progress && run ? (run.completed ? <>
      <Text style={s.success}>{u.dlgAllDone}</Text>
      <Text style={s.sub}>{practiceText(u.dlgNextReview,{date:progress.dialogues[dialogue.id]?.reviewDueOn??u.dlgPending})}</Text>
      {correctionTiming==='after-exercise'&&deferredCorrections.length>0&&<Text style={s.sub}>{practiceText(u.dlgCorrections,{list:deferredCorrections.join(' · ')})}</Text>}
      {correctionTiming==='on-request'&&!!pendingSuggestion&&<Action label={u.dlgShowExplanation} onPress={()=>{setFeedback(pendingSuggestion);setPendingSuggestion('');}}/>}
      {!!feedback&&<Text style={s.sub}>{feedback}</Text>}
      <Action label={u.dlgRepeat} onPress={repeatCompleted}/>
    </>:<>
      <Text style={s.kicker}>{practiceText(u.dlgQuestion,{n:run.turnIndex+1,total:dialogue.turns.length})} · {dialogue.label[nativeLanguage]} · {dialogue.level}</Text>
      <Text style={s.question}>{turn?.teacherCue}</Text>
      {(instructionFormat==='full-context'||showSupport)&&<Text style={s.sub}>{turn?.support[nativeLanguage]}</Text>}
      {instructionFormat==='one-step'&&<Action label={showSupport?u.dlgHideContext:u.dlgShowContext} onPress={()=>setShowSupport(v=>!v)}/>}
      <View style={s.row}>
        <Action half label={u.dlgListenQuestion} onPress={()=>speak(false)}/>
        <Action half label={u.dlgHelpMyLanguage} onPress={()=>speak(true)}/>
      </View>
      <Action label={u.dlgListenModel} onPress={speakModelAnswer}/>
      <Action label={mic.listening?u.dlgStopMic:u.dlgAnswerVoice} onPress={()=>mic.listening?stopListening():void beginRecognition()}/>
      <Action label={u.dlgListenAndAnswer} onPress={()=>void startVoiceLesson()}/>
      {!mic.available?<Text style={s.warning}>{u.dlgAsrUnavailable}</Text>:null}
      {mic.canDownload?<Action label={u.dlgInstallModel} onPress={()=>void downloadOfflineModel()}/>:null}
      <TextInput style={s.input} multiline value={draft} onChangeText={setDraft} placeholder={u.dlgPlaceholder} placeholderTextColor="#53657A" autoCorrect={false}/>
      <View style={s.row}>
        <Action half label={u.dlgConfirm} onPress={verifyTyped}/>
        <Action half label={showExamples?u.dlgHideAlternatives:u.dlgShowModels} onPress={()=>setShowExamples(v=>!v)}/>
      </View>
      {showExamples&&<Text style={s.hint}>{turn?.acceptedReplies.join(' · ')}</Text>}
      {experience.subtitles && !!latestSpeech && <Text style={s.sub}>{practiceText(u.dlgTranscript,{text:latestSpeech})}</Text>}
      {mic.model==='missing'&&<Text style={s.warning}>{u.dlgModelMissing}</Text>}
      {mic.model==='installed'&&<Text style={s.sub}>{u.dlgModelInstalled}</Text>}
      {!!mic.issue && <Text style={s.warning}>{mic.issue}</Text>}
      {mic.canDownload&&<Action label={mic.checkingModel?u.dlgCheckingModels:u.dlgCheckModel} onPress={()=>void mic.checkModel()}/>}
      {!!feedback&&<Text style={s.sub}>{feedback}</Text>}
      {!!pendingSuggestion&&<Action label={u.dlgShowSuggestion} onPress={()=>{setFeedback(pendingSuggestion);setPendingSuggestion('');}}/>}
    </>):null}
    {!display.showOptionalSections?<Action label={u.dlgShowOthers} onPress={()=>setShowOtherSituations(true)}/>:<>
    <Text style={s.step}>{u.dlgOthers}</Text>
    <View style={s.row}>{dialogues.map(d=><Action key={d.id} label={`${d.domain==='foundation'?u.dlgDomainDaily:d.domain==='work'?u.dlgDomainWork:u.dlgDomainTravel}${(progress?.dialogues[d.id]?.run.completed?' ✓':'')}`} onPress={()=>changeDialogue(d.id)}/>)}</View>
    {display.calm&&<Action label={u.dlgHideOthers} onPress={()=>setShowOtherSituations(false)}/>}
    </>}
    <Text style={s.note}>{practiceText(u.dlgCompletions,{count:progress?.dialogues[dialogue.id]?.completions??0})} · {u.dlgKicker}</Text>
    <Text style={s.note}>{u.dlgNote}</Text>
  </View>;
}
function Action({label,onPress,half}:{label:string;onPress:()=>void;key?:string;half?:boolean}){return <Pressable accessibilityRole="button" style={({pressed})=>[s.button,half&&s.half,pressed&&{opacity:0.76}]} onPress={onPress}><Text style={s.buttonText}>{label}</Text></Pressable>}
const s=themed(()=>StyleSheet.create({calmWrap:{backgroundColor:color.background,borderColor:color.border,gap:16},calmNotice:{color:color.text,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},wrap:{borderColor:color.border,borderWidth:1,borderRadius:13,backgroundColor:color.surface,padding:16,gap:12,marginTop:12},
  kicker:{color:color.secondaryText,fontFamily:'Nunito-Bold',textTransform:'uppercase',letterSpacing:0.6,fontSize:13},title:{fontSize:16,color:color.text,fontFamily:'Nunito-Bold'},sub:{fontSize:13,color:color.secondaryText,lineHeight:19,fontFamily:'DMSans-Regular'},step:{color:color.secondaryText,fontFamily:'Nunito-Bold'},question:{color:color.text,fontSize:28,lineHeight:34,fontFamily:'Nunito-Bold'},
  row:{flexDirection:'row',flexWrap:'wrap',gap:8},half:{flexGrow:1,flexBasis:'40%'},button:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:12,paddingVertical:12,paddingHorizontal:16,minHeight:48,alignItems:'center',justifyContent:'center'},buttonText:{color:color.text,fontSize:16,lineHeight:24,fontFamily:'Nunito-Bold',textAlign:'center'},
  input:{borderColor:color.inputBorder,borderWidth:1,borderRadius:12,padding:12,minHeight:63,color:color.text,fontSize:16,fontFamily:'DMSans-Regular'},hint:{color:color.text,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},success:{color:color.correct,fontSize:16,fontFamily:'DMSans-Regular'},warning:{color:color.warning,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},note:{fontSize:13,color:color.secondaryText,lineHeight:17,fontFamily:'DMSans-Regular'}}));
