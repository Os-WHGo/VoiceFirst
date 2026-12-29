import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { File } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { defaultPreferences, validatePreferences, type CefrBand, type TargetLanguage,type ExperiencePreferences,defaultExperiencePreferences } from '@voicefirst/core';
import {privateVoiceLabDevUrl} from './voice-lab-development-policy';
import {themed, color} from './mumu-talk-ui';

/** Experimental turn-by-turn microphone route. NOT hands-free/background yet. */
const DEV_URL = privateVoiceLabDevUrl(process.env.EXPO_PUBLIC_VOICEFIRST_DEV_URL, __DEV__) ?? '';
const colors = { get bg(){return color.surface}, get border(){return color.border}, get ink(){return color.text}, get muted(){return color.secondaryText}, get accent(){return color.correct} };
interface HistoryTurn {role:'user'|'assistant';text:string}
interface VoicePracticeProps { nativeLanguage: TargetLanguage; target: TargetLanguage; level: CefrBand; rate: number; lowStim: boolean; experience?:ExperiencePreferences }
export function VoicePractice({nativeLanguage,target,level,rate,lowStim,experience=defaultExperiencePreferences}:VoicePracticeProps) {
  const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [devToken,setDevToken]=useState('');
  const [phase,setPhase]=useState<'ready'|'recording'|'sending'|'speaking'>('ready');
  const phaseRef=useRef<'ready'|'recording'|'sending'|'speaking'>('ready');
  const [transcript,setTranscript]=useState('');
  const [answer,setAnswer]=useState('');
  const [error,setError]=useState('');
  const [onlineConsent,setOnlineConsent]=useState(false);
  const onlineConsentRef=useRef(false);
  const history=useRef<HistoryTurn[]>([]);
  const abort=useRef<AbortController|null>(null);
  // A dev-only opt-in must end on background/unmount, even when a response
  // or microphone recorder is still active. This does not prove native QA.
  useEffect(()=>{
    const clearActiveLab=()=>{
      onlineConsentRef.current=false;
      setOnlineConsent(false);
      abort.current?.abort();
      history.current=[];
      setTranscript('');setAnswer('');
      if(phaseRef.current==='recording'){
        void recorder.stop().then(()=>{
          const uri=recorder.uri;
          if(uri)try{new File(uri).delete();}catch{}
        }).catch(()=>{});
      }
      phaseRef.current='ready';
      setPhase('ready');
      void Speech.stop();
    };
    const sub=AppState.addEventListener('change',next=>{
      if(next!=='active')clearActiveLab();
    });
    return()=>{
      sub.remove();
      onlineConsentRef.current=false;
      abort.current?.abort();
      void recorder.stop().then(()=>{
        const uri=recorder.uri;
        if(uri)try{new File(uri).delete();}catch{}
      }).catch(()=>{});
      void Speech.stop();
    };
  },[recorder]);
  useEffect(()=>{history.current=[];setTranscript('');setAnswer('');setOnlineConsent(false);onlineConsentRef.current=false;abort.current?.abort();},[nativeLanguage,target]);
  const stopSpeaking=useCallback(async()=>{await Speech.stop();setPhase('ready');},[]);
  const startRecording=async()=>{
    if(!__DEV__||!DEV_URL||phase!=='ready'||AppState.currentState!=='active')return;
    if(!onlineConsentRef.current)return;
    setError('');
    if(!DEV_URL) {setError('Configura EXPO_PUBLIC_VOICEFIRST_DEV_URL para utilizar el laboratorio de voz.');return;}
    if(devToken.trim().length<20){setError('Introduce la clave de desarrollo local (no la clave de OpenAI).');return;}
    const permission=await AudioModule.requestRecordingPermissionsAsync();
    if(!permission.granted){Alert.alert('Micrófono desactivado','Habilita el micrófono en Ajustes para practicar.');return;}
    if(!onlineConsentRef.current||AppState.currentState!=='active')return;
    try {
      await Speech.stop();
      if(!onlineConsentRef.current||AppState.currentState!=='active')return;
      await setAudioModeAsync({playsInSilentMode:true,allowsRecording:true});
      if(!onlineConsentRef.current||AppState.currentState!=='active')return;
      await recorder.prepareToRecordAsync();
      if(!onlineConsentRef.current||AppState.currentState!=='active')return;
      recorder.record();
      setPhase('recording');
    } catch {setPhase('ready');setError('No se pudo iniciar el micrófono.');}
  };
  const finishRecording=async()=>{
    if(!__DEV__||!DEV_URL||phase!=='recording'||AppState.currentState!=='active')return;
    setPhase('sending');
    let uri: string|null=null;
    try {
      await recorder.stop();
      uri=recorder.uri;
      await setAudioModeAsync({playsInSilentMode:true,allowsRecording:false});
      if(!uri) throw new Error('NO_AUDIO');
      if(!onlineConsentRef.current||AppState.currentState!=='active')throw new Error('NO_CONSENT');
      const form=new FormData();
      form.append('audio', {uri,name:'utterance.m4a',type:'audio/mp4'} as unknown as Blob);
      form.append('preferences',JSON.stringify(validatePreferences({...defaultPreferences,nativeLanguage,target,speechRate:rate,lowStimulation:lowStim,answerWaitMode:'automatic'})));
      form.append('level',level);
      form.append('history',JSON.stringify(history.current.slice(-6)));
      const controller=new AbortController();abort.current=controller;
      if(!onlineConsentRef.current||AppState.currentState!=='active')throw new Error('NO_CONSENT');
      const response=await fetch(`${DEV_URL}/v1/voice/turn`, {
        method:'POST',headers:{Authorization:`Bearer ${devToken.trim()}`},body:form,signal:controller.signal,
      });
      if(!onlineConsentRef.current||AppState.currentState!=='active')throw new Error('NO_CONSENT');
      if(!response.ok) throw new Error(`ERROR_${response.status}`);
      const reply:unknown=await response.json();
      const data=reply as {transcript?:string;answer?:string};
      if(!onlineConsentRef.current||AppState.currentState!=='active')throw new Error('NO_CONSENT');
      if(typeof data.transcript!=='string'||typeof data.answer!=='string')throw new Error('INVALID_REPLY');
      setTranscript(data.transcript);setAnswer(data.answer);
      history.current=[...history.current,{role:'user' as const,text:data.transcript},{role:'assistant' as const,text:data.answer}].slice(-6);
      setPhase('speaking');
      Speech.speak(data.answer,{language:target,rate,
        onDone:()=>setPhase('ready'),onStopped:()=>setPhase('ready'),onError:()=>setPhase('ready')});
    } catch(e) {
      if(e instanceof Error && e.name!=='AbortError')setError('No se pudo completar la práctica de voz. Comprueba la conexión y el servidor de desarrollo.');
      setPhase('ready');
    } finally {
      abort.current=null;
      // Recordings are temporary, not stored in our pedagogy history by default.
      if(uri) {try {new File(uri).delete();}catch { /* Device may have cleared its cache already. */ }}
    }
  };
  const clear=()=>{history.current=[];setTranscript('');setAnswer('');setError('');};
  phaseRef.current=phase;
  if(!__DEV__)return null;
  return <View style={styles.container}>
    <Text style={styles.header}>Laboratorio de conversación con IA</Text>
    <Text style={styles.description}>Laboratorio opcional y online: la grabación, idioma y contexto reciente se envían a un servidor de desarrollo que utiliza OpenAI. No forma parte del curso offline.</Text>
    {!!DEV_URL&&<View style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <Switch accessibilityLabel="Acepto enviar audio al laboratorio online" value={onlineConsent} onValueChange={value=>{onlineConsentRef.current=value;setOnlineConsent(value);if(!value)abort.current?.abort();}}/>
      <Text style={[styles.note,{flex:1}]}>Acepto el envío de audio y contexto para esta sesión de prueba. Puedo retirarlo aquí.</Text>
    </View>}
    {experience.instructionFormat==='full-context'&&<Text style={styles.note}>Función experimental por turnos, sin funcionamiento manos libres certificado.</Text>}
    {!DEV_URL && <Text style={styles.warning}>Sin servidor de desarrollo configurado. El micrófono de esta función permanece inactivo.</Text>}
    {!!DEV_URL && <TextInput accessibilityLabel="Token de desarrollo local" secureTextEntry placeholder="Token de desarrollo local" placeholderTextColor={colors.muted} style={styles.input} autoCapitalize="none" value={devToken} onChangeText={setDevToken}/>}
    <Pressable accessibilityRole="button" disabled={phase==='sending'||(!DEV_URL)||(phase==='ready'&&!onlineConsent)} onPress={phase==='recording'?finishRecording:phase==='speaking'?stopSpeaking:startRecording} style={[styles.cta,phase==='sending'&&{opacity:0.5}]}>
      <Text style={styles.ctaText}>{phase==='recording'?'Terminar de hablar':phase==='sending'?'Procesando voz…':phase==='speaking'?'Detener respuesta':'Hablar con el profesor'}</Text>
    </Pressable>
    {phase==='recording' && <Text accessibilityLiveRegion="polite" style={styles.note}>Grabando. Pulsa para enviar tu respuesta.</Text>}
    {experience.subtitles&&!!transcript && <Text style={styles.result}><Text style={styles.strong}>Dijiste: </Text>{transcript}</Text>}
    {!!answer && <Text style={styles.result}><Text style={styles.strong}>Profesor: </Text>{answer}</Text>}
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.warning}>{error}</Text>}
    {(!!transcript||!!answer)&&<Pressable accessibilityRole="button" onPress={clear} style={styles.secondary}><Text style={styles.secondaryText}>Borrar texto de esta práctica</Text></Pressable>}
    <Text style={styles.note}>Solo para pruebas en simulador/local. No guardamos grabaciones de forma intencional; si falla la eliminación, pueden permanecer temporalmente en la caché del dispositivo. No uses datos personales en las pruebas.</Text>
  </View>;
}
const styles=themed(()=>StyleSheet.create({
  container:{backgroundColor:colors.bg,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:18,gap:12,marginTop:18},
  header:{fontSize:16,color:colors.ink,fontFamily:'Nunito-Bold'},description:{color:colors.muted,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},
  warning:{color:color.warning,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},input:{color:colors.ink,borderColor:colors.border,borderWidth:1,borderRadius:10,padding:12,minHeight:48,fontFamily:'DMSans-Regular'},
  cta:{borderRadius:13,backgroundColor:colors.accent,padding:14,minHeight:48,alignItems:'center',justifyContent:'center'},
  ctaText:{color:color.onPrimary,fontFamily:'Nunito-Bold'},result:{fontSize:13,lineHeight:20,color:colors.ink,fontFamily:'DMSans-Regular'},strong:{color:colors.accent,fontFamily:'Nunito-Bold'},
  secondary:{minHeight:40,justifyContent:'center'},secondaryText:{color:colors.accent,fontSize:13,fontFamily:'DMSans-Regular'},note:{fontSize:13,lineHeight:20,color:colors.muted,fontFamily:'DMSans-Regular'},
}));
