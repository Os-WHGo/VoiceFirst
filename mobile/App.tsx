import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, SafeAreaView, StatusBar, StyleSheet, View, Text, Pressable, AppState } from 'react-native';
import { MumuTalkIntro } from './MumuTalkIntro';
import { WelcomeFlow, LanguagePickers } from './WelcomeFlow';
import { useMumuTalkPrefs } from './use-mumu-talk-prefs';
import { BrandHeader, Btn, Card, Chip as UiChip, Kicker, ListRow, MumuIcon, Note, Pill, ScreenTitle, StopBar, SubHeader, applyScheme, color, currentScheme, fonts, resolveScheme, setCalmVisual, useThemeVersion, type as typo, useMumuFonts, useWide, type MumuIconName, themed} from './mumu-talk-ui';
import * as Speech from 'expo-speech';
import { VoicePractice } from './VoicePractice';
import { LearningSessionCourse as OfflineCourse } from './LearningSessionCourse';
import { A0CandidatePreview } from './A0CandidatePreview';
import { A0TextOrientation } from './A0TextOrientation';
import AskMumu from './AskMumu';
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
import {screenOffRunning, screenOffSupported} from './screen-off-class';
import { useLearningPreferences } from './use-learning-preferences';
import { useLanguageProfile } from './use-language-profile';
import { missionsFor, courseReadingLocale, uiText, mumuTalkUi, askMumuUi, languageNameIn, type LanguageVariant, type CefrBand, type TargetLanguage, type LearningFocus, type A0LessonCandidate } from '@voicefirst/core';

