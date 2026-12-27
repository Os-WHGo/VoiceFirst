import React, {useEffect, useMemo, useState} from 'react';
import {AccessibilityInfo, AppState} from 'react-native';
import {MumuFaceController, MUMU_TRANSIENT_STATES, MUMU_TRANSIENT_HOLD_MS, validateMumuManifest, type MumuFaceManifest, type MumuTutorState, type TargetLanguage} from '@voicefirst/core';
import {MumuFace} from './MumuFace';
import {mumuSources as classicSources} from './mumu-sources';
import {mumuSourcesSkyviolet} from './mumu-sources-skyviolet';
import classicManifestJson from './assets/mumu/manifest.json';
import skyvioletManifestJson from './assets/mumu-skyviolet/manifest.json';
import {subscribeMumuSpeech,cuesAtRate,mumuNow,type MumuSpeech} from './mumu-speech';

// V3 «Planeta MUMU»: the delivered mockups use the authorized classic sprites (the kit's EXP/MOU PNGs are
// byte-identical to assets/mumu/light). The SkyViolet set stays bundled as a QA candidate and is used only
// when this switch is turned on after the owner's visual review (and its manifest validates).
const USE_SKYVIOLET_CANDIDATE = false;
const skyviolet = skyvioletManifestJson as unknown as MumuFaceManifest;
const useSkyviolet = USE_SKYVIOLET_CANDIDATE && validateMumuManifest(skyviolet).length === 0;
const manifest = useSkyviolet ? skyviolet : classicManifestJson as unknown as MumuFaceManifest;
const mumuSources = useSkyviolet ? mumuSourcesSkyviolet : classicSources;
export const mumuLibrary = {name: useSkyviolet ? 'skyviolet-candidate' : 'classic', manifest, sources: mumuSources};
const manifestOk = validateMumuManifest(manifest).length === 0;
const now = mumuNow;

const label: Record<TargetLanguage, string> = {
  es: 'MUMU, tu tutor', 'en-CA': 'MUMU, your tutor', 'fr-CA': 'MUMU, ton tuteur',
  'pt-BR': 'MUMU, seu tutor', de: 'MUMU, dein Tutor', it: 'MUMU, il tuo tutor',
};

/**
 * MUMU reacting to the lesson. Display only: it never opens or closes the microphone.
 * Mouth: a voice-pack clip with build-time Rhubarb cues gives real lip-sync, anchored on the player
 * position. System TTS, clips without cues and the home preview (`speaking`) use the procedural talk
 * rhythm, which is a talk animation, not lip-sync.
 */
export function MumuTutor({state, speaking, size = 128, language, dark = false}: {state: MumuTutorState; speaking: boolean; size?: number; language: TargetLanguage; /** Cream-rim sprites for dark backgrounds. */ dark?: boolean}): React.JSX.Element | null {
  const controller = useMemo(() => new MumuFaceController(manifest, {seed: 11}), []);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [settled, setSettled] = useState(false);
  const [speech, setSpeech] = useState<MumuSpeech>(null);
  useEffect(() => subscribeMumuSpeech(setSpeech), []);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(on => { if (alive) controller.setReducedMotion(on); }).catch(() => undefined);
    const motion = AccessibilityInfo.addEventListener?.('reduceMotionChanged', on => controller.setReducedMotion(on));
    const app = AppState.addEventListener('change', s => setForeground(s === 'active'));
    return () => { alive = false; motion?.remove(); app.remove(); };
  }, [controller]);

  // A reaction pose holds briefly, then MUMU settles to the waiting face, where it can blink.
  useEffect(() => {
    setSettled(false);
    if (!MUMU_TRANSIENT_STATES.has(state)) return;
    const timer = setTimeout(() => setSettled(true), MUMU_TRANSIENT_HOLD_MS);
    return () => clearTimeout(timer);
  }, [state]);
  const shown: MumuTutorState = settled ? 'espera' : state;
  useEffect(() => { controller.setState(shown, now()); }, [controller, shown]);
  useEffect(() => {
    if (speech?.kind === 'clip' && speech.cues) controller.startSpeech(speech.startedAtMs, {cues: cuesAtRate(speech.cues, speech.rate)});
    else if (speech || speaking) controller.startSpeech(now(), 'procedural');
    else controller.stopSpeech(now());
  }, [controller, speaking, speech]);

  if (!manifestOk) return null;
  return <MumuFace controller={controller} manifest={manifest} sources={mumuSources} dark={dark} size={size} nowMs={now} active={foreground} accessibilityLabel={label[language]} />;
}
