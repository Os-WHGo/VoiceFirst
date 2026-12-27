import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, SafeAreaView, StatusBar, StyleSheet, View, Text, Pressable, AppState } from 'react-native';
import * as Speech from 'expo-speech';
import { VoicePractice } from './VoicePractice';
import { LearningSessionCourse as OfflineCourse } from './LearningSessionCourse';
import { A0CandidatePreview } from './A0CandidatePreview';
import { A0TextOrientation } from './A0TextOrientation';
import {readA0CatalogSource} from './a0-catalog-source';
import a0CandidateJson from './assets/VoiceFirst_A0_Functional_6Langs_v0.2.json';
import { GuidedDialoguePractice } from './GuidedDialoguePractice';
import { FreeResources } from './FreeResources';
import { RegionalComparisons } from './RegionalComparisons';
import { LearningAdjustments } from './LearningAdjustments';
import { PragmaticsPractice } from './PragmaticsPractice';
import { VoicePackImporter } from './VoicePackImporter';
import {AdvancedEditorialReview} from './AdvancedEditorialReview';
import {A1EditorialPractice} from './A1EditorialPractice';
import {A2B2EditorialPractice} from './A2B2EditorialPractice';
import {stopCuratedVoice} from './curated-voice-output';
import {MumuTutor} from './MumuTutor';
import { useLearningPreferences } from './use-learning-preferences';
import { useLanguageProfile } from './use-language-profile';
import { missionsFor, languageNames, targetLanguages, canSelectCourseLanguage, canSelectCoursePair, courseReadingLocale, uiText, interfaceLanguageNames, interfaceLanguages, withNativeLanguage, withTarget, withInterfaceLanguage, type LanguageVariant, type CefrBand, type TargetLanguage, type LearningFocus, type A0LessonCandidate } from '@voicefirst/core';