type Tab='today'|'course'|'practice'|'settings';
type PracticeView='dialogue'|'situations'|'pragmatics'|'regions'|'a0'|'ask'|'resources';
type SettingsView='languages'|'prefs'|'voices'|'models'|'about';
const a0Catalog=readA0CatalogSource({id:'VoiceFirst_A0_Functional_6Langs_v0.2',read:()=>a0CandidateJson});
const pendingA0Lessons: readonly A0LessonCandidate[] = a0Catalog.kind==='candidate'?a0Catalog.catalog.lessons:[];
// VoiceFirst_A0_Functional_6Langs_v0.2.json is the frozen reference for existing
// A0 journals. Future revisions MUST use a new asset while keeping v0.2 here.
// The CI test pins this baseline's Git blob SHA, preventing silent edits.
const a0CatalogPreflight={input:a0CandidateJson,previousLessons:pendingA0Lessons};
const bands: CefrBand[] = ['A0','A1','A2','B1','B2','C1','C2'];
const tabIcons:Record<Tab,MumuIconName>={today:'home',course:'book',practice:'practice',settings:'settings'};
/** Where the learner is, kept across the remount that applies a newly chosen theme. */
const kept:{tab:Tab;practiceView:PracticeView|null;settingsView:SettingsView|null;introDone:boolean}={tab:'today',practiceView:null,settingsView:null,introDone:false};
/** Remounts the app when the theme changes so every stylesheet is rebuilt from the new palette. */
export default function MumuTalkRoot() {
  const version=useThemeVersion();
  return <App key={version}/>;
}
function App() {
  const languages=useLanguageProfile();
  const {nativeLanguage,target,interfaceLanguage}=languages.profile;
  const t=uiText(interfaceLanguage);
  const u=mumuTalkUi(interfaceLanguage);
  const ask=askMumuUi(interfaceLanguage);
  const shell=useMumuTalkPrefs();
  const fontsReady=useMumuFonts();
  const wide=useWide();
  const [introDone,setIntroDone]=useState(kept.introDone);
  const [tab,setTab]=useState<Tab>(kept.tab);
  const [practiceView,setPracticeView]=useState<PracticeView|null>(kept.practiceView);
  const [settingsView,setSettingsView]=useState<SettingsView|null>(kept.settingsView);
  useEffect(()=>{Object.assign(kept,{tab,practiceView,settingsView,introDone});},[tab,practiceView,settingsView,introDone]);
  // The chosen appearance is applied once prefs are read and whenever the learner changes it, never on its own.
  useEffect(()=>{if(shell.loaded)applyScheme(resolveScheme(shell.prefs.appearance));},[shell.loaded,shell.prefs.appearance]);
  const bar=currentScheme()==='dark'?'light-content':'dark-content';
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
  setCalmVisual(lowStim);
  const [focus,setFocus]=useState<LearningFocus>('balanced');
  const [speaking, setSpeaking] = useState(false);
  const mission = missionsFor(target, level)[0];
  const stop = useCallback(() => {void stopCuratedVoice().finally(()=>setSpeaking(false));},[]);
  /** "Stop voice and microphone": app voice, and the course narrator and microphones via stopSignal. */
  const stopAll = useCallback(() => {stop();setStopSignal(n=>n+1);},[stop]);
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{
      // An opt-in screen-off class keeps its narration; everything else stops on leaving the app.
      if(state!=='active'&&!screenOffRunning())stop();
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
  const go=(next:Tab)=>{stop();setTab(next);setPracticeView(null);setSettingsView(null);};

  if(!shell.loaded||!languages.loaded||!fontsReady) return <SafeAreaView style={styles.safe}><StatusBar barStyle={bar} />
    <View style={styles.loading}><ActivityIndicator size="large" color={color.skyStrong} accessibilityLabel={t.loadingSettings}/></View></SafeAreaView>;
  // The intro is an overlay: the screens below are already mounted, so loading never waits for the animation.
  const intro=shell.prefs.intro&&!introDone&&<View style={StyleSheet.absoluteFill}><MumuTalkIntro language={interfaceLanguage} onDone={()=>setIntroDone(true)}/></View>;
  if(!shell.prefs.welcomeDone) return <SafeAreaView style={styles.safe}><StatusBar barStyle={bar} />
    <WelcomeFlow profile={languages.profile} onProfile={languages.change} settings={experience} onSettings={learning.change}
      speaking={speaking} onListen={preview} onStop={stopAll} onDone={()=>{stop();shell.change({welcomeDone:true});setTab('today');}}
      onInstallVoices={()=>{shell.change({welcomeDone:true});setTab('settings');setSettingsView('voices');}}/>
    {intro}
  </SafeAreaView>;

  const ready=learning.phase==='ready'&&languages.loaded;
  const tabs:[Tab,string][]=[['today',u.tabToday],['course',u.tabCourse],['practice',u.tabPractice],['settings',u.tabSettings]];
  const languageName=languageNameIn[interfaceLanguage][target];
  const practiceRows:[PracticeView,string,string,MumuIconName][]=[['dialogue',u.pDialogue,u.pDialogueSub,'chat'],['situations',u.pSituations,u.pSituationsSub,'pin'],
    ['pragmatics',u.pPragmatics,u.pPragmaticsSub,'prag'],['regions',u.pRegions,u.pRegionsSub,'globe'],['a0',u.pA0,u.pA0Sub,'lab'],['ask',ask.title,ask.rowSub,'chat'],['resources',u.pResources,u.pResourcesSub,'folder']];
  const practiceTitle:Record<PracticeView,[string,string]>={dialogue:[u.pDialogue,u.dialogueSub],situations:[u.pSituations,u.situationsSub],pragmatics:[u.pPragmatics,u.pragmaticsSub],
    regions:[u.pRegions,u.regionsSub],a0:[u.pA0,u.a0Sub],ask:[ask.title,ask.sub],resources:[u.pResources,u.resourcesSub]};
  const settingsTitle:Record<SettingsView,[string,string,string]>={languages:[u.rowLanguages,u.rowLanguages,u.languagesSub],prefs:[u.secPreferences,u.secPreferences,u.prefsSub],
    voices:[u.rowVoices,u.rowVoices,u.voicesSub],models:[u.rowModels,u.rowModels,u.modelsSub],about:[u.rowAbout,u.aboutTitle,u.aboutSub]};
  const sub=tab==='practice'&&practiceView?{title:practiceTitle[practiceView][0],back:()=>{stop();setPracticeView(null);}}
    :tab==='settings'&&settingsView?{title:settingsTitle[settingsView][0],back:()=>setSettingsView(null)}:null;
  const openPractice=(view:PracticeView)=>{stop();setPracticeView(view);};
  const show=(view:PracticeView)=>tab==='practice'&&practiceView===view?styles.stack:styles.hidden;

  const exampleRow=<Pressable accessibilityRole="button" onPress={speaking?stop:preview} style={({pressed})=>[styles.exampleRow,pressed&&{opacity:0.76}]}>
    <MumuIcon name="sound" size={22} tint={color.text}/>
    <View style={{flex:1}}><Text style={styles.rowTitle}>{speaking?t.stopAudio:u.exampleTitle}</Text><Text style={styles.rowSub}>{u.exampleSub}</Text></View>
    <MumuIcon name="chevron" size={18} tint={color.secondaryText}/>
  </Pressable>;

  /** Content above the single course instance (titles, menus). */
  const before=<>
    {tab==='today'&&<ScreenTitle title={u.todayTitle}/>}
    {tab==='course'&&<ScreenTitle title={u.courseTitle} sub={u.courseSub.replace('{language}',languageName.charAt(0).toUpperCase()+languageName.slice(1))}/>}
    {tab==='practice'&&!practiceView&&<>
      <ScreenTitle title={u.practiceTitle} sub={u.practiceSub}/>
      <View style={styles.list}>{practiceRows.map(([view,title,subtitle,icon])=><ListRow key={view} icon={icon} title={title} subtitle={subtitle} onPress={()=>openPractice(view)}/>)}</View>
    </>}
    {tab==='practice'&&practiceView&&<ScreenTitle title={practiceTitle[practiceView][0]} sub={practiceTitle[practiceView][1]} underline={false}/>}
    {tab==='settings'&&!settingsView&&<>
      <ScreenTitle title={u.settingsTitle} sub={u.settingsSub}/>
      <Text style={styles.section}>{u.secLanguages}</Text>
      <View style={styles.list}><ListRow title={u.rowLanguages} subtitle={u.rowLanguagesSub} onPress={()=>setSettingsView('languages')}/></View>
      <Text style={styles.section}>{u.secPreferences}</Text>
      <View style={styles.list}><ListRow title={u.rowPrefs} subtitle={`${lowStim?t.visualCalm:t.visualStandard} · ${rate<0.95?t.voiceSlow:t.voiceNormal}`} onPress={()=>setSettingsView('prefs')}/></View>
      <Text style={styles.section}>{u.secVoices}</Text>
      <View style={styles.list}>
        <ListRow title={u.rowVoices} subtitle={u.rowVoicesSub} onPress={()=>setSettingsView('voices')}/>
        <ListRow title={u.rowModels} subtitle={u.rowModelsSub} onPress={()=>setSettingsView('models')}/>
      </View>
      <Text style={styles.section}>{u.secNotices}</Text>
      <View style={styles.list}><ListRow title={u.rowAbout} subtitle={u.rowAboutSub} onPress={()=>setSettingsView('about')}/></View>
    </>}
    {tab==='settings'&&settingsView&&<ScreenTitle title={settingsTitle[settingsView][1]} sub={settingsTitle[settingsView][2]} underline={false}/>}
    {learning.phase==='blocked' && <Text style={styles.note}>{learning.error}</Text>}
    {learning.phase==='loading' && <Text style={styles.note}>{t.loadingSettings}</Text>}
  </>;
  /** Content below the course instance. Practice screens stay mounted (hidden) so their state and the
   * regional reading locale keep working while another screen is shown. */
  const after=<>
    {tab==='settings'&&settingsView==='models'&&<><Note>{u.modelsNote}</Note><Note>{u.modelsDevices}</Note></>}
    {ready && <>
    {!!learning.error && <Text style={styles.note}>{learning.error}</Text>}
    <View style={show('situations')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {bands.map(b=><UiChip key={b} label={b} active={level===b} onPress={()=>{stop();setLevel(b);}} />)}
      </ScrollView>
      <Card>
        <Kicker>{t.situationEyebrow}</Kicker>
        <Text style={styles.missionName}>{mission?.title}</Text>
        <Text style={styles.sub}>{mission?.situation}</Text>
        <Text style={styles.prompt}>“{mission?.prompt}”</Text>
        <Btn variant="primary" icon="sound" label={speaking ? t.stopAudio : u.exampleTitle} onPress={speaking ? stop : preview}/>
      </Card>
      <Note>{u.situationsNote}</Note>
    </View>
    <View style={show('dialogue')}>
      <Kicker>{t.focusHeading}</Kicker>
      <View style={styles.row}>
        {([['balanced',t.focusBalanced],['work',t.focusWork],['daily-life',t.focusDaily],['travel',t.focusTravel]] as const).map(([code,label])=><Chip key={code} active={focus===code} label={label} onPress={()=>setFocus(code)}/>)}
      </View>
      <GuidedDialoguePractice key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} focus={focus} rate={rate} experience={experience}/>
    </View>
    <View style={show('pragmatics')}><PragmaticsPractice interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage}/></View>
    <View style={show('regions')}><RegionalComparisons key={'regional-'+target} target={target} interfaceLanguage={interfaceLanguage} nativeLanguage={nativeLanguage} rate={rate} onPrimaryChange={onPrimaryRegion}/></View>
    <View style={show('a0')}>
      {a0Catalog.kind==='blocked' && <Text style={styles.note}>{t.a0Blocked}</Text>}
      {a0Catalog.kind==='candidate' && <A0CandidatePreview key={'a0-'+target} target={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} lessons={pendingA0Lessons} preflight={a0CatalogPreflight} />}
      <A0TextOrientation key={'orientation-'+target} target={target} nativeLanguage={nativeLanguage} rate={rate} />
    </View>
    <View style={show('ask')}><AskMumu target={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} level={level} visible={tab==='practice'&&practiceView==='ask'} stopSignal={stopSignal} rate={rate}/></View>
    <View style={show('resources')}>
      <FreeResources target={target} ui={t}/>
      {__DEV__ && <VoicePractice nativeLanguage={nativeLanguage} target={target} level={level} rate={rate} lowStim={lowStim} experience={experience} />}
    </View>
    </>}
    {tab==='settings'&&settingsView==='languages'&&<LanguagePickers settings profile={languages.profile} onChange={languages.change} onBeforeChange={stopAll}/>}
    {tab==='settings'&&settingsView==='prefs'&&<>
      {ready&&<LearningAdjustments settings={experience} onChange={learning.change} ui={t}/>}
      <Kicker>{u.settingsIntro}</Kicker>
      <View style={styles.row}>
        <UiChip label={u.settingsIntroOn} active={shell.prefs.intro} onPress={()=>shell.change({intro:true})}/>
        <UiChip label={u.settingsIntroOff} active={!shell.prefs.intro} onPress={()=>shell.change({intro:false})}/>
      </View>
      <Kicker>{u.screenOffTitle}</Kicker>
      <Text style={styles.small}>{u.screenOffBody}</Text>
      {screenOffSupported()?<View style={styles.row}>
        <UiChip label={u.screenOffOn} active={shell.prefs.screenOff} onPress={()=>shell.change({screenOff:true})}/>
        <UiChip label={u.screenOffOff} active={!shell.prefs.screenOff} onPress={()=>{stopAll();shell.change({screenOff:false});}}/>
      </View>:<Note>{u.screenOffUnsupported}</Note>}
      <Kicker>{u.appearanceTitle}</Kicker>
      <View style={styles.row}>
        {([['system',u.appearanceSystem],['light',u.appearanceLight],['dark',u.appearanceDark]] as const).map(([id,label])=>
          <UiChip key={id} label={label} active={shell.prefs.appearance===id} onPress={()=>shell.change({appearance:id})}/>)}
      </View>
      <Text style={styles.small}>{u.appearanceNote}</Text>
      <Btn label={u.settingsWelcomeAgain} onPress={()=>{stopAll();setSettingsView(null);shell.change({welcomeDone:false});}}/>
    </>}
    {tab==='settings'&&settingsView==='voices'&&<VoicePackImporter target={target} ui={t}/>}
    {tab==='settings'&&settingsView==='about'&&<>
      <Card><Text style={styles.cardTitle}>{u.aboutCourseTitle}</Text><Text style={styles.sub}>{u.aboutCourse}</Text></Card>
      <Card><Text style={styles.cardTitle}>{u.aboutVoiceTitle}</Text><Text style={styles.sub}>{u.aboutVoice}</Text></Card>
      <Card><Text style={styles.cardTitle}>{u.aboutPrivacyTitle}</Text><Text style={styles.sub}>{u.aboutPrivacy}</Text></Card>
      <Text style={styles.note}>{t.betaLong}</Text>
      <Text style={styles.note}>{t.footer}</Text>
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
  </>;
  /* One course instance for every tab: it owns the session, narration and microphones and opens the class
     full screen. It stays mounted (same tree position) while other screens are shown. */
  const course=ready && <OfflineCourse key={target} nativeLanguage={nativeLanguage} interfaceLanguage={interfaceLanguage} target={target} guideLocale={guideLocale} rate={rate} experience={experience}
    screen={tab==='today'?'today':tab==='course'?'course':tab==='settings'&&settingsView==='models'?'models':'hidden'} stopSignal={stopSignal} showStop={false} extra={exampleRow} screenOff={shell.prefs.screenOff&&screenOffSupported()}
    onClassChange={visible=>{if(visible)stop();}}/>;
  const aside=wide&&(tab==='today'||tab==='practice'||tab==='settings')&&<View style={styles.aside}>
    {/* Plain notes, not floating cards: they support the main column and must not compete with it. */}
    <View style={styles.asideNote}><Kicker>{u.asideKicker}</Kicker><Text style={styles.cardTitle}>{tab==='today'?u.asideOwnTitle:tab==='practice'?u.pDialogueSub:u.brand}</Text><Text style={styles.small}>{tab==='practice'?u.practiceSub:u.asideOwn}</Text></View>
    <View style={styles.asideNote}><Text style={styles.cardTitle}>{u.asideBetaTitle}</Text><Text style={styles.small}>{u.asideBeta}</Text></View>
  </View>;
  const stopBar=<StopBar label={u.stopAll} hint={u.stopAllA11y} onPress={stopAll}/>;

  if(wide) return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={bar} />
      <View style={styles.wideRoot}>
        <View style={styles.rail}>
          <BrandHeader brand={u.brand} maker="Makers Unbound" beta={u.beta} pill={false}/>
          <View accessibilityRole="tablist" accessibilityLabel={u.tabsA11y} style={styles.railNav}>
            {tabs.map(([id,label])=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:tab===id}} onPress={()=>go(id)} style={[styles.railItem,tab===id&&styles.railItemOn]}>
              <MumuIcon name={tabIcons[id]} size={20} tint={tab===id?color.accent:color.text}/>
              <Text style={[styles.railText,tab===id&&styles.railTextOn]}>{label}</Text>
            </Pressable>)}
          </View>
          <View style={styles.railCourse}>
            <Kicker>{u.railCurrent}</Kicker>
            <Text style={styles.cardTitle}>{languageName.charAt(0).toUpperCase()+languageName.slice(1)}</Text>
            <Text style={styles.small}>{u.railCurrentSub}</Text>
          </View>
          <View style={{flex:1}}/>
          <Text style={styles.small}>{u.railFoot}</Text>
          {stopBar}
        </View>
        <View style={styles.wideMain}>
          <View style={styles.wideTop}>
            {sub?<Pressable accessibilityRole="button" accessibilityLabel={u.back} onPress={sub.back} style={styles.square}><MumuIcon name="chevron" size={18} tint={color.text} style={{transform:[{rotate:'180deg'}]}}/></Pressable>:null}
            <Text style={styles.wideTopTitle}>{sub?sub.title:tabs.find(([id])=>id===tab)?.[1]}</Text>
            <View style={{flex:1}}/>
            <Pill label={u.beta}/>
          </View>
          <ScrollView contentContainerStyle={styles.wideScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.wideCols}>
              <View style={styles.wideContent}>{before}{course}{after}</View>
              {aside}
            </View>
          </ScrollView>
        </View>
      </View>
      {intro}
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={bar} />
      <View style={styles.header}>
        {sub?<SubHeader title={sub.title} onBack={sub.back} backLabel={u.back} beta={u.betaShort}/>:<BrandHeader brand={u.brand} maker="Makers Unbound" beta={u.beta}/>}
      </View>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {before}{course}{after}
      </ScrollView>
      <View style={styles.footer}>
        {stopBar}
        {!sub&&<View accessibilityRole="tablist" accessibilityLabel={u.tabsA11y} style={styles.tabbar}>
          {tabs.map(([id,label])=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:tab===id}} onPress={()=>go(id)} style={styles.tab}>
            <MumuIcon name={tabIcons[id]} size={22} tint={tab===id?color.accent:color.text}/>
            <Text style={[styles.tabText,tab===id&&styles.tabTextOn]} numberOfLines={1}>{label}</Text>
            <View style={[styles.tabLine,tab===id&&styles.tabLineOn]}/>
          </Pressable>)}
        </View>}
      </View>
      {intro}
    </SafeAreaView>
  );
}
function Chip({label,active,onPress,disabled=false}:{label:string;active:boolean;onPress:()=>void;disabled?:boolean}) {return <Pressable accessibilityRole="button" accessibilityState={{selected:active,disabled}} disabled={disabled} onPress={onPress} style={[styles.chip,active&&styles.chipActive,disabled&&styles.chipDisabled]}><Text style={[styles.chipText,active&&styles.chipActiveText,disabled&&styles.chipDisabledText]}>{label}</Text></Pressable>}
const styles=themed(()=>StyleSheet.create({
  safe:{flex:1,backgroundColor:color.background},loading:{flex:1,alignItems:'center',justifyContent:'center'},screen:{paddingHorizontal:24,paddingTop:8,paddingBottom:32,gap:16},
  header:{paddingHorizontal:24,paddingTop:12,paddingBottom:8,backgroundColor:color.background},
  footer:{paddingHorizontal:24,paddingTop:8,gap:8,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border,backgroundColor:color.surface},
  stack:{gap:16},hidden:{display:'none'},list:{borderRadius:8,overflow:'hidden'},
  section:{...typo.label,fontSize:16,color:color.text,marginTop:8},
  eyebrow:{...typo.kicker,color:color.secondaryText},
  sub:{...typo.body,color:color.secondaryText},small:{...typo.small,color:color.secondaryText},note:{...typo.small,color:color.secondaryText,marginTop:4},
  cardTitle:{...typo.label,fontSize:16,color:color.text},
  missionName:{...typo.title,color:color.text},prompt:{...typo.title,fontSize:28,lineHeight:34,color:color.text,marginVertical:4},
  row:{flexDirection:'row',gap:8,flexWrap:'wrap'},
  chip:{borderColor:color.border,borderWidth:1,paddingHorizontal:12,paddingVertical:8,borderRadius:8,backgroundColor:color.surface,minHeight:44,justifyContent:'center'},
  chipActive:{borderColor:color.skyStrong,backgroundColor:color.primaryTint},chipDisabled:{backgroundColor:color.disabled},
  chipText:{...typo.body,color:color.text},chipActiveText:{fontFamily:fonts.bold},chipDisabledText:{color:color.disabledText},
  mission:{borderWidth:1,borderColor:color.border,borderRadius:16,padding:16,backgroundColor:color.surface,gap:8,marginTop:8},
  exampleRow:{minHeight:56,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:color.border,paddingVertical:8},
  rowTitle:{...typo.label,color:color.text},rowSub:{...typo.small,color:color.secondaryText},
  tabbar:{flexDirection:'row'},
  tab:{flex:1,minHeight:56,alignItems:'center',justifyContent:'center',gap:4,paddingHorizontal:2,paddingTop:8},
  tabText:{...typo.caption,color:color.text},tabTextOn:{color:color.accent,fontFamily:fonts.regularBold},
  tabLine:{height:3,width:'70%',borderRadius:2,backgroundColor:'transparent',marginTop:2},tabLineOn:{backgroundColor:color.primary},
  wideRoot:{flex:1,flexDirection:'row'},
  rail:{width:234,borderRightWidth:StyleSheet.hairlineWidth,borderRightColor:color.border,backgroundColor:color.surface,padding:16,gap:16},
  railNav:{gap:4,marginTop:8},
  railItem:{minHeight:48,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,borderRadius:8,borderLeftWidth:3,borderLeftColor:'transparent'},
  railItemOn:{backgroundColor:color.primaryTint,borderLeftColor:color.primary},
  railText:{...typo.body,color:color.text},railTextOn:{fontFamily:fonts.bold},
  railCourse:{gap:4,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border,paddingTop:16},
  wideMain:{flex:1},
  wideTop:{height:56,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:24,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:color.border,backgroundColor:color.surface},
  wideTopTitle:{...typo.label,color:color.text},
  square:{width:48,height:48,borderRadius:8,borderWidth:1,borderColor:color.border,alignItems:'center',justifyContent:'center'},
  wideScroll:{padding:32,paddingBottom:40},
  wideCols:{flexDirection:'row',gap:24,alignItems:'flex-start'},
  wideContent:{flex:1,maxWidth:720,gap:16},
  aside:{width:280,gap:24,paddingTop:8},asideNote:{gap:4,paddingTop:16,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:color.border},
}));
