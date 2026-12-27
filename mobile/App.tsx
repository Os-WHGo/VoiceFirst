import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, SafeAreaView, StatusBar, StyleSheet, View, Text, Pressable, AppState } from 'react-native';
import { MumuTalkIntro } from './MumuTalkIntro';
import { WelcomeFlow, LanguagePickers } from './WelcomeFlow';
import { useMumuTalkPrefs } from './use-mumu-talk-prefs';
import { StopBar, Chip as UiChip, color, font, TOUCH } from './mumu-talk-ui';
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
import { useLearningPreferences } from './use-learning-preferences';
import { useLanguageProfile } from './use-language-profile';
import { missionsFor, courseReadingLocale, uiText, mumuTalkUi, type LanguageVariant, type CefrBand, type TargetLanguage, type LearningFocus, type A0LessonCandidate } from '@voicefirst/core';

const C = { bg:color.bg, surface:color.surface, border:color.border, text:color.text, secondary:color.muted, mint:color.lavender, gold:color.cream };
type Tab='today'|'course'|'practice'|'settings';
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
  const u=mumuTalkUi(interfaceLanguage);
  const shell=useMumuTalkPrefs();
  const [introDone,setIntroDone]=useState(false);
  const [tab,setTab]=useState<Tab>('today');
  const [stopSignal,setStopSignal]=useState(0);
  const [primaryRegion,setPrimaryRegion]=useState<{target:TargetLanguage;locale:LanguageVariant}|null>(null);
  const onPrimaryRegion=useCallback((locale:LanguageVariant|null)=>{
    setPrimaryRegion(locale?{target,locale}:null);
  },[target]);
  const guideLocale=courseReadingLocale(target,primaryRegion?.target===target?primaryRegion.locale:null);
  const [level, setLevel] = useState<CefrBand>('A1');
  const [editorialReviewOpen,setEditorialReviewOpen]=useState(false);
  const learning=useLearningPreferences();
  const experience=learning.settings;
  const rate=experience.speechRate;
  const lowStim=experience.sensoryPresentation==='calm';
  const [focus,setFocus]=useState<LearningFocus>('balanced');
  const [speaking, setSpeaking] = useState(false);
  const mission = missionsFor(target, level)[0];
  const stop = useCallback(() => {void stopCuratedVoice().finally(()=>setSpeaking(false));},[]);
  /** "Stop voice and microphone": app voice, and the course narrator and microphones via stopSignal. */
  const stopAll = useCallback(() => {stop();setStopSignal(n=>n+1);},[stop]);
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
  const go=(next:Tab)=>{stop();setTab(next);};

  if(!shell.loaded||!languages.loaded) return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" /></SafeAreaView>;
  if(shell.prefs.intro&&!introDone) return <SafeAreaView style={styles.safeDeep}><StatusBar barStyle="light-content" /><MumuTalkIntro language={interfaceLanguage} onDone={()=>setIntroDone(true)}/></SafeAreaView>;
  if(!shell.prefs.welcomeDone) return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" />
    <WelcomeFlow profile={languages.profile} onProfile={languages.change} settings={experience} onSettings={learning.change}
      speaking={speaking} onListen={preview} onStop={stop} onDone={()=>{stop();shell.change({welcomeDone:true});setTab('today');}}/>
  </SafeAreaView>;

  const ready=learning.phase==='ready'&&languages.loaded;
  const tabs:[Tab,string][]=[['today',u.tabToday],['course',u.tabCourse],['practice',u.tabPractice],['settings',u.tabSettings]];
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.brandBox}>
          <Text style={styles.brand} numberOfLines={1}>{u.brand}</Text>
          <Text style={styles.byline} numberOfLines={1}>{u.byline}</Text>
        </View>
        <StopBar label={u.stopAll} hint={u.stopAllA11y} onPress={stopAll} style={styles.headerStop}/>
      </View>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {tab==='course'&&null}
        {tab==='practice'&&<View style={styles.pageHead}><Text accessibilityRole="header" style={styles.title}>{u.practiceTitle}</Text><Text style={styles.sub}>{u.practiceSub}</Text></View>}
        {tab==='settings'&&<>
          <Text accessibilityRole="header" style={styles.title}>{u.settingsTitle}</Text>
          <View style={styles.mission}>
            <Text style={styles.sectionHead}>{u.settingsLanguages}</Text>
            <Text style={styles.sub}>{u.settingsLanguagesNote}</Text>
            <LanguagePickers profile={languages.profile} onChange={languages.change} onBeforeChange={stopAll}/>
          </View>
          <Text style={styles.sectionHead}>{u.settingsLearning}</Text>
          {ready&&<LearningAdjustments settings={experience} onChange={learning.change} ui={t}/>}
          <Text style={styles.sectionHead}>{u.settingsVoices}</Text>
          <VoicePackImporter target={target} ui={t}/>
          <Text style={styles.sectionHead}>{u.settingsModels}</Text>
        </>}
        {learning.phase==='blocked' && <Text style={styles.note}>{learning.error}</Text>}
        {learning.phase==='loading' && <Text style={styles.note}>{t.loadingSettings}</Text>}
        {/* One course instance for every tab: it owns the session, narration and microphones and opens the
            class full screen. It stays mounted while other tabs are shown. */}
        {ready && <OfflineCourse key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} guideLocale={guideLocale} rate={rate} experience={experience}
          screen={tab==='today'?'today':tab==='course'?'course':tab==='settings'?'models':'hidden'} stopSignal={stopSignal} showStop={false} onClassChange={visible=>{if(visible)stop();}}/>}
        {ready && <>
        {!!learning.error && <Text style={styles.note}>{learning.error}</Text>}
        {/* Hidden, not unmounted: regional and dialogue state (and the course reading locale) keep working on other tabs. */}
        <View style={tab==='practice'?styles.stack:styles.hidden}>
        <Text style={styles.section}>{u.practiceSituations}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {bands.map(b=><Chip key={b} label={b} active={level===b} onPress={()=>{stop();setLevel(b);}} />)}
        </ScrollView>
        <View style={styles.mission}>
          <Text style={styles.eyebrow}>{t.situationEyebrow}</Text>
          <Text style={styles.missionName}>{mission?.title}</Text>
          <Text style={styles.sub}>{mission?.situation}</Text>
          <Text style={styles.prompt}>“{mission?.prompt}”</Text>
          <Pressable accessibilityRole="button" style={styles.primary} onPress={speaking ? stop : preview}>
            <Text style={styles.primaryText}>{speaking ? t.stopAudio : t.listenExample}</Text>
          </Pressable>
        </View>
        <Text style={styles.section}>{u.practiceDialogue}</Text>
        <Text style={styles.sub}>{t.focusHeading}</Text>
        <View style={styles.row}>
          {([['balanced',t.focusBalanced],['work',t.focusWork],['daily-life',t.focusDaily],['travel',t.focusTravel]] as const).map(([code,label])=><Chip key={code} active={focus===code} label={label} onPress={()=>setFocus(code)}/>)}
        </View>
        <GuidedDialoguePractice key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} focus={focus} rate={rate} experience={experience}/>
        <Text style={styles.section}>{u.practiceOther}</Text>
        <PragmaticsPractice interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage}/>
        <RegionalComparisons key={'regional-'+target} target={target} interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage} rate={rate} onPrimaryChange={onPrimaryRegion}/>
        {level==='A0' && <A0TextOrientation key={'orientation-'+target} target={target} nativeLanguage={nativeLanguage} rate={rate} />}
        {level==='A0' && a0Catalog.kind==='blocked' && <Text style={styles.note}>{t.a0Blocked}</Text>}
        {level==='A0' && a0Catalog.kind==='candidate' && <A0CandidatePreview key={'a0-'+target} target={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} lessons={pendingA0Lessons} preflight={a0CatalogPreflight} />}
        <Text style={styles.section}>{u.practiceResources}</Text>
        <FreeResources target={target} ui={t}/>
        {__DEV__ && <VoicePractice nativeLanguage={nativeLanguage} target={target} level={level} rate={rate} lowStim={lowStim} experience={experience} />}
        </View>
        </>}
        {tab==='settings'&&<>
          <Text style={styles.sectionHead}>{u.settingsIntro}</Text>
          <View style={styles.row}>
            <UiChip label={u.settingsIntroOn} active={shell.prefs.intro} onPress={()=>shell.change({intro:true})}/>
            <UiChip label={u.settingsIntroOff} active={!shell.prefs.intro} onPress={()=>shell.change({intro:false})}/>
          </View>
          <Pressable accessibilityRole="button" style={styles.moreToggle} onPress={()=>{stopAll();shell.change({welcomeDone:false});}}>
            <Text style={styles.moreToggleText}>{u.settingsWelcomeAgain}</Text>
          </Pressable>
          <View style={styles.mission}>
            <Text style={styles.sectionHead}>{u.settingsAbout}</Text>
            <Text style={styles.sub}>{u.aboutBody}</Text>
            <Text style={styles.sub}>{u.aboutLegal}</Text>
            <Text style={styles.note}>{t.betaLong}</Text>
            <Text style={styles.note}>{t.footer}</Text>
          </View>
          {__DEV__ && <View style={styles.mission}>
            <Text style={styles.eyebrow}>REVISIÓN INTERNA A1 Y C1–C2</Text>
            <Pressable accessibilityRole="button" onPress={()=>{stop();setEditorialReviewOpen(x=>!x);}} style={styles.chip}>
              <Text style={styles.chipText}>{editorialReviewOpen?'Cerrar revisión':'Abrir revisión editorial'}</Text>
            </Pressable>
            {editorialReviewOpen&&<AdvancedEditorialReview known={nativeLanguage} target={target} onClose={()=>setEditorialReviewOpen(false)}/>}
            {editorialReviewOpen&&<A1EditorialPractice known={nativeLanguage} target={target} rate={rate}/>}
            {editorialReviewOpen&&<A2B2EditorialPractice known={nativeLanguage} target={target} rate={rate}/>}
          </View>}
        </>}
      </ScrollView>
      <View accessibilityRole="tablist" accessibilityLabel={u.tabsA11y} style={styles.tabbar}>
        {tabs.map(([id,label])=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:tab===id}} onPress={()=>go(id)} style={styles.tab}>
          <View style={[styles.tabPill,tab===id&&styles.tabPillOn]}/>
          <Text style={[styles.tabText,tab===id&&styles.tabTextOn]} numberOfLines={1}>{label}</Text>
        </Pressable>)}
      </View>
    </SafeAreaView>
  );
}
function Chip({label,active,onPress,disabled=false}:{label:string;active:boolean;onPress:()=>void;disabled?:boolean}) {return <Pressable accessibilityRole="button" accessibilityState={{selected:active,disabled}} disabled={disabled} onPress={onPress} style={[styles.chip,active&&styles.chipActive,disabled&&styles.chipDisabled]}><Text style={[styles.chipText,active&&styles.chipActiveText,disabled&&styles.chipDisabledText]}>{label}</Text></Pressable>}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},safeDeep:{flex:1,backgroundColor:color.bgDeep},screen:{padding:18,paddingBottom:40,gap:12},
  header:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:18,paddingTop:14,paddingBottom:10,borderBottomWidth:1,borderBottomColor:C.border,backgroundColor:color.bgDeep},
  brand:{color:C.text,fontSize:20,fontWeight:'800',fontFamily:font.family},byline:{color:color.lavender,fontSize:12,fontWeight:'600',letterSpacing:0.6,fontFamily:font.family},
  brandBox:{flexShrink:0},headerStop:{flexShrink:1,marginLeft:'auto'},pageHead:{gap:6},stack:{gap:12},
  eyebrow:{color:C.mint,fontSize:11,fontWeight:'700',letterSpacing:1.6},title:{color:C.text,fontSize:26,fontWeight:'800',fontFamily:font.family},
  sub:{color:C.secondary,fontSize:14,lineHeight:21},
  sectionHead:{color:color.lavender,fontSize:18,fontWeight:'700',marginTop:8},
  primary:{backgroundColor:color.sky,minHeight:TOUCH,paddingHorizontal:24,paddingVertical:12,borderRadius:16,justifyContent:'center',marginTop:6},
  primaryText:{color:color.onSky,fontWeight:'800',textAlign:'center'},section:{color:C.text,fontSize:18,fontWeight:'700',marginTop:14},row:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  chip:{borderColor:C.border,borderWidth:1,paddingHorizontal:14,paddingVertical:11,borderRadius:40,backgroundColor:C.surface,minHeight:TOUCH,justifyContent:'center'},
  chipActive:{borderColor:color.lavender,backgroundColor:'#2C2A66'},chipDisabled:{opacity:0.58,borderColor:'#425165'},chipText:{color:C.secondary,fontSize:14},chipActiveText:{color:C.text,fontWeight:'700'},chipDisabledText:{color:'#AEC0D0'},
  mission:{borderWidth:1,borderColor:C.border,borderRadius:22,padding:18,backgroundColor:C.surface,gap:10,marginTop:6},
  missionName:{color:C.text,fontSize:20,fontWeight:'700'},prompt:{color:C.gold,fontSize:17,lineHeight:25,marginTop:4},
  note:{color:C.secondary,fontSize:12,lineHeight:19,marginTop:8},
  moreToggle:{borderWidth:1,borderColor:color.lavender,borderRadius:16,padding:14,minHeight:TOUCH,justifyContent:'center',marginTop:10},
  moreToggleText:{color:color.lavender,fontWeight:'700',fontSize:15,textAlign:'center'},hidden:{display:'none'},
  tabbar:{flexDirection:'row',borderTopWidth:1,borderTopColor:C.border,backgroundColor:color.bgDeep,paddingBottom:6},
  tab:{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:6,paddingHorizontal:2},
  tabPill:{width:36,height:5,borderRadius:3,backgroundColor:'transparent'},tabPillOn:{backgroundColor:color.sky},
  tabText:{color:C.secondary,fontSize:13,fontWeight:'600',fontFamily:font.family},tabTextOn:{color:C.text,fontWeight:'800'},
});
