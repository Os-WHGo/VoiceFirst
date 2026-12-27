import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Image, View, type ImageSourcePropType} from 'react-native';
import {MumuFaceController, type MumuFaceManifest, type MumuFrame} from '@voicefirst/core';

/**
 * Renders MUMU from aligned full-frame sprites + eye patches (see data/mumu/mumu-face-manifest.json).
 *
 * Not wired into lessons yet: the art lives outside this public repository until the owner
 * authorises distribution. Pass `sources` (sprite id -> require(...) or {uri}) from wherever the
 * build bundles the art; ids missing from `sources` render nothing instead of crashing.
 *
 * The component owns only the animation loop. Audio time comes from the caller (`nowMs`), so the
 * mouth follows the real player position (expo-audio currentTime) and not a JS timer.
 */
export interface MumuFaceProps {
  controller: MumuFaceController;
  manifest: MumuFaceManifest;
  sources: Readonly<Record<string, ImageSourcePropType>>;
  /** Dark background: use the cream-rim variants (sources keyed `<id>@dark`). */
  dark?: boolean;
  size?: number;
  /** Clock in ms; defaults to performance.now(). Pass the audio player position while a clip plays. */
  nowMs?: () => number;
  /** Stop the loop (e.g. app in background, screen hidden) to save battery. */
  active?: boolean;
  accessibilityLabel?: string;
}

export function MumuFace({controller, manifest, sources, dark = false, size = 120, nowMs, active = true, accessibilityLabel}: MumuFaceProps): React.JSX.Element {
  const clock = nowMs ?? (() => (globalThis.performance?.now?.() ?? Date.now()));
  const [frame, setFrame] = useState<MumuFrame>(() => controller.frame(clock()));
  const last = useRef('');
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setReduced).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      const f = controller.frame(clock());
      // Re-render only when something visible changed (sprite, eyes or fade step).
      const key = `${f.sprite}|${f.eyes ?? ''}|${f.fadeFrom ? `${f.fadeFrom.sprite}:${f.fadeFrom.opacity.toFixed(2)}` : ''}`;
      if (key !== last.current) {
        last.current = key;
        setFrame(f);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, controller]);

  const src = (id: string | null | undefined) => (id ? sources[dark ? `${id}@dark` : id] ?? sources[id] : undefined);
  const layer = (id: string | null | undefined, opacity = 1) => {
    const s = src(id);
    if (!s) return null;
    return <Image source={s} style={{position: 'absolute', left: 0, top: 0, width: size, height: size, opacity}} resizeMode="contain" fadeDuration={0} />;
  };
  const showFade = frame.fadeFrom && !reduced;
  void manifest; // reserved for anchor-aware layouts (speech bubble placement)
  return (
    <View
      style={{width: size, height: size}}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? 'MUMU'}
    >
      {showFade ? layer(frame.fadeFrom!.sprite, frame.fadeFrom!.opacity) : null}
      {/* New pose fully opaque on top; the previous pose fades out underneath (no alpha dip). */}
      {layer(frame.sprite)}
      {layer(frame.eyes)}
    </View>
  );
}
