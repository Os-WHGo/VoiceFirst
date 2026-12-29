/** Mumu Talk design system, visual direction V3 «Planeta MUMU» (light theme, coral primary, MUMU sky/violet).
 * Tokens and components follow the designer's kit (kit/components/tokens.ts, MumuUI.tsx, Icon.tsx); fonts are
 * bundled locally (Nunito Bold, DM Sans — SIL OFL 1.1, licences in assets/v3/fonts). Presentation only: nothing
 * here opens audio or the microphone.
 */
import React, {useEffect, useReducer, useState, type ReactNode} from 'react';
import {AccessibilityInfo, ActivityIndicator, Appearance, Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType, type ImageStyle, type StyleProp, type TextStyle, type ViewStyle} from 'react-native';
import {useFonts} from 'expo-font';

const lightPalette = {
  background: '#FBFCFE', surface: '#FFFFFF', text: '#182941', secondaryText: '#53657A', border: '#DCE6ED',
  primary: '#C84436', onPrimary: '#FFFFFF', primaryTint: '#D8F0FA', sky: '#6EC6F0', skyStrong: '#47AADA',
  /** Coral for text and icons (links, selected tab, quiet buttons); fills keep `primary`. */
  accent: '#C84436', coralTint: '#FBE7E4', skyText: '#1F5F80',
  disabled: '#E8EDF1', disabledText: '#526277', stop: '#AF3028', stopBorder: '#C84436',
  correct: '#176A53', correctTint: '#D9F1E9', warning: '#754222', warningTint: '#FFF2E9',
  mouse: '#6EC6F0', cat: '#966CE6', cream: '#FFF0D4', blush: '#FF8FA3', outline: '#4A1F1E',
  /** Navy ink behind the Makers Unbound logo in the intro storyboard. */
  ink: '#182941', inputBorder: '#7A8CA0', rowFill: '#F3F6F9', tile: '#EEF3F7', switchOff: '#C9D4DD',
  glass: 'rgba(255,255,255,0.88)', glassEdge: 'rgba(255,255,255,0.95)', sceneShade: 'transparent', shadow: '#182941',
};
export type Palette = {[K in keyof typeof lightPalette]: string};
/** Dark «crepúsculo» variant: same coral, sky and violet identity on navy. Text pairs keep at least 4.5:1. The
 * mascot's SkyViolet sprites are never recoloured; the planet art is only shaded. */
const darkPalette: Palette = {
  background: '#0F1824', surface: '#172333', text: '#EAF1F7', secondaryText: '#A9B8C7', border: '#2A3A4E',
  primary: '#C84436', onPrimary: '#FFFFFF', primaryTint: '#16384A', sky: '#6EC6F0', skyStrong: '#5BB8E6',
  accent: '#FF9A8A', coralTint: '#3A2326', skyText: '#9ED8F5',
  disabled: '#243245', disabledText: '#9AA9BA', stop: '#FF9A8A', stopBorder: '#E0644F',
  correct: '#6FD6AE', correctTint: '#12362D', warning: '#FFC9A3', warningTint: '#33261C',
  mouse: '#6EC6F0', cat: '#966CE6', cream: '#FFF0D4', blush: '#FF8FA3', outline: '#4A1F1E',
  ink: '#0B1320', inputBorder: '#6F8399', rowFill: '#1C2A3C', tile: '#1F2D40', switchOff: '#3A4B60',
  glass: 'rgba(23,35,51,0.88)', glassEdge: 'rgba(255,255,255,0.10)', sceneShade: 'rgba(11,22,38,0.55)', shadow: '#000000',
};
/** Live palette. Styles read it through `themed`, so a theme change rebuilds them on the next render. */
export const color: Palette = {...lightPalette};

