/** First-run welcome in three steps (V3 mockups 01–03): MUMU greets on Planeta MUMU, the three separate language
 * choices, learning preferences. Reuses the existing language profile and preference stores; nothing here is new
 * engine behaviour.
 */
import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {canSelectCourseLanguage, canSelectCoursePair, interfaceLanguageNames, interfaceLanguages, mumuTalkUi, targetLanguages, uiText,
  withInterfaceLanguage, withNativeLanguage, withTarget, type ExperiencePreferences, type LanguageProfile, type TargetLanguage} from '@voicefirst/core';
import {MumuTutor} from './MumuTutor';
import {LearningAdjustments} from './LearningAdjustments';
import {BrandHeader, Btn, Chip, Kicker, MumuIcon, Note, PlanetScene, StopBar, color, fill, type, useWide} from './mumu-talk-ui';

/** Chip names of the mockups: the language in its own name, with the variant code where the course has one. */
const chipName: Readonly<Record<TargetLanguage, string>> = {es: 'Español', 'en-CA': 'English CA', 'fr-CA': 'Français CA', 'pt-BR': 'Português BR', de: 'Deutsch', it: 'Italiano'};

/** The three independent selectors (spoken, target, interface), shared by the welcome and Settings. */
export function LanguagePickers({profile, onChange, onBeforeChange, settings = false}: {profile: LanguageProfile; onChange: (p: LanguageProfile) => void; onBeforeChange?: () => void; settings?: boolean}) {
  const {nativeLanguage, target, interfaceLanguage} = profile;
  const t = uiText(interfaceLanguage);
  const u = mumuTalkUi(interfaceLanguage);
  return (
    <View style={s.pickers}>
      <Kicker>{t.nativeLanguage}</Kicker>
      <View style={s.row}>{targetLanguages.filter(canSelectCourseLanguage).map(lang =>
        <Chip key={lang} active={nativeLanguage === lang} label={chipName[lang]} onPress={() => { onBeforeChange?.(); onChange(withNativeLanguage(profile, lang)); }} />)}</View>
      <Text style={s.hint}>{settings ? u.hintNativeSettings : u.hintNative}</Text>
      <Kicker>{u.langTarget}</Kicker>
      <View style={s.row}>{targetLanguages.filter(lang => lang !== nativeLanguage && canSelectCoursePair(nativeLanguage,lang)).map(lang =>
        <Chip key={lang} active={target === lang} label={chipName[lang]} onPress={() => { onBeforeChange?.(); onChange(withTarget(profile, lang)); }} />)}</View>
      <Text style={s.hint}>{settings ? u.hintNotSame : u.hintTarget}</Text>
      <Kicker>{t.interfaceLanguage}</Kicker>
      <View style={s.row}>{interfaceLanguages.map(lang =>
        <Chip key={lang} active={interfaceLanguage === lang} label={interfaceLanguageNames[lang]} onPress={() => onChange(withInterfaceLanguage(profile, lang))} />)}</View>
      <Text style={s.hint}>{settings ? u.hintInterfaceSettings : u.hintInterface}</Text>
    </View>
  );
}