const C = { bg:'#0B1421', surface:'#142339', border:'#2B435A', text:'#F2F7FC', secondary:'#A6BBD0', mint:'#89D4C5', gold:'#E1BD83' };
const a0Catalog=readA0CatalogSource({id:'VoiceFirst_A0_Functional_6Langs_v0.2',read:()=>a0CandidateJson});
const pendingA0Lessons: readonly A0LessonCandidate[] = a0Catalog.kind==='candidate'?a0Catalog.catalog.lessons:[];
// VoiceFirst_A0_Functional_6Langs_v0.2.json is the frozen reference for existing
// A0 journals. Future revisions MUST use a new asset while keeping v0.2 here.
// The CI test pins this baseline's Git blob SHA, preventing silent edits.
const a0CatalogPreflight={input:a0CandidateJson,previousLessons:pendingA0Lessons};
const bands: CefrBand[] = ['A0','A1','A2','B1','B2','C1','C2'];
export default function App() {
  const languages=useLanguageProfile();
  const {nativeLanguage,target,interfaceLanguage}=languages.profile;
  const t=uiText(interfaceLanguage);
  const [primaryRegion,setPrimaryRegion]=useState<{target:TargetLanguage;locale:LanguageVariant}|null>(null);
  const onPrimaryRegion=useCallback((locale:LanguageVariant|null)=>{
    setPrimaryRegion(locale?{target,locale}:null);
  },[target]);
  const guideLocale=courseReadingLocale(target,primaryRegion?.target===target?primaryRegion.locale:null);
  const [level, setLevel] = useState<CefrBand>('A1');
  const [editorialReviewOpen,setEditorialReviewOpen]=useState(false);
  const [morePractice,setMorePractice]=useState(false);
  const learning=useLearningPreferences();
  const experience=learning.settings;
  const rate=experience.speechRate;
  const lowStim=experience.sensoryPresentation==='calm';
  const [focus,setFocus]=useState<LearningFocus>('balanced');
  const [speaking, setSpeaking] = useState(false);
  const mission = missionsFor(target, level)[0];
  const stop = useCallback(() => {void stopCuratedVoice().finally(()=>setSpeaking(false));},[]);
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{
      if(state!=='active')stop();
    });
    return()=>{subscription.remove();void stopCuratedVoice();};
  },[stop]);
  const preview = () => {
    if (!mission) return;
    stop();
    setSpeaking(true);
    Speech.speak(mission.prompt, {
      language: target, rate,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.eyebrow}>VOICEFIRST / LAB 0.1</Text>
        <Text accessibilityRole="header" style={styles.title}>{t.title}</Text>
        <Text style={styles.sub}>{t.subtitle}</Text>
        <View style={styles.card}>
          <View style={styles.orbitOuter}><View style={styles.orbitMid}><View style={styles.orbitInner}><MumuTutor state={speaking ? 'habla' : 'saludo'} speaking={speaking} size={150} language={interfaceLanguage}/></View></View></View>
          <Text style={styles.centerHeading}>{speaking ? t.playingExample : t.yourSpace}</Text>
          <Text style={styles.centerSub}>{t.betaShort}</Text>
          <Pressable accessibilityRole="button" style={styles.primary} onPress={speaking ? stop : preview}>
            <Text style={styles.primaryText}>{speaking ? t.stopAudio : t.listenExample}</Text>
          </Pressable>
        </View>
        <Text style={styles.section}>{t.nativeLanguage}</Text>
        <View style={styles.row}>{targetLanguages.filter(canSelectCourseLanguage).map(lang=>
          <Chip key={lang} active={nativeLanguage===lang} label={languageNames[lang]}
            onPress={()=>{stop();languages.change(withNativeLanguage(languages.profile,lang));}}/>)}</View>
        <Text style={styles.section}>{t.targetLanguage}</Text>
        <View style={styles.row}>{targetLanguages.filter(lang=>lang!==nativeLanguage&&canSelectCoursePair(nativeLanguage,lang)).map(lang=>
          <Chip key={lang} active={target===lang} label={languageNames[lang]}
            onPress={()=>{stop();languages.change(withTarget(languages.profile,lang));}}/>)}</View>
        <Text style={styles.section}>{t.interfaceLanguage}</Text>
        <View style={styles.row}>{interfaceLanguages.map(lang=>
          <Chip key={lang} active={interfaceLanguage===lang} label={interfaceLanguageNames[lang]}
            onPress={()=>languages.change(withInterfaceLanguage(languages.profile,lang))}/>)}</View>
        <Text style={styles.note}>{t.betaLong}</Text>
        {learning.phase==='blocked' && <Text style={styles.note}>{learning.error}</Text>}
        {(learning.phase==='loading'||!languages.loaded) && <Text style={styles.note}>{t.loadingSettings}</Text>}
        {learning.phase==='ready' && languages.loaded && <>
        {/* The A1–C2 course is the core of the app, so it comes first. */}
        <OfflineCourse key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} guideLocale={guideLocale} rate={rate} experience={experience} />
        <VoicePackImporter target={target} ui={t}/>
        <LearningAdjustments settings={experience} onChange={learning.change} ui={t}/>
        {!!learning.error && <Text style={styles.note}>{learning.error}</Text>}
        <Pressable accessibilityRole="button" accessibilityState={{expanded:morePractice}} style={styles.moreToggle} onPress={()=>{stop();setMorePractice(v=>!v);}}>
          <Text style={styles.moreToggleText}>{morePractice?t.hidePractice:t.morePractice}</Text>
        </Pressable>
        {/* Hidden, not unmounted: regional and dialogue state (and the course reading locale) keep working while collapsed. */}
        <View style={morePractice?null:styles.hidden}>
        <Text style={styles.section}>{t.situationLevel}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {bands.map(b=><Chip key={b} label={b} active={level===b} onPress={()=>{stop();setLevel(b);}} />)}
        </ScrollView>
        <View style={styles.mission}>
          <Text style={styles.eyebrow}>{t.situationEyebrow}</Text>
          <Text style={styles.missionName}>{mission?.title}</Text>
          <Text style={styles.sub}>{mission?.situation}</Text>
          <Text style={styles.prompt}>“{mission?.prompt}”</Text>
        </View>
        <Text style={styles.section}>{t.focusHeading}</Text>
        <View style={styles.row}>
          {([['balanced',t.focusBalanced],['work',t.focusWork],['daily-life',t.focusDaily],['travel',t.focusTravel]] as const).map(([code,label])=><Chip key={code} active={focus===code} label={label} onPress={()=>setFocus(code)}/>)}
        </View>
        <GuidedDialoguePractice key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} focus={focus} rate={rate} experience={experience}/>
        <PragmaticsPractice interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage}/>
        <RegionalComparisons key={'regional-'+target} target={target} interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage} rate={rate} onPrimaryChange={onPrimaryRegion}/>
        {level==='A0' && <A0TextOrientation key={'orientation-'+target} target={target} nativeLanguage={nativeLanguage} rate={rate} />}
        {level==='A0' && a0Catalog.kind==='blocked' && <Text style={styles.note}>{t.a0Blocked}</Text>}
        {level==='A0' && a0Catalog.kind==='candidate' && <A0CandidatePreview key={'a0-'+target} target={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} lessons={pendingA0Lessons} preflight={a0CatalogPreflight} />}
        </View>
        <FreeResources target={target} ui={t}/>
        {__DEV__ && <VoicePractice nativeLanguage={nativeLanguage} target={target} level={level} rate={rate} lowStim={lowStim} experience={experience} />}
        </>}
        {__DEV__ && <View style={styles.mission}>
          <Text style={styles.eyebrow}>REVISIÓN INTERNA A1 Y C1–C2</Text>
          <Pressable accessibilityRole="button" onPress={()=>{stop();setEditorialReviewOpen(x=>!x);}} style={styles.chip}>
            <Text style={styles.chipText}>{editorialReviewOpen?'Cerrar revisión':'Abrir revisión editorial'}</Text>
          </Pressable>
          {editorialReviewOpen&&<AdvancedEditorialReview known={nativeLanguage} target={target} onClose={()=>setEditorialReviewOpen(false)}/>}
          {editorialReviewOpen&&<A1EditorialPractice known={nativeLanguage} target={target} rate={rate}/>}
          {editorialReviewOpen&&<A2B2EditorialPractice known={nativeLanguage} target={target} rate={rate}/>}
        </View>}
        <Text style={styles.note}>{t.footer}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
