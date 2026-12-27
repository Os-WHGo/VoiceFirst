/** Optional 2.6 s start transition, fully local: the historical Makers Unbound logo turns into MUMU and
 * presents Mumu Talk. Built with React Native Animated only (no video, no remote assets, no extra library).
 * Tap anywhere to skip. With "reduce motion" on, a static welcome is shown instead.
 */
import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {mumuTalkUi, type TargetLanguage} from '@voicefirst/core';
import {mumuSourcesSkyviolet} from './mumu-sources-skyviolet';
import {color, font} from './mumu-talk-ui';

const logo = require('./assets/brand/makers-unbound-logo-white.png');
export const INTRO_MS = 2600;

export function MumuTalkIntro({language, onDone}: {language: TargetLanguage; onDone: () => void}) {
  const u = mumuTalkUi(language);
  const [reduced, setReduced] = useState<boolean | null>(null);
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const logoIn = useRef(new Animated.Value(0)).current;
  const morph = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(on => { if (alive) setReduced(!!on); }).catch(() => { if (alive) setReduced(false); });
    if (!AccessibilityInfo.isReduceMotionEnabled) setReduced(false);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      const t = setTimeout(finish, 1400);
      return () => clearTimeout(t);
    }
    const ease = Easing.bezier(0.2, 0.7, 0.2, 1);
    const anim = Animated.sequence([
      Animated.timing(logoIn, {toValue: 1, duration: 700, easing: ease, useNativeDriver: true}),
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(morph, {toValue: 1, duration: 750, easing: ease, useNativeDriver: true}),
        Animated.sequence([Animated.delay(450), Animated.timing(title, {toValue: 1, duration: 600, easing: ease, useNativeDriver: true})]),
      ]),
      Animated.delay(150),
    ]);
    anim.start(({finished}) => { if (finished) finish(); });
    return () => anim.stop();
  }, [reduced]);

  const master = mumuSourcesSkyviolet['MASTER@dark'] ?? mumuSourcesSkyviolet.EXP00;
  if (reduced) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${u.brand}, ${u.byline}`} accessibilityHint={u.introSkip} onPress={finish} style={s.wrap}>
        <Image source={master} style={s.mumu} resizeMode="contain" />
        <Text style={s.title}>{u.brand}</Text>
        <Text style={s.byline}>{u.byline}</Text>
      </Pressable>
    );
  }
  const logoOpacity = Animated.multiply(logoIn, morph.interpolate({inputRange: [0, 0.6, 1], outputRange: [1, 0.15, 0]}));
  const logoScale = Animated.add(logoIn.interpolate({inputRange: [0, 1], outputRange: [0.9, 1]}), morph.interpolate({inputRange: [0, 1], outputRange: [0, 0.18]}));
  const mumuOpacity = morph.interpolate({inputRange: [0, 0.35, 1], outputRange: [0, 0.6, 1]});
  const mumuScale = morph.interpolate({inputRange: [0, 1], outputRange: [0.72, 1]});
  const titleY = title.interpolate({inputRange: [0, 1], outputRange: [14, 0]});
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={u.introA11y} accessibilityHint={u.introSkip} onPress={finish} style={s.wrap}>
      <View style={s.stage}>
        <Animated.Image source={logo} resizeMode="contain" style={[s.logo, {opacity: logoOpacity, transform: [{scale: logoScale}]}]} />
        <Animated.Image source={master} resizeMode="contain" style={[s.mumu, s.abs, {opacity: mumuOpacity, transform: [{scale: mumuScale}]}]} />
      </View>
      <Animated.View style={{opacity: title, transform: [{translateY: titleY}], alignItems: 'center'}}>
        <Text style={s.title}>{u.brand}</Text>
        <Text style={s.byline}>{u.byline}</Text>
      </Animated.View>
      <Text style={s.skip}>{u.introSkip}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: {flex: 1, backgroundColor: color.bgDeep, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24},
  stage: {width: 240, height: 240, alignItems: 'center', justifyContent: 'center'},
  logo: {width: 200, height: 220},
  mumu: {width: 240, height: 240},
  abs: {position: 'absolute'},
  title: {color: color.text, fontSize: 36, fontWeight: '800', letterSpacing: 0.5, fontFamily: font.family, textAlign: 'center'},
  byline: {color: color.lavender, fontSize: 15, fontWeight: '600', letterSpacing: 1.2, fontFamily: font.family, textAlign: 'center', marginTop: 4},
  skip: {position: 'absolute', bottom: 36, color: color.muted, fontSize: 14, fontFamily: font.family},
});
