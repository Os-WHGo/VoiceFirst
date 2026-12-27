/** Mumu Talk design tokens and small shared pieces (night blue + lavender, MUMU sky blue / violet).
 * Typography: `font.family` is the single switch for the mockup typeface. It stays on the system font until
 * the font file named in the mockups is supplied with a licence that allows bundling (no remote fonts).
 */
import React from 'react';
import {Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle} from 'react-native';

export const color = {
  bg: '#0D1330', bgDeep: '#090E24', surface: '#161E45', surface2: '#1F2A5C', border: '#2E3A72',
  text: '#F4F2FF', muted: '#B8B4DA', lavender: '#C7B8FF',
  sky: '#6EC6F0', violet: '#966CE6', cream: '#FFF0D4', blush: '#FF8FA3', outline: '#4A1F1E',
  onSky: '#0B1638', warning: '#FFE19C',
} as const;
export const font = {family: undefined as string | undefined, title: 28, h2: 20, body: 16, small: 13} as const;
/** Minimum touch target (WCAG 2.5.5 AAA is 44 CSS px; Apple HIG 44 pt). */
export const TOUCH = 48;

type Variant = 'primary' | 'secondary' | 'quiet' | 'stop';
export function Btn({label, onPress, variant = 'secondary', disabled = false, a11yHint, style, big = false}:
  {label: string; onPress: () => void; variant?: Variant; disabled?: boolean; a11yHint?: string; style?: StyleProp<ViewStyle>; big?: boolean}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{disabled}} accessibilityHint={a11yHint} disabled={disabled} onPress={onPress}
      style={({pressed}) => [s.btn, s[variant], big && s.big, disabled && s.disabled, pressed && !disabled && s.pressed, style]}>
      <Text style={[s.btnText, variant === 'primary' && s.primaryText, variant === 'quiet' && s.quietText, variant === 'stop' && s.stopText, big && s.bigText]}>{label}</Text>
    </Pressable>
  );
}
export function Chip({label, active, onPress, disabled = false}: {label: string; active: boolean; onPress: () => void; disabled?: boolean}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{selected: active, disabled}} disabled={disabled} onPress={onPress}
      style={[s.chip, active && s.chipActive, disabled && s.disabled]}>
      <Text style={[s.chipText, active && s.chipActiveText]}>{label}</Text>
    </Pressable>
  );
}
export function Card({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function H1({children}: {children: React.ReactNode}) {
  return <Text accessibilityRole="header" style={s.h1}>{children}</Text>;
}
export function H2({children}: {children: React.ReactNode}) {
  return <Text accessibilityRole="header" style={s.h2}>{children}</Text>;
}
export function Body({children, muted = false}: {children: React.ReactNode; muted?: boolean}) {
  return <Text style={[s.body, muted && s.muted]}>{children}</Text>;
}
export function Small({children}: {children: React.ReactNode}) {
  return <Text style={s.small}>{children}</Text>;
}
/** Always-visible stop control: halts MUMU's voice and the microphone. */
export function StopBar({label, hint, onPress, style}: {label: string; hint: string; onPress: () => void; style?: StyleProp<ViewStyle>}) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint={hint} onPress={onPress} style={({pressed}) => [s.stopBar, style, pressed && s.pressed]}>
      <View style={s.stopIcon} />
      <Text style={s.stopBarText}>{label}</Text>
    </Pressable>
  );
}
export const fill = (template: string, values: Readonly<Record<string, string | number>>) =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));

const s = StyleSheet.create({
  btn: {minHeight: TOUCH, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1},
  primary: {backgroundColor: color.sky, borderColor: color.sky},
  secondary: {backgroundColor: color.surface2, borderColor: color.border},
  quiet: {backgroundColor: 'transparent', borderColor: color.border},
  stop: {backgroundColor: 'transparent', borderColor: color.blush},
  big: {minHeight: 60, borderRadius: 20},
  disabled: {opacity: 0.45},
  pressed: {opacity: 0.8},
  btnText: {color: color.text, fontSize: font.body, fontWeight: '700', textAlign: 'center', fontFamily: font.family},
  primaryText: {color: color.onSky, fontWeight: '800'},
  quietText: {color: color.muted, fontWeight: '600'},
  stopText: {color: color.blush},
  bigText: {fontSize: 18},
  chip: {minHeight: TOUCH, borderRadius: 24, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, borderColor: color.border, backgroundColor: color.surface},
  chipActive: {borderColor: color.lavender, backgroundColor: '#2C2A66'},
  chipText: {color: color.muted, fontSize: 14, fontFamily: font.family},
  chipActiveText: {color: color.text, fontWeight: '700'},
  card: {backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: 24, padding: 18, gap: 12},
  h1: {color: color.text, fontSize: font.title, fontWeight: '800', fontFamily: font.family},
  h2: {color: color.lavender, fontSize: font.h2, fontWeight: '700', fontFamily: font.family},
  body: {color: color.text, fontSize: font.body, lineHeight: 23, fontFamily: font.family},
  muted: {color: color.muted},
  small: {color: color.muted, fontSize: font.small, lineHeight: 19, fontFamily: font.family},
  stopBar: {minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16,
    borderWidth: 1, borderColor: color.blush, backgroundColor: '#2A1630', paddingHorizontal: 16},
  stopIcon: {width: 14, height: 14, borderRadius: 3, backgroundColor: color.blush},
  stopBarText: {color: color.blush, fontSize: 15, fontWeight: '800', fontFamily: font.family, flexShrink: 1, textAlign: 'center'},
});
