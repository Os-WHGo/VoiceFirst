/** Optional 2.4 s start transition from the V3 storyboard, fully local (React Native Animated; no video, no
 * remote assets, no extra library):
 *   0.0 s historical Makers Unbound logo on navy ink → 0.8 s Planeta MUMU with MUMU on a light background →
 *   1.6 s «Mumu Talk / by Makers Unbound» → 2.4 s the welcome (or Today) underneath.
 * It is an overlay: the app below has already mounted, so the engine never waits for the animation.
 * "Saltar" (and a tap anywhere) skips it. With "reduce motion" on, a static frame is shown briefly instead.
 */
import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {mumuTalkUi, type TargetLanguage} from '@voicefirst/core';
import {mumuSources} from './mumu-sources';
import {color, fonts, makersUnboundLogo, planetArt, type, themed} from './mumu-talk-ui';

export const INTRO_MS = 2400;
export const INTRO_REDUCED_MS = 1200;

export function MumuTalkIntro({language, onDone}: {language: TargetLanguage; onDone: () => void}) {
  const u = mumuTalkUi(language);
  const {width, height} = useWindowDimensions();
  const [reduced, setReduced] = useState<boolean | null>(null);
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const t = useRef(new Animated.Value(0)).current; // 0 → 1 over INTRO_MS

  useEffect(() => {
    let alive = true;
    if (!AccessibilityInfo.isReduceMotionEnabled) setReduced(false);
    else AccessibilityInfo.isReduceMotionEnabled().then(on => { if (alive) setReduced(!!on); }).catch(() => { if (alive) setReduced(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (reduced === null) return;
    if (reduced) { const timer = setTimeout(finish, INTRO_REDUCED_MS); return () => clearTimeout(timer); }
    const anim = Animated.timing(t, {toValue: 1, duration: INTRO_MS, easing: Easing.linear, useNativeDriver: true});
    anim.start(({finished}) => { if (finished) finish(); });
    return () => anim.stop();
  }, [reduced]);

  // Storyboard keyframes as fractions of 2.4 s: 0.8 s = 0.333, 1.6 s = 0.667.
  const at = (input: number[], output: number[]) => t.interpolate({inputRange: input, outputRange: output, extrapolate: 'clamp'});
  const bandW = Math.min(width, 560), bandH = Math.round(bandW * 0.56);
  const mumuSize = Math.round(bandH * 0.78);
  const scene = (still: boolean) => (
    <View style={[s.band, {width: bandW, height: bandH}]}>
      <Image accessible={false} source={planetArt} resizeMode="cover" style={[StyleSheet.absoluteFill, {width: '100%', height: '100%'}]}/>
      {still
        ? <Image accessible={false} source={mumuSources.EXP02} style={{width: mumuSize, height: mumuSize}} resizeMode="contain"/>
        : <>
          <Animated.Image accessible={false} source={mumuSources.EXP00} resizeMode="contain" style={[{width: mumuSize, height: mumuSize}, s.abs, {opacity: at([0.55, 0.62], [1, 0])}]}/>
          <Animated.Image accessible={false} source={mumuSources.EXP02} resizeMode="contain" style={[{width: mumuSize, height: mumuSize}, {opacity: at([0.55, 0.62], [0, 1])}]}/>
        </>}
    </View>
  );
  const titles = <View style={s.titles}>
    <Text style={s.title}>{u.brand}</Text>
    <Text style={s.byline}>{u.byline}</Text>
  </View>;

  if (reduced) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${u.brand}, ${u.byline}`} accessibilityHint={u.introSkip} onPress={finish} style={[s.wrap, s.light]}>
        <View style={s.center}>{scene(true)}{titles}</View>
        <Text style={[s.skip, {color: color.text}]}>{u.introSkip}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={u.introA11y} accessibilityHint={u.introSkip} onPress={finish} style={[s.wrap, s.light]}>
      {/* Planet and title on the light background. The band rises slightly at 1.6 s to make room for the name. */}
      <Animated.View style={[s.center, {opacity: at([0.25, 0.36], [0, 1]), transform: [{translateY: at([0.58, 0.7], [Math.round(height * 0.06), 0])}]}]}>
        {scene(false)}
        <Animated.View style={{opacity: at([0.6, 0.72], [0, 1]), transform: [{translateY: at([0.6, 0.72], [12, 0])}]}}>{titles}</Animated.View>
      </Animated.View>
      {/* 0.0 s: historical logo on navy ink, fading out before 0.8 s. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.ink, {opacity: at([0.2, 0.33], [1, 0])}]}>
        <Animated.Image accessible={false} source={makersUnboundLogo} resizeMode="contain"
          style={{width: Math.min(width * 0.72, 300), height: Math.min(width * 0.72, 300) * 210 / 580, transform: [{scale: at([0, 0.3], [0.96, 1.02])}]}}/>
      </Animated.View>
      <Animated.Text style={[s.skip, {color: '#FFFFFF', opacity: at([0.2, 0.33], [1, 0])}]}>{u.introSkip}</Animated.Text>
      <Animated.Text style={[s.skip, {color: color.text, opacity: at([0.2, 0.33], [0, 1])}]}>{u.introSkip}</Animated.Text>
    </Pressable>
  );
}

const s=themed(()=>StyleSheet.create({
  wrap: {flex: 1},
  light: {backgroundColor: color.background},
  ink: {backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22},
  band: {overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end'},
  abs: {position: 'absolute', bottom: 0},
  titles: {alignItems: 'center', gap: 2, paddingHorizontal: 24},
  // The official intro keeps its approved lockup size.
  title: {...type.screen, fontSize: 34, lineHeight: 38, letterSpacing: -0.8, color: color.text, textAlign: 'center'},
  byline: {...type.body, color: color.secondaryText, textAlign: 'center', fontFamily: fonts.regular},
  skip: {position: 'absolute', bottom: 34, alignSelf: 'center', ...type.body, minHeight: 44, paddingHorizontal: 20, paddingVertical: 12},
}));