function Chip({label,active,onPress,disabled=false}:{label:string;active:boolean;onPress:()=>void;disabled?:boolean}) {return <Pressable accessibilityRole="button" accessibilityState={{selected:active,disabled}} disabled={disabled} onPress={onPress} style={[styles.chip,active&&styles.chipActive,disabled&&styles.chipDisabled]}><Text style={[styles.chipText,active&&styles.chipActiveText,disabled&&styles.chipDisabledText]}>{label}</Text></Pressable>}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},screen:{padding:22,paddingBottom:55,gap:12},
  eyebrow:{color:C.mint,fontSize:11,fontWeight:'700',letterSpacing:1.6},title:{color:C.text,fontSize:31,fontWeight:'700',marginTop:12},
  sub:{color:C.secondary,fontSize:14,lineHeight:21},card:{backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:28,alignItems:'center',padding:25,marginTop:20,gap:12},
  orbitOuter:{width:210,height:210,borderRadius:110,borderWidth:2,borderColor:'#305869',alignItems:'center',justifyContent:'center',marginTop:5},
  orbitMid:{width:165,height:165,borderRadius:85,borderWidth:2,borderColor:'#4C928C',alignItems:'center',justifyContent:'center'},
  orbitInner:{width:116,height:116,borderRadius:70,backgroundColor:'#2A6262',alignItems:'center',justifyContent:'center'},
  orbitIcon:{color:C.text,fontSize:59,fontWeight:'300'},centerHeading:{color:C.text,fontSize:19,fontWeight:'700',textAlign:'center'},
  centerSub:{color:C.secondary,fontSize:12,lineHeight:18,textAlign:'center'},primary:{backgroundColor:C.mint,minHeight:49,paddingHorizontal:30,paddingVertical:13,borderRadius:16,justifyContent:'center',marginTop:10},
  primaryText:{color:'#0B2631',fontWeight:'800',textAlign:'center'},section:{color:C.text,fontSize:17,fontWeight:'700',marginTop:15},row:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  chip:{borderColor:C.border,borderWidth:1,paddingHorizontal:14,paddingVertical:11,borderRadius:40,backgroundColor:C.surface,minHeight:43},
  chipActive:{borderColor:C.mint,backgroundColor:'#203B40'},chipDisabled:{opacity:0.58,borderColor:'#425165'},chipText:{color:C.secondary,fontSize:13},chipActiveText:{color:C.text,fontWeight:'700'},chipDisabledText:{color:'#AEC0D0'},
  mission:{borderWidth:1,borderColor:C.border,borderRadius:18,padding:20,backgroundColor:C.surface,gap:11,marginTop:8},
  missionName:{color:C.text,fontSize:20,fontWeight:'700'},prompt:{color:C.gold,fontSize:17,lineHeight:25,marginTop:4},
  note:{color:'#95A6B6',fontSize:12,lineHeight:19,marginTop:20},
  moreToggle:{borderWidth:1,borderColor:C.mint,borderRadius:16,padding:16,minHeight:52,justifyContent:'center',marginTop:18},
  moreToggleText:{color:C.mint,fontWeight:'700',fontSize:14,textAlign:'center'},hidden:{display:'none'}
});