export type AppearanceChoice = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';
let scheme: Scheme = 'light';
let themeVersion = 0;
const themeListeners = new Set<() => void>();
/** The system scheme is read only when the app starts or the learner changes the setting: never mid-use. */
export const resolveScheme = (choice: AppearanceChoice): Scheme => choice === 'system' ? (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light') : choice;
export const currentScheme = () => scheme;
export function applyScheme(next: Scheme) {
  if (next === scheme) return;
  scheme = next;
  Object.assign(color, next === 'dark' ? darkPalette : lightPalette);
  themeVersion += 1;
  themeListeners.forEach(l => l());
}
export function useThemeVersion(): number {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { themeListeners.add(refresh); return () => { themeListeners.delete(refresh); }; }, []);
  return themeVersion;
}
/** Wraps a module-level StyleSheet so it is rebuilt from the live palette after a theme change. */
export function themed<T extends object>(factory: () => T): T {
  let cache = factory(), built = themeVersion;
  return new Proxy({} as T, {get: (_t, key) => { if (built !== themeVersion) { cache = factory(); built = themeVersion; } return (cache as Record<string | symbol, unknown>)[key]; }});
}
applyScheme(resolveScheme('system'));
/** 8-point grid; 4 only for fine inner adjustments. */
export const space = {xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40} as const;
export const radius = {small: 8, button: 12, card: 16} as const;
/** 8-point grid. Never below 44 for any target; primary 56, secondary and stop 48, rows and tabs 56. */
export const touch = {minimum: 48, secondary: 48, stop: 48, button: 56, row: 56, tab: 56} as const;
export const fonts = {regular: 'DMSans-Regular', regularBold: 'DMSans-Bold', bold: 'Nunito-Bold', display: 'Nunito-Bold'} as const;
export const type = {
  // Four size levels only (Nunito Bold for display and labels, DM Sans for reading text):
  // 1 · frase 40/48 — the phrase being learned and the welcome greeting.
  // 2 · título 28/34 — screen titles, next lesson, class instructions without a phrase.
  // 3 · cuerpo 16/24 — reading text, buttons, rows and section labels.
  // 4 · secundario 13/20 — translations, notes, captions, kickers and tab labels.
  caption: {fontSize:13,lineHeight:20, fontFamily: fonts.regular},
  small: {fontSize:13,lineHeight:20, fontFamily: fonts.regular},
  body: {fontSize:16,lineHeight:24, fontFamily: fonts.regular},
  label: {fontSize:16,lineHeight:24, fontFamily: fonts.bold},
  title: {fontSize:28,lineHeight:34, fontFamily: fonts.bold, letterSpacing: -0.3},
  screen: {fontSize:28,lineHeight:34, fontFamily: fonts.bold, letterSpacing: -0.3},
  phrase: {fontSize:40,lineHeight:48, fontFamily: fonts.bold, letterSpacing: -0.5},
  kicker: {fontSize:13,lineHeight:20, fontFamily: fonts.regularBold, letterSpacing: 0.6, textTransform: 'uppercase'},
} as const satisfies Record<string, TextStyle>;
/** Wide (tablet / desktop web) layout with the side rail, as in the 1440×900 mockups. */
export const WIDE = 840;
export function useWide(): boolean { return useWindowDimensions().width >= WIDE; }

/** Loads the bundled fonts. Resolves to true on error too, so text falls back to the system face instead of blocking. */
export function useMumuFonts(): boolean {
  const [loaded, error] = useFonts({
    'Nunito-Bold': require('./assets/v3/fonts/Nunito_700Bold.ttf'),
    'DMSans-Regular': require('./assets/v3/fonts/DMSans_400Regular.ttf'),
    'DMSans-Bold': require('./assets/v3/fonts/DMSans_700Bold.ttf'),
  });
  return loaded || !!error;
}

const icons = {
  arrow: require('./assets/v3/icons/arrow.png'), book: require('./assets/v3/icons/book.png'), chat: require('./assets/v3/icons/chat.png'),
  check: require('./assets/v3/icons/check.png'), chevron: require('./assets/v3/icons/chevron.png'), close: require('./assets/v3/icons/close.png'),
  folder: require('./assets/v3/icons/folder.png'), globe: require('./assets/v3/icons/globe.png'), home: require('./assets/v3/icons/home.png'),
  lab: require('./assets/v3/icons/lab.png'), lock: require('./assets/v3/icons/lock.png'), mic: require('./assets/v3/icons/mic.png'),
  mic_off: require('./assets/v3/icons/mic_off.png'), pause: require('./assets/v3/icons/pause.png'), pin: require('./assets/v3/icons/pin.png'),
  play: require('./assets/v3/icons/play.png'), practice: require('./assets/v3/icons/practice.png'), prag: require('./assets/v3/icons/prag.png'),
  repeat: require('./assets/v3/icons/repeat.png'), settings: require('./assets/v3/icons/settings.png'), sound: require('./assets/v3/icons/sound.png'),
  speed: require('./assets/v3/icons/speed.png'), stop: require('./assets/v3/icons/stop.png'),
} satisfies Record<string, ImageSourcePropType>;
export type MumuIconName = keyof typeof icons;
/** Decorative icon (hidden from screen readers): every control that carries one also has a text label. */
export function MumuIcon({name, size = 24, tint = color.text, style}: {name: MumuIconName; size?: number; tint?: string; style?: StyleProp<ImageStyle>}) {
  return <Image accessible={false} accessibilityElementsHidden importantForAccessibility="no" source={icons[name]} resizeMode="contain" style={[{width: size, height: size, tintColor: tint}, style]}/>;
}
export const planetArt = require('./assets/v3/art/planet-mumu.jpg');
export const makersUnboundLogo = require('./assets/v3/art/makers-unbound-official.png');

