/** What the tutor voice is playing right now, for MUMU's mouth. Display only; no audio control. */
import type {MumuMouthCue} from '@voicefirst/core';

export type MumuSpeech=
 /** A verified voice-pack clip. `cues` are in audio time (seconds); null when the pack has none. */
 |{kind:'clip';cues:readonly MumuMouthCue[]|null;rate:number;startedAtMs:number}
 /** System TTS: no timing data. */
 |{kind:'tts'}
 |null;

let current:MumuSpeech=null;
const listeners=new Set<(speech:MumuSpeech)=>void>();
export const mumuNow=()=>globalThis.performance?.now?.()??Date.now();
export function publishMumuSpeech(speech:MumuSpeech):void{current=speech;for(const l of listeners)l(speech);}
export function subscribeMumuSpeech(listener:(speech:MumuSpeech)=>void):()=>void{
 listeners.add(listener);listener(current);
 return()=>{listeners.delete(listener);};
}
/** Cue times in wall-clock seconds for a clip played at `rate` (0.88 plays slower, so cues stretch). */
export function cuesAtRate(cues:readonly MumuMouthCue[],rate:number):MumuMouthCue[]{
 const r=rate>0?rate:1;
 return cues.map(c=>({start:c.start/r,end:c.end/r,value:c.value}));
}
