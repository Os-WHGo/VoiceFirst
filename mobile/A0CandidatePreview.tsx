/** A0 candidate preview. No lesson is bundled or marked publishable here. */
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {a0LessonRoutes,nextA0LessonId,evaluateA0Choice,alsoValidNote,practiceUi,practiceText,type A0LessonCandidate,type TargetLanguage} from '@voicefirst/core';
import {useA0Session,type A0CatalogPreflight} from './use-a0-session';
import {themed, color} from './mumu-talk-ui';
const palette={get background(){return color.surface},get text(){return color.text},get secondary(){return color.secondaryText},get accent(){return color.correct},get border(){return color.border}};
export function A0CandidatePreview({target,nativeLanguage,interfaceLanguage=nativeLanguage,lessons,preflight}:{target:TargetLanguage;nativeLanguage:TargetLanguage;interfaceLanguage?:TargetLanguage;lessons:readonly A0LessonCandidate[];preflight:A0CatalogPreflight}){
 const u=practiceUi(interfaceLanguage);
 const eligible=useMemo(()=>lessons.filter(l=>l.targetLanguage===target&&l.publishable===false&&l.humanReviewRequired===true).sort((a,b)=>a.sequence-b.sequence),[target,lessons]);
 const session=useA0Session(target,eligible,preflight);
 const [chosen,setChosen]=useState<string|null>(null);
 const [feedback,setFeedback]=useState('');
 const [pending,setPending]=useState(false);
 const [lastSaved,setLastSaved]=useState<string|null>(null);
 const [lastOutcome,setLastOutcome]=useState<'correct'|'review'|null>(null);
 const inFlight=useRef(false);
 const viewEpoch=useRef(0);
 
 const routes=session.journal?a0LessonRoutes(eligible,session.journal):[];
 const suggested=session.journal?nextA0LessonId(eligible,session.journal):null;
 const selected=routes.find(r=>r.lessonId===chosen&&r.available)?.lessonId??suggested??routes.find(r=>r.completed)?.lessonId??null;
 const lesson=eligible.find(l=>l.lessonId===selected);
 useEffect(()=>{viewEpoch.current++;inFlight.current=false;setPending(false);setFeedback('');setLastSaved(null);setLastOutcome(null);},[target,selected,session.status]);
 const count=lesson?session.journal?.events.filter(e=>e.lessonId===lesson.lessonId).length??0:0;
 const completed=!!lesson&&routes.some(r=>r.lessonId===lesson.lessonId&&r.completed);
 const context=lesson?.contextByKnownLanguage[nativeLanguage];
 const prompt=lesson?.promptByKnownLanguage[nativeLanguage];
 const answer=async(optionId:string)=>{
  if(!lesson||session.status!=='ready'||!session.journal||inFlight.current)return;
  const outcome=evaluateA0Choice(lesson,{lessonId:lesson.lessonId,selectedOptionId:optionId,attemptNumber:count+1});
  if(outcome?.feedbackCode==='also_valid'){
   // Another regional/register answer is genuinely acceptable. Give context
   // without submitting an error, consuming an attempt or requiring a replay.
   setLastOutcome(null);
   setFeedback(alsoValidNote[nativeLanguage]);
   return;
  }
  const eventId='a0.'+Date.now().toString(36)+'.'+Math.random().toString(36).slice(2,10);
  inFlight.current=true;
  const view=viewEpoch.current;
  setPending(true);
  setFeedback(u.a0Saving);
  const saved=await session.submit(lesson,{eventId,lessonId:lesson.lessonId,selectedOptionId:optionId,attemptNumber:count+1});
  if(view!==viewEpoch.current)return;
  if(saved){setLastSaved(optionId);setLastOutcome(optionId===lesson.correctOptionId?'correct':'review');}
  setFeedback(saved?u.a0Saved:u.a0NotSaved);
  inFlight.current=false;
  setPending(false);
 };
 return <View style={styles.card}>
  <Text style={styles.heading}>{u.a0Heading}</Text>
  <Text style={styles.small}>{u.a0Candidates}</Text>
  {session.status==='loading'?<Text style={styles.small}>{u.a0Loading}</Text>:null}
  {session.status==='blocked'?<Text style={styles.small}>{session.error}</Text>:null}
  {session.status==='ready'&&!lesson?<Text style={styles.small}>{u.a0NoLessons}</Text>:null}
  {session.status==='ready'&&lesson?<View style={styles.content}>
   <Text style={styles.small}>{practiceText(u.a0Completed,{count:session.progress?.completedLessonIds.length??0})}</Text>
   <View style={styles.options}>{routes.map(route=><Pressable key={route.lessonId} accessibilityRole="button" accessibilityLabel={practiceText(u.a0Lesson,{n:route.sequence})+', '+(route.completed?u.a0LessonDone:route.available?u.a0LessonAvailable:u.a0LessonLocked)} disabled={pending||!route.available} accessibilityState={{disabled:pending||!route.available,selected:route.lessonId===selected}} onPress={()=>{setChosen(route.lessonId);setFeedback('')}} style={[styles.tile,route.lessonId===selected&&styles.tileOn]}><Text style={[styles.text,route.lessonId===selected&&{fontFamily:'Nunito-Bold'}]}>{route.sequence}{route.completed?' ✓':route.available?'':' 🔒'}</Text></Pressable>)}</View>
   {!lesson&&<Text style={styles.small}>{u.a0NoNext}</Text>}
   {lesson&&(!context||!prompt)?<Text style={styles.small}>{u.a0MissingHelp}</Text>:null}
   {lesson&&context&&prompt?<>
    <Text style={styles.context}>{context}</Text><Text accessibilityRole="header" style={styles.prompt}>{prompt}</Text>
    {completed?<Text style={styles.small}>{u.a0AlreadyDone}</Text>:null}
    {lesson.options.map(option=><Pressable key={option.id} accessibilityRole="button" accessibilityLabel={option.text} accessibilityState={{disabled:pending||lastSaved!==null||completed}} disabled={pending||lastSaved!==null||completed} style={({pressed})=>[styles.option,pressed&&{opacity:0.76}]} onPress={()=>answer(option.id)}><Text style={styles.optionText}>{option.text}</Text></Pressable>)}
    {!!feedback&&<Text accessibilityLiveRegion="polite" style={styles.small}>{feedback}</Text>}
    {lastOutcome==='correct'?<Text accessibilityLiveRegion="polite" style={styles.small}>{u.a0Correct}</Text>:null}
    {lastOutcome==='review'?<Text accessibilityLiveRegion="polite" style={styles.small}>{u.a0Review}</Text>:null}
    {lastSaved!==null&&lastOutcome==='review'&&!completed?<Pressable accessibilityRole="button" style={styles.tab} onPress={()=>{setLastSaved(null);setLastOutcome(null);setFeedback('')}}><Text style={styles.text}>{u.a0TryAgain}</Text></Pressable>:null}
   </>:null}
  </View>:null}
 </View>;
}
const styles=themed(()=>StyleSheet.create({card:{backgroundColor:palette.background,borderColor:palette.border,borderWidth:1,padding:16,borderRadius:13,gap:8},content:{gap:12},heading:{color:palette.text,fontFamily:'Nunito-Bold',textTransform:'uppercase',letterSpacing:0.6,fontSize:13},text:{color:palette.text,fontSize:16,fontFamily:'DMSans-Regular'},small:{color:palette.secondary,fontSize:13,fontFamily:'DMSans-Regular'},options:{flexDirection:'row',flexWrap:'wrap',gap:8},tab:{padding:12,minHeight:48,borderWidth:1,borderColor:color.border,backgroundColor:color.surface,borderRadius:12,alignItems:'center',justifyContent:'center'},tile:{minWidth:44,minHeight:48,paddingHorizontal:8,borderWidth:1,borderColor:color.border,backgroundColor:'#F1F5F9',borderRadius:12,alignItems:'center',justifyContent:'center'},tileOn:{backgroundColor:color.primaryTint,borderColor:'#3BA7D9'},context:{color:palette.text,fontSize:16,lineHeight:24,fontFamily:'Nunito-Bold'},prompt:{color:palette.text,fontSize:28,lineHeight:34,fontFamily:'Nunito-Bold'},option:{paddingVertical:12,paddingHorizontal:16,minHeight:48,borderWidth:1,borderColor:color.border,backgroundColor:color.surface,borderRadius:12,alignItems:'center',justifyContent:'center'},optionText:{color:palette.text,fontSize:16,fontFamily:'Nunito-Bold',textAlign:'center'}}));
