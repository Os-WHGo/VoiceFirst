/** User-initiated, local only. Scan installed bytes on demand, not self-declared claims. */
import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {selectAndInstallVoicePack,installVoicePackFromFolder,type VoicePackImportResult} from './install-voice-pack';
import {inspectInstalledNarrations,type InstalledNarrationStatus} from './installed-voice-pack';
import {playCuratedVoice,stopCuratedVoice} from './curated-voice-output';
import {voiceCueById,type TargetLanguage,type UiText} from '@voicefirst/core';
import {themed, color} from './mumu-talk-ui';
export function VoicePackImporter({target,ui}:{target:TargetLanguage;ui:UiText}){
 const [working,setWorking]=useState(false);
 const [scanning,setScanning]=useState(false);
 const [status,setStatus]=useState('');
 const [installed,setInstalled]=useState<InstalledNarrationStatus|null>(null);
 const [pendingReplace,setPendingReplace]=useState<Extract<VoicePackImportResult,{kind:'exists'}>|null>(null);
 const generation=useRef(0);
 const lock=useRef(false);
 const refresh=async(language:TargetLanguage)=>{
  const token=++generation.current;
  setScanning(true);
  const result=await inspectInstalledNarrations(language);
  if(token===generation.current){setInstalled(result);setScanning(false);}
 };
 useEffect(()=>{
  void refresh(target);
  return()=>{generation.current++;void stopCuratedVoice();};
 },[target]);
 const select=async()=>{
  if(lock.current)return;
  lock.current=true;setWorking(true);setStatus('');
  try{
   const r=await selectAndInstallVoicePack();
   await report(r);
  }catch{setStatus(ui.packImportFailed);}
  finally{lock.current=false;setWorking(false);}
 };
 const report=async(r:VoicePackImportResult)=>{
   setPendingReplace(null);
   if(r.kind==='exists'){setPendingReplace(r);setStatus(ui.packExists(r.language));return;}
   if(r.kind==='installed'){
    setStatus(ui.packImported(r.clips,r.language,r.missing,r.synthetic));
    await refresh(target);
   }else if(r.kind==='rejected')setStatus(ui.packStopped(r.reason));
   else setStatus(ui.packNothing);
 };
 const replace=async()=>{
  if(lock.current||!pendingReplace)return;
  lock.current=true;setWorking(true);
  try{await report(await installVoicePackFromFolder(pendingReplace.folder,{replace:true}));}
  catch{setStatus(ui.packReplaceFailed);}
  finally{lock.current=false;setWorking(false);}
 };
 const play=()=>{
  if(installed?.kind!=='valid'||installed.language!==target)return;
  const cue=voiceCueById(installed.sampleCueId);
  if(cue)void playCuratedVoice(cue,0.88,()=>setStatus(ui.packTestDone),
    message=>setStatus(ui.packPlayFailed(message)));
 };
 const summary=scanning?ui.packScanningSummary:
   installed?.kind==='valid'
     ?ui.packVerified(installed.verified,target,installed.synthetic,installed.missing)+(installed.accentFallback?ui.packAccent(installed.accentFallback):'')
     :installed?.kind==='invalid'
     ?ui.packUntrusted(installed.reason,installed.verified)
     :installed?.kind==='not-installed'
     ?ui.packNone(target)
     :'';
 return <View style={s.wrap}>
  <Text style={s.title}>{ui.packTitle}</Text>
  <Text style={s.info}>{ui.packInfo}</Text>
  {!!summary&&<Text accessibilityLiveRegion="polite" style={installed?.kind==='invalid'?s.warning:s.info}>{summary}</Text>}
  <Pressable accessibilityRole="button" disabled={working} style={s.button} onPress={()=>void select()}><Text style={s.action}>{working?ui.packValidating:ui.packImport}</Text></Pressable>
  <Pressable accessibilityRole="button" disabled={scanning||working} style={s.button} onPress={()=>void refresh(target)}><Text style={s.action}>{scanning?ui.packScanning:ui.packCheck}</Text></Pressable>
  {installed?.kind==='valid'&&<Pressable accessibilityRole="button" style={s.button} onPress={play}><Text style={s.action}>{installed.synthetic>0?ui.packPlaySynthetic:ui.packPlayRecorded}</Text></Pressable>}
  {!!status&&<Text accessibilityLiveRegion="polite" style={s.info}>{status}</Text>}
  {pendingReplace&&<View style={{gap:8}}>
   <Pressable accessibilityRole="button" disabled={working} style={s.button} onPress={()=>void replace()}><Text style={s.action}>{working?ui.packReplacing:ui.packReplace(pendingReplace.language)}</Text></Pressable>
   <Pressable accessibilityRole="button" disabled={working} style={s.button} onPress={()=>{setPendingReplace(null);setStatus(ui.packKept);}}><Text style={s.action}>{ui.packCancel}</Text></Pressable>
  </View>}
  <Text style={s.note}>{ui.packNote}</Text>
 </View>;
}
const s=themed(()=>StyleSheet.create({wrap:{borderRadius:13,borderColor:color.border,borderWidth:1,padding:17,backgroundColor:color.surface,gap:12,marginTop:12},title:{fontSize:16,color:color.text,fontFamily:'Nunito-Bold'},info:{fontSize:13,lineHeight:20,color:color.secondaryText,fontFamily:'DMSans-Regular'},warning:{fontSize:13,lineHeight:20,color:color.warning,fontFamily:'DMSans-Regular'},note:{fontSize:13,lineHeight:20,color:color.secondaryText,fontFamily:'DMSans-Regular'},button:{borderColor:color.border,borderWidth:1,backgroundColor:color.primaryTint,borderRadius:12,padding:12,minHeight:45},action:{color:color.text,fontFamily:'Nunito-Bold'}}));