export function WelcomeFlow({profile, onProfile, settings, onSettings, speaking, onListen, onStop, onDone, onInstallVoices}: {
  profile: LanguageProfile; onProfile: (p: LanguageProfile) => void;
  settings: ExperiencePreferences; onSettings: (s: ExperiencePreferences) => void;
  speaking: boolean; onListen: () => void; onStop: () => void; onDone: () => void; onInstallVoices: () => void;
}) {
  const [step, setStep] = useState(1);
  const ui = profile.interfaceLanguage;
  const u = mumuTalkUi(ui);
  const t = uiText(ui);
  const wide = useWide();
  const next = () => { onStop(); if (step < 3) setStep(step + 1); else onDone(); };
  const kicker = fill(u.welcomeKicker, {n: step});
  return (
    <View style={s.root}>
      <View style={[s.column, wide && s.columnWide]}>
        <View style={s.top}>
          <BrandHeader brand={u.brand} maker="Makers Unbound" beta={u.beta}/>
          <View style={s.segments} accessible accessibilityRole="progressbar" accessibilityLabel={kicker} accessibilityValue={{min: 1, max: 3, now: step}}>
            {[1, 2, 3].map(n => <View key={n} style={[s.segment, n <= step && s.segmentOn]} />)}
          </View>
        </View>
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <View style={s.kickerRow}>
            {step > 1 && <Pressable accessibilityRole="button" accessibilityLabel={u.back} onPress={() => { onStop(); setStep(step - 1); }} style={s.back}>
              <MumuIcon name="chevron" size={18} tint={color.text} style={{transform: [{rotate: '180deg'}]}}/>
            </Pressable>}
            <Kicker>{kicker}</Kicker>
          </View>
          {step === 1 && <>
            <Text accessibilityRole="header" style={s.hello}>{u.w1Title}</Text>
            <View style={s.skyRule}/>
            <Text style={s.h2}>{u.w1Sub}</Text>
            <Text style={s.story}>{u.story}</Text>
            <PlanetScene height={wide ? 240 : 196}>
              <MumuTutor state={speaking ? 'habla' : 'saludo'} speaking={speaking} size={wide ? 200 : 168} language={ui} />
            </PlanetScene>
            <Btn icon="sound" label={speaking ? t.stopAudio : u.exampleTitle} onPress={speaking ? onStop : onListen} />
            <Text style={s.hint}>{u.w1Note}</Text>
          </>}
          {step === 2 && <>
            <Text accessibilityRole="header" style={s.title}>{u.w2Title}</Text>
            <Text style={s.story}>{u.w2Body}</Text>
            <LanguagePickers profile={profile} onChange={onProfile} onBeforeChange={onStop} />
            <Note>{u.startsAt}</Note>
          </>}
          {step === 3 && <>
            <Text accessibilityRole="header" style={s.title}>{u.w3Title}</Text>
            <Text style={s.story}>{u.w3Body}</Text>
            <LearningAdjustments settings={settings} onChange={onSettings} ui={t}
              headings={{corrections: u.prefCorrections, instructions: u.prefInstructions, visual: u.prefVisual, voice: u.prefVoicePace, turns: u.prefTurns}} />
            <Pressable accessibilityRole="button" onPress={() => { onStop(); onInstallVoices(); }} style={({pressed}) => [s.installRow, pressed && {opacity: 0.76}]}>
              <View style={{flex: 1}}>
                <Text style={[type.label, {color: color.text}]}>{u.installVoices}</Text>
                <Text style={[type.small, {color: color.secondaryText}]}>{u.installVoicesSub}</Text>
              </View>
              <MumuIcon name="chevron" size={18} tint={color.secondaryText}/>
            </Pressable>
          </>}
        </ScrollView>
        <View style={s.footer}>
          <Btn variant="primary" icon="arrow" label={step === 1 ? u.welcomeStart : step === 2 ? u.welcomeContinue : u.welcomeGoToday} onPress={next} />
          {step > 1 && <Btn variant="quiet" label={u.welcomeLater} onPress={() => { onStop(); onDone(); }} />}
          <StopBar label={u.stopAll} hint={u.stopAllA11y} onPress={onStop} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: color.background, alignItems: 'center'},
  column: {flex: 1, alignSelf: 'stretch'},
  columnWide: {alignSelf: 'center', width: 620, maxWidth: '100%'},
  top: {paddingHorizontal: 22, paddingTop: 14, gap: 14},
  segments: {flexDirection: 'row', gap: 6},
  segment: {flex: 1, height: 4, borderRadius: 2, backgroundColor: color.border},
  segmentOn: {backgroundColor: color.skyStrong},
  body: {paddingHorizontal: 22, paddingTop: 14, paddingBottom: 18, gap: 12},
  kickerRow: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24},
  back: {width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: color.border, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface},
  hello: {...type.screen, fontSize: 38, lineHeight: 42, color: color.text},
  skyRule: {width: 44, height: 4, borderRadius: 2, backgroundColor: color.skyStrong},
  h2: {...type.title, color: color.text},
  title: {...type.screen, color: color.text},
  story: {...type.body, color: color.secondaryText},
  hint: {...type.small, color: color.secondaryText, marginBottom: 4},
  pickers: {gap: 8},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  installRow: {minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.border, paddingVertical: 8},
  footer: {paddingHorizontal: 22, paddingTop: 10, paddingBottom: 14, gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.border, backgroundColor: color.surface},
});
