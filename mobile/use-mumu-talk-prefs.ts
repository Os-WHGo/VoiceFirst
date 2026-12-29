/** Local-only interface preferences of the Mumu Talk shell: whether the first-run welcome was completed and
 * whether the optional start animation plays. Stored on the device; unreadable data falls back to defaults.
 */
import {useEffect, useRef, useState} from 'react';
import Storage from 'expo-sqlite/kv-store';

export const MUMU_TALK_PREFS_KEY = 'mumutalk.ui-prefs.v1';
/** screenOff: explicit opt-in (default off) to keep a guided class running with the screen off on Android.
 * appearance: light, dark or the system scheme read at start-up (never switched automatically mid-use). */
export type AppearancePref = 'system' | 'light' | 'dark';
export interface MumuTalkPrefs {welcomeDone: boolean; intro: boolean; screenOff: boolean; appearance: AppearancePref}
const defaults: MumuTalkPrefs = {welcomeDone: false, intro: true, screenOff: false, appearance: 'system'};

export function parseMumuTalkPrefs(raw: string | null): MumuTalkPrefs {
  if (!raw) return defaults;
  try {
    const v = JSON.parse(raw) as Partial<MumuTalkPrefs>;
    return {welcomeDone: v.welcomeDone === true, intro: v.intro !== false, screenOff: v.screenOff === true,
      appearance: v.appearance === 'light' || v.appearance === 'dark' ? v.appearance : 'system'};
  } catch {
    return defaults;
  }
}

export function useMumuTalkPrefs() {
  const [prefs, setPrefs] = useState<MumuTalkPrefs>(defaults);
  const [loaded, setLoaded] = useState(false);
  const writer = useRef(Promise.resolve());
  useEffect(() => {
    let live = true;
    void Storage.getItem(MUMU_TALK_PREFS_KEY).then(raw => { if (live) setPrefs(parseMumuTalkPrefs(raw)); })
      .catch(() => undefined).finally(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, []);
  const change = (patch: Partial<MumuTalkPrefs>) => {
    setPrefs(prev => {
      const next = {...prev, ...patch};
      writer.current = writer.current.catch(() => undefined).then(() => Storage.setItem(MUMU_TALK_PREFS_KEY, JSON.stringify(next)));
      return next;
    });
  };
  return {prefs, loaded, change};
}