type Variant = 'primary' | 'secondary' | 'quiet' | 'stop';
export function Btn({label, onPress, variant = 'secondary', disabled = false, icon, hint, style, a11yLabel}:
  {label: string; onPress: () => void; variant?: Variant; disabled?: boolean; icon?: MumuIconName; hint?: string; style?: StyleProp<ViewStyle>; a11yLabel?: string}) {
  const fg = disabled ? color.disabledText : variant === 'primary' ? color.onPrimary : variant === 'stop' ? color.stop : variant === 'quiet' ? color.accent : color.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityHint={hint} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
      style={({pressed}) => [s.btn, s[variant], disabled && s.btnDisabled, pressed && !disabled && s.pressed, style]}>
      {icon && <MumuIcon name={icon} size={20} tint={fg}/>}
      <Text style={[type.label, {color: fg, flexShrink: 1, textAlign: 'center'}]}>{label}</Text>
    </Pressable>
  );
}
export function Chip({label, active, onPress, disabled = false}: {label: string; active: boolean; onPress: () => void; disabled?: boolean}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{selected: active, disabled}} disabled={disabled} onPress={onPress}
      style={({pressed}) => [s.chip, active && s.chipOn, disabled && s.btnDisabled, pressed && !disabled && s.pressed]}>
      <Text style={[active ? type.label : type.body, {color: disabled ? color.disabledText : color.text}]}>{label}</Text>
    </Pressable>
  );
}
/** Glass is used only where text sits over the Planeta MUMU art. It turns opaque under the low-stimulation view
 * (set by the app from the learner's choice) and when the system asks for reduced transparency. */
