/** First-run welcome in three steps: MUMU greets, the three separate language choices, learning preferences.
 * Reuses the existing language profile and preference stores; nothing here is new engine behaviour.
 */
import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {canSelectCourseLanguage, canSelectCoursePair, interfaceLanguageNames, interfaceLanguages, languageNames, mumuTalkUi, targetLanguages, uiText,
  withInterfaceLanguage, withNativeLanguage, withTarget, type ExperiencePreferences, type LanguageProfile} from '@voicefirst/core';
import {MumuTutor} from './MumuTutor';
import {LearningAdjustments} from './LearningAdjustments';
import {Body, Btn, Chip, H1, Small, color, fill} from './mumu-talk-ui';

export function LanguagePickers({profile, onChange, onBeforeChange}: {profile: LanguageProfile; onChange: (p: LanguageProfile) => void; onBeforeChange?: () => void}) {
  const {nativeLanguage, target, interfaceLanguage} = profile;
  const t = uiText(interfaceLanguage);
  const u = mumuTalkUi(interfaceLanguage);
  return (
    <View style={s.pickers}>
      <Text style={s.label}>{t.nativeLanguage}</Text>
      <Small>{u.w2Native}</Small>
      <View style={s.row}>{targetLanguages.filter(canSelectCourseLanguage).map(lang =>
        <Chip key={lang} active={nativeLanguage === lang} label={languageNames[lang]} onPress={() => { onBeforeChange?.(); onChange(withNativeLanguage(profile, lang)); }} />)}</View>
      <Text style={s.label}>{t.targetLanguage}</Text>
      <Small>{u.w2Target}</Small>
      <View style={s.row}>{targetLanguages.filter(lang => lang !== nativeLanguage && canSelectCoursePair(nativeLanguage,lang)).map(lang =>
        <Chip key={lang} active={target === lang} label={languageNames[lang]} onPress={() => { onBeforeChange?.(); onChange(withTarget(profile, lang)); }} />)}</View>
      <Text style={s.label}>{t.interfaceLanguage}</Text>
      <Small>{u.w2Interface}</Small>
      <View style={s.row}>{interfaceLanguages.map(lang =>
        <Chip key={lang} active={interfaceLanguage === lang} label={interfaceLanguageNames[lang]} onPress={() => onChange(withInterfaceLanguage(profile, lang))} />)}</View>
    </View>
  );
}

export function WelcomeFlow({profile, onProfile, settings, onSettings, speaking, onListen, onStop, onDone}: {
  profile: LanguageProfile; onProfile: (p: LanguageProfile) => void;
  settings: ExperiencePreferences; onSettings: (s: ExperiencePreferences) => void;
  speaking: boolean; onListen: () => void; onStop: () => void; onDone: () => void;
}) {
  const [step, setStep] = useState(1);
  const ui = profile.interfaceLanguage;
  const u = mumuTalkUi(ui);
  const t = uiText(ui);
  const next = () => { onStop(); if (step < 3) setStep(step + 1); else onDone(); };
  return (
    <View style={s.root}>
      <View style={s.dots} accessibilityRole="progressbar" accessibilityLabel={fill(u.welcomeStep, {n: step})} accessibilityValue={{min: 1, max: 3, now: step}}>
        {[1, 2, 3].map(n => <View key={n} style={[s.dot, n === step && s.dotOn, n < step && s.dotDone]} />)}
      </View>
      <ScrollView contentContainerStyle={s.body}>
        <Text style={s.stepText}>{fill(u.welcomeStep, {n: step})}</Text>
        {step === 1 && <>
          <View style={s.halo}><MumuTutor state={speaking ? 'habla' : 'saludo'} speaking={speaking} size={190} language={ui} /></View>
          <H1>{u.w1Title}</H1>
          <Body muted>{u.w1Body}</Body>
          <Btn label={speaking ? t.stopAudio : t.listenExample} onPress={speaking ? onStop : onListen} />
          <Small>{t.betaShort}</Small>
        </>}
        {step === 2 && <>
          <H1>{u.w2Title}</H1>
          <Body muted>{u.w2Body}</Body>
          <LanguagePickers profile={profile} onChange={onProfile} onBeforeChange={onStop} />
        </>}
        {step === 3 && <>
          <H1>{u.w3Title}</H1>
          <Body muted>{u.w3Body}</Body>
          <LearningAdjustments settings={settings} onChange={onSettings} ui={t} />
          <Small>{u.w3StartsAt}</Small>
        </>}
      </ScrollView>
      <View style={s.footer}>
        <Btn big variant="primary" label={step < 3 ? u.welcomeNext : u.welcomeStart} onPress={next} />
        <View style={s.footRow}>
          {step > 1 && <Btn variant="quiet" style={s.flex} label={u.welcomeBack} onPress={() => { onStop(); setStep(step - 1); }} />}
          {step > 1 && <Btn variant="quiet" style={s.flex} label={u.welcomeLater} onPress={() => { onStop(); onDone(); }} />}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: color.bg},
  dots: {flexDirection: 'row', gap: 8, justifyContent: 'center', paddingTop: 22},
  dot: {width: 28, height: 6, borderRadius: 3, backgroundColor: color.border},
  dotOn: {backgroundColor: color.sky}, dotDone: {backgroundColor: color.violet},
  body: {padding: 22, gap: 14, alignItems: 'stretch'},
  stepText: {color: color.lavender, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase'},
  halo: {alignSelf: 'center', width: 230, height: 230, borderRadius: 115, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B2260', borderWidth: 2, borderColor: '#3E4AA0', marginVertical: 8},
  pickers: {gap: 8},
  label: {color: color.text, fontSize: 17, fontWeight: '700', marginTop: 10},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  footer: {padding: 18, gap: 8, borderTopWidth: 1, borderTopColor: color.border, backgroundColor: color.bgDeep},
  footRow: {flexDirection: 'row', gap: 8},
  flex: {flex: 1},
});