let calmVisual = false;
const calmListeners = new Set<() => void>();
export function setCalmVisual(on: boolean) { if (on !== calmVisual) { calmVisual = on; calmListeners.forEach(l => l()); } }
const webReducedTransparency = () => Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches;
export function useGlass(): boolean {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [reduced, setReduced] = useState(webReducedTransparency);
  useEffect(() => {
    calmListeners.add(refresh);
    let alive = true;
    if (Platform.OS === 'ios') AccessibilityInfo.isReduceTransparencyEnabled?.().then(on => { if (alive) setReduced(on); }).catch(() => undefined);
    const sub = Platform.OS === 'ios' ? AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', setReduced) : undefined;
    return () => { alive = false; calmListeners.delete(refresh); sub?.remove?.(); };
  }, []);
  return !calmVisual && !reduced;
}
/** Frosted panel for text over the scene; an opaque surface with a border when glass is off. */
export function GlassPanel({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  const glass = useGlass();
  return <View style={[s.panel, glass ? s.glass : s.opaque, style]}>{children}</View>;
}
export function Card({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Kicker({children, style}: {children: ReactNode; style?: StyleProp<TextStyle>}) {
  return <Text style={[type.kicker, {color: color.secondaryText}, style]}>{children}</Text>;
}
/** Large screen title with the coral underline of the mockups. */
export function ScreenTitle({title, sub, underline = true}: {title: string; sub?: string; underline?: boolean}) {
  return <View style={s.screenHead}>
    <Text accessibilityRole="header" style={[type.screen, {color: color.text}]}>{title}</Text>
    {underline && <View style={s.underline}/>}
    {!!sub && <Text style={[type.body, {color: color.secondaryText}]}>{sub}</Text>}
  </View>;
}
export function H2({children}: {children: ReactNode}) {
  return <Text accessibilityRole="header" style={[type.title, {color: color.text}]}>{children}</Text>;
}
export function Body({children, muted = false, style}: {children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle>}) {
  return <Text style={[type.body, {color: muted ? color.secondaryText : color.text}, style]}>{children}</Text>;
}
export function Small({children, style}: {children: ReactNode; style?: StyleProp<TextStyle>}) {
  return <Text style={[type.small, {color: color.secondaryText}, style]}>{children}</Text>;
}
/** Notice in warning tint with the coral rule (synthetic voice, scope limits, device caveats). */
export function Note({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[s.note, style]}><Text style={[type.small, {color: color.warning}]}>{children}</Text></View>;
}
export function Pill({label}: {label: string}) {
  return <View style={s.pill}><Text style={[type.caption, {fontFamily: fonts.regularBold, color: color.secondaryText, letterSpacing: 0.6, fontSize:13}]} numberOfLines={1}>{label.toUpperCase()}</Text></View>;
}
export function ListRow({title, subtitle, onPress, icon, disabled = false, external = false}:
  {title: string; subtitle?: string; onPress?: () => void; icon?: MumuIconName; disabled?: boolean; external?: boolean}) {
  const body = <>
    {icon && <View style={s.rowIcon}><MumuIcon name={icon} size={20} tint={color.skyStrong}/></View>}
    <View style={{flex: 1, minWidth: 0, gap:2}}>
      <Text style={[type.label, {color: disabled ? color.disabledText : color.text}]}>{title}</Text>
      {!!subtitle && <Text style={[type.small, {color: color.secondaryText}]}>{subtitle}</Text>}
    </View>
    {onPress && (external ? <MumuIcon name="arrow" size={18} tint={color.text} style={{transform: [{rotate: '-45deg'}]}}/> : <MumuIcon name="chevron" size={18} tint={color.secondaryText}/>)}
  </>;
  return onPress
    ? <Pressable accessibilityRole={external ? 'link' : 'button'} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed}) => [s.listRow, pressed && !disabled && s.pressed]}>{body}</Pressable>
    : <View style={s.listRow}>{body}</View>;
}
export type VoiceTone = 'speaking' | 'listening' | 'processing' | 'paused' | 'unavailable' | 'idle' | 'correct' | 'retry' | 'hint';
export const voiceDot = (tone: VoiceTone) => tone === 'listening' || tone === 'correct' ? color.correct : tone === 'speaking' || tone === 'hint' ? color.skyStrong
  : tone === 'processing' || tone === 'unavailable' || tone === 'retry' ? color.warning : color.secondaryText;
/** Each state has its own icon and words, so it never depends on colour alone. */
const toneIcon: Record<VoiceTone, MumuIconName> = {speaking: 'sound', listening: 'mic', processing: 'chat', paused: 'pause', unavailable: 'mic_off', idle: 'arrow', correct: 'check', retry: 'repeat', hint: 'chat'};
const toneFill = (tone: VoiceTone) => tone === 'listening' || tone === 'correct' ? color.correctTint : tone === 'speaking' || tone === 'hint' ? color.primaryTint
  : tone === 'processing' || tone === 'retry' || tone === 'unavailable' ? color.warningTint : color.rowFill;
export function VoiceStatus({tone, label}: {tone: VoiceTone; label: string}) {
  return <View accessibilityLiveRegion="polite" style={[s.voiceLine, s.voicePill, {backgroundColor: toneFill(tone)}]}>
    <MumuIcon name={toneIcon[tone]} size={16} tint={voiceDot(tone)}/>
    <Text style={[type.label, {color: color.text, flexShrink: 1}]}>{label}</Text>
  </View>;
}
/** Loading or waiting line: a system spinner (it stops under reduced motion on each platform) plus words. */
export function LoadingLine({label}: {label: string}) {
  return <View accessible accessibilityLiveRegion="polite" accessibilityLabel={label} style={s.loadingLine}>
    <ActivityIndicator size="small" color={color.skyStrong}/>
    <Text style={[type.body, {color: color.secondaryText, flexShrink: 1}]}>{label}</Text>
  </View>;
}
export function ProgressBar({value, total, label, style}: {value: number; total: number; label?: string; style?: StyleProp<ViewStyle>}) {
  const max = Math.max(1, total), now = Math.max(0, Math.min(value, max));
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min: 0, max, now}} style={[s.progress, style]}>
    <View style={[s.progressFill, {width: `${now / max * 100}%`}]}/>
  </View>;
}
/** Always-visible stop control: halts MUMU's voice and the microphone. */
export function StopBar({label, hint, onPress, style}: {label: string; hint: string; onPress: () => void; style?: StyleProp<ViewStyle>}) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint={hint} onPress={onPress} style={({pressed}) => [s.stopBar, style, pressed && s.pressed]}>
      <MumuIcon name="stop" size={14} tint={color.stop}/>
      <Text style={[type.label, {color: color.stop, flexShrink: 1, textAlign: 'center'}]}>{label}</Text>
    </Pressable>
  );
}
/** Switch look for a Pressable row (the Pressable owns role="switch" and the checked state). */
export function SwitchMark({on}: {on: boolean}) {
  return <View style={[s.switch, on && s.switchOn]}><View style={[s.knob, on && s.knobOn]}/></View>;
}
/** Brand line of the main screens: «Mumu Talk» + sky dash, «MAKERS UNBOUND», and the private-beta pill. */
export function BrandHeader({brand, maker, beta, pill = true}: {brand: string; maker: string; beta: string; pill?: boolean}) {
  return <View style={s.brandRow}>
    <View style={{flexShrink: 1}}>
      <View style={{flexDirection: 'row', alignItems: 'flex-start', gap:4}}>
        {/* Wordmark: part of the logo lockup, not a text level. */}
        <Text style={[type.title, {color: color.text, fontSize: 24, lineHeight: 30}]} numberOfLines={1}>{brand}</Text>
        <View style={s.dash}/>
      </View>
      <Text style={[type.kicker, {color: color.secondaryText, fontSize:10, letterSpacing: 1}]} numberOfLines={1}>{maker}</Text>
    </View>
    {pill && <Pill label={beta}/>}
  </View>;
}
/** Header of second-level screens: back chevron, centred title with the sky dash, beta pill. */
export function SubHeader({title, onBack, backLabel, beta}: {title: string; onBack: () => void; backLabel: string; beta: string}) {
  return <View style={s.subHead}>
    <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={({pressed}) => [s.square, pressed && s.pressed]}>
      <MumuIcon name="chevron" size={20} tint={color.text} style={{transform: [{rotate: '180deg'}]}}/>
    </Pressable>
    <View style={s.subTitleBox}>
      <Text style={[type.label, {color: color.text, fontSize:16,lineHeight:24, textAlign: 'center', flexShrink: 1}]} numberOfLines={1}>{title}</Text>
      <View style={s.dash}/>
    </View>
    <Pill label={beta}/>
  </View>;
}
/** The Planeta MUMU scene (welcome and Today only, never in class). MUMU stands free on the landscape: no circle. */
/** Planeta MUMU scene. With `bleed` it runs edge to edge (cancelling the screen's side padding), with no frame, and
 * fades into the page so MUMU stands in the landscape instead of inside a card. `label` sits on the sky. */
export function PlanetScene({children, height = 190, style, bleed, label, lift = 0}: {children?: ReactNode; height?: number; style?: StyleProp<ViewStyle>; bleed?: number; label?: string; lift?: number}) {
  if (bleed === undefined) return <View style={[s.planet, {height}, style]}>
    <Image accessible={false} source={planetArt} resizeMode="cover" style={[StyleSheet.absoluteFill, {width: '100%', height: '100%'}]}/>
    <View style={s.planetMumu}>{children}</View>
  </View>;
  return <View style={[s.planetBleed, {height, marginHorizontal: -bleed}, style]}>
    <Image accessible={false} source={planetArt} resizeMode="cover" style={[StyleSheet.absoluteFill, {width: '100%', height: '100%'}]}/>
    {scheme === 'dark' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: color.sceneShade}]}/>}
    <View style={[s.planetStage, {marginBottom: 8 + lift}]}>{children}</View>
    {/* Soft ground fade: thin opaque-to-clear bands, so it works the same on every platform without a gradient library. */}
    <View pointerEvents="none" style={s.planetFade}>{fadeSteps.map(o => <View key={o} style={{flex: 1, backgroundColor: color.background, opacity: o}}/>)}</View>
    {!!label && <Text style={[s.planetLabel, scheme === 'dark' && {color: color.text}]} numberOfLines={1}>{label}</Text>}
  </View>;
}
const fadeSteps = [0.06, 0.14, 0.24, 0.36, 0.5, 0.64, 0.78, 0.9, 1];
export const fill = (template: string, values: Readonly<Record<string, string | number>>) =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));

export const s = themed(() => StyleSheet.create({
  btn: {minHeight: touch.button, paddingHorizontal:16, paddingVertical:12, borderRadius: radius.button, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap:8},
  primary: {backgroundColor: color.primary, borderColor: color.primary},
  secondary: {backgroundColor: color.surface, borderColor: color.border, minHeight: touch.secondary},
  quiet: {backgroundColor: 'transparent', borderColor: 'transparent', minHeight: touch.minimum},
  stop: {backgroundColor: color.surface, borderColor: color.stopBorder, minHeight: touch.stop},
  btnDisabled: {backgroundColor: color.disabled, borderColor: color.border},
  pressed: {opacity: 0.76},
  chip: {minHeight: touch.minimum, borderRadius:8, paddingHorizontal:12, paddingVertical:8, justifyContent: 'center', borderWidth: 1, borderColor: color.border, backgroundColor: color.surface},
  chipOn: {borderColor: color.skyStrong, backgroundColor: color.primaryTint},
  card: {backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: radius.card, padding: space.md, gap: space.sm},
  screenHead: {gap:8},
  underline: {width: 44, height: 4, borderRadius: 2, backgroundColor: color.skyStrong, marginTop:2, marginBottom:8},
  note: {backgroundColor: color.warningTint, borderLeftWidth: 3, borderLeftColor: color.warning, borderRadius: 6, paddingVertical:8, paddingHorizontal:12},
  pill: {backgroundColor: color.tile, borderRadius:8, paddingHorizontal:8, paddingVertical:4, flexShrink: 0},
  listRow: {minHeight: touch.row, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical:8, paddingHorizontal:12, backgroundColor: color.rowFill, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.border},
  rowIcon: {width: 38, height: 38, borderRadius:8, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center'},
  voiceLine: {flexDirection: 'row', gap:8, alignItems: 'center', justifyContent: 'center', paddingVertical:4},
  dot: {width: 9, height: 9, borderRadius: 5},
  loadingLine: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48},
  voicePill: {alignSelf: 'center', borderRadius: 999, paddingVertical: 4, paddingHorizontal: 12, minHeight: 32},
  progress: {height: 6, backgroundColor: color.border, borderRadius: 4, overflow: 'hidden'},
  progressFill: {height: '100%', backgroundColor: color.skyStrong, borderRadius: 4},
  stopBar: {minHeight: touch.stop, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap:8, borderRadius: radius.button,
    borderWidth: 1.5, borderColor: color.stopBorder, backgroundColor: color.surface, paddingHorizontal:16},
  switch:{width:48,height:28,borderRadius:14,backgroundColor:color.switchOff,padding:4, justifyContent: 'center'},
  switchOn: {backgroundColor: color.skyStrong},
  knob:{width:20,height:20,borderRadius:10, backgroundColor: color.surface},
  knobOn: {alignSelf: 'flex-end'},
  brandRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap:12},
  dash: {width: 9, height: 3, borderRadius: 2, backgroundColor: color.sky, marginTop:8},
  subHead: {flexDirection: 'row', alignItems: 'center', gap:8, minHeight:56},
  subTitleBox: {flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap:4},
  square: {width: 48, height: 48, borderRadius:8, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center'},
  planet: {borderRadius: 16, overflow: 'hidden', backgroundColor: '#DDF2FC', justifyContent: 'flex-end', alignItems: 'center'},
  planetMumu: {alignItems: 'center', justifyContent: 'flex-end', paddingBottom:8},
  panel: {borderRadius: radius.card, padding: 16, gap: 8, borderWidth: 1},
  // 88 % white keeps body text above 4.5:1 on any part of the art; the blur only exists on web.
  glass: {backgroundColor: color.glass, borderColor: color.glassEdge, ...(Platform.OS === 'web' ? {backdropFilter: 'blur(14px) saturate(140%)'} as object : {}),
    shadowColor: color.shadow, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: {width: 0, height: 4}, elevation: 2},
  opaque: {backgroundColor: color.surface, borderColor: color.border},
  planetBleed: {overflow: 'hidden', backgroundColor: '#DDF2FC', justifyContent: 'flex-end', alignItems: 'center'},
  planetStage: {alignItems: 'center', justifyContent: 'flex-end', marginBottom: 8},
  planetFade: {position: 'absolute', left: 0, right: 0, bottom: 0, height: 56},
  // Centred on the sky: the art keeps its marks in the top corners.
  planetLabel: {position: 'absolute', top: 16, left: 0, right: 0, textAlign: 'center', ...type.kicker, color: color.secondaryText},
}));
/** Web preview: there is no local speech recognition there, so the app never pretends to listen. */
export const isWeb = Platform.OS === 'web';
