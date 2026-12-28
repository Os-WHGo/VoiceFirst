/** Strict validation for VoiceFirst locally installed narrated cue packs.
 * Authored content only. SHA-256 of the BYTES must be checked by the host before playback.
 * Metadata-only validation is never evidence that an audio file is actually present.
 */
import {authoredVoiceCues,cueFingerprint,voiceLocales,type VoiceAsset} from './voice-library.js';
import {targetLanguages,type TargetLanguage} from './types.js';
import {MUMU_VISEMES,type MumuMouthCue,type MumuViseme} from './mumu-face-controller.js';

/** How a clip was produced. Absent means a human recording (schema-1 packs predate this field). */
export type CueProduction='human-recording'|'synthetic-tts';
/** Mandatory provenance for machine-generated narration; it is never presented as a human voice. */
export interface SynthesisProvenance {
  engine:string;
  model:string;
  /** SPDX id or licence name of the voice weights, e.g. CC0-1.0. */
  modelLicense:string;
  /** Where the exact weights were obtained (URL or release id). */
  modelSource:string;
  /** Accent actually spoken by the voice, e.g. es-ES. Must equal the pack locale. */
  voiceLocale:string;
}
/**
 * Mouth shapes for one clip, computed at build time from the clip audio (Rhubarb Lip Sync).
 * Display only: it animates MUMU and is never used to judge the learner's pronunciation.
 */
export interface ClipLipSync {
  /** Tool and version that produced the cues, e.g. "rhubarb-lip-sync 1.14.0". */
  tool:string;
  /** Rhubarb recognizer: pocketSphinx (English only) or phonetic (language independent). */
  recognizer:'pocketSphinx'|'phonetic';
  /** [start in ms from the start of the WAV, viseme]; non-decreasing; each lasts until the next. */
  cues:readonly (readonly [number,MumuViseme])[];
}
export interface RecordedCue extends VoiceAsset {
  bytes:number;
  durationMs:number;
  rightsOwner:string;
  rightsReference:string;
  reviewer:string;
  production?:CueProduction;
  synthesis?:SynthesisProvenance;
  lipSync?:ClipLipSync;
}
/** Synthetic narration is accepted only from voices whose weights permit redistribution of output. */
export const permittedSyntheticVoiceLicenses:readonly string[]=['CC0-1.0','CC-BY-4.0','Apache-2.0','MIT','Public-Domain'];
/** No Canadian synthetic voice with a clear redistribution licence exists (2026-12-27). en-CA and fr-CA packs may use
 * a standard-accent voice instead; the course text itself keeps Canadian vocabulary and idioms. The app must say so. */
export const syntheticAccentFallbacks:Readonly<Partial<Record<TargetLanguage,readonly string[]>>>={'en-CA':['en-US'],'fr-CA':['fr-FR']};
export function isAccentFallback(language:TargetLanguage,voiceLocale:string):boolean{return syntheticAccentFallbacks[language]?.includes(voiceLocale)??false;}
export function cueProduction(cue:RecordedCue):CueProduction{return cue.production??'human-recording';}
export interface VoicePack {
  schema:1;
  id:string;
  language:TargetLanguage;
  locale:string;
  /** A pack can be partial; VoiceFirst uses system TTS for missing cues when permitted. */
  complete:boolean;
  recordings:readonly RecordedCue[];
}
export type PackInspection={valid:true;recordings:readonly RecordedCue[];missingCueIds:readonly string[]}
  |{valid:false;errors:readonly string[]};
const safePart=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const safePath=/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*\.(wav|m4a|mp3)$/;
const assetByCue=new Map(authoredVoiceCues.map(x=>[x.id,x]));
const MAX_BYTES=8*1024*1024;

export function inspectVoicePack(value:unknown):PackInspection {
  if(!value||typeof value!=='object'||Array.isArray(value))return{valid:false,errors:['Invalid pack document']};
  const p=value as Partial<VoicePack>;
  const errors:string[]=[];
  if(p.schema!==1)errors.push('Unsupported pack schema');
  if(typeof p.id!=='string'||!safePart.test(p.id))errors.push('Invalid pack id');
  if(!targetLanguages.includes(p.language as TargetLanguage)||p.locale!==voiceLocales[p.language as TargetLanguage])errors.push('Invalid language or locale');
  if(typeof p.complete!=='boolean')errors.push('Missing completeness declaration');
  if(!Array.isArray(p.recordings)||p.recordings.length===0||p.recordings.length>authoredVoiceCues.length){errors.push('Invalid recordings list');return{valid:false,errors};}
  const seenId=new Set<string>();const seenPath=new Set<string>();
  for(const [index,r] of p.recordings.entries()){
    if(!r||typeof r!=='object'){errors.push(`Recording ${index}: invalid object`);continue;}
    const row=r as RecordedCue;
    const c=assetByCue.get(row.cueId);
    if(!c||c.language!==p.language)errors.push(`Recording ${index}: unknown or foreign-language cue`);
    else if(row.fingerprint!==cueFingerprint(c.text)||row.language!==c.language||row.locale!==c.locale)
      errors.push(`Recording ${index}: authored content or locale has changed`);
    if(seenId.has(row.cueId))errors.push(`Recording ${index}: duplicate cue`);seenId.add(row.cueId);
    if(typeof row.path!=='string'||!safePath.test(row.path)||row.path.includes('..')||row.path.includes('//')||row.path.startsWith('/')||row.path.split('/').some(x=>x==='.'||x==='..'))
      errors.push(`Recording ${index}: unsafe path`);
    if(seenPath.has(row.path))errors.push(`Recording ${index}: duplicate audio file`);seenPath.add(row.path);
    if(!['wav','mp3','m4a'].includes(row.format)||typeof row.path!=='string'||!row.path.endsWith(`.${row.format}`))errors.push(`Recording ${index}: format mismatch`);
    if(typeof row.sha256!=='string'||!/^[a-f0-9]{64}$/i.test(row.sha256))errors.push(`Recording ${index}: invalid hash`);
    if(!Number.isSafeInteger(row.bytes)||row.bytes<44||row.bytes>MAX_BYTES)errors.push(`Recording ${index}: invalid size`);
    if(!Number.isFinite(row.durationMs)||row.durationMs<150||row.durationMs>60_000)errors.push(`Recording ${index}: invalid duration`);
    if(row.license!=='voicefirst-original'&&row.license!=='licensed-third-party')errors.push(`Recording ${index}: license missing`);
    for(const key of ['rightsOwner','rightsReference','reviewer'] as const){
      if(typeof row[key]!=='string'||row[key].trim().length<3||row[key].length>200)errors.push(`Recording ${index}: missing ${key}`);
    }
    if(row.license==='licensed-third-party' && (!row.permissionReference?.trim() || row.permissionReference.length>200))
      errors.push(`Recording ${index}: third-party permission missing`);
    if(row.production!==undefined&&row.production!=='human-recording'&&row.production!=='synthetic-tts')
      errors.push(`Recording ${index}: unknown production kind`);
    if(row.production==='synthetic-tts'){
      const s=row.synthesis as Partial<SynthesisProvenance>|undefined;
      if(!s||typeof s!=='object')errors.push(`Recording ${index}: synthetic clip without provenance`);
      else{
        for(const key of ['engine','model','modelLicense','modelSource','voiceLocale'] as const)
          if(typeof s[key]!=='string'||!s[key]!.trim()||s[key]!.length>200)errors.push(`Recording ${index}: missing synthesis ${key}`);
        if(typeof s.modelLicense==='string'&&!permittedSyntheticVoiceLicenses.includes(s.modelLicense))
          errors.push(`Recording ${index}: voice licence not permitted for redistribution`);
        if(typeof s.voiceLocale==='string'&&s.voiceLocale!==p.locale&&!isAccentFallback(p.language as TargetLanguage,s.voiceLocale))
          errors.push(`Recording ${index}: synthetic voice accent differs from pack locale`);
      }
    }else if(row.synthesis!==undefined)errors.push(`Recording ${index}: synthesis provenance on a non-synthetic clip`);
    if(row.lipSync!==undefined){const e=lipSyncError(row.lipSync,row.durationMs);if(e)errors.push(`Recording ${index}: ${e}`);}
  }
  if(errors.length)return{valid:false,errors};
  const missing=authoredVoiceCues.filter(c=>c.language===p.language&&!seenId.has(c.id)).map(c=>c.id);
  if(p.complete&&missing.length)return{valid:false,errors:['Pack marked complete but cues are missing']};
  return{valid:true,recordings:p.recordings as readonly RecordedCue[],missingCueIds:missing};
}
const MAX_LIP_CUES=2000;
function lipSyncError(value:unknown,durationMs:number):string|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return 'invalid lip-sync block';
  const l=value as Partial<ClipLipSync>;
  if(typeof l.tool!=='string'||!l.tool.trim()||l.tool.length>80)return 'lip-sync tool missing';
  if(l.recognizer!=='pocketSphinx'&&l.recognizer!=='phonetic')return 'unknown lip-sync recognizer';
  if(!Array.isArray(l.cues)||l.cues.length===0||l.cues.length>MAX_LIP_CUES)return 'invalid lip-sync cue list';
  let last=-1;
  for(const c of l.cues){
    if(!Array.isArray(c)||c.length!==2)return 'invalid lip-sync cue';
    const [t,v]=c as [unknown,unknown];
    if(!Number.isSafeInteger(t)||(t as number)<last||(t as number)<0||(t as number)>durationMs+50)return 'lip-sync cue out of order or range';
    if(!MUMU_VISEMES.includes(v as MumuViseme))return 'unknown viseme';
    last=t as number;
  }
  return null;
}
/** Clip cues as controller cues (seconds). The last cue runs to the end of the clip. */
export function clipMouthCues(lipSync:ClipLipSync,durationMs:number):MumuMouthCue[]{
  return lipSync.cues.map(([t,v],i)=>({start:t/1000,end:(lipSync.cues[i+1]?.[0]??Math.max(t,durationMs))/1000,value:v}));
}
export function voicePackInventory(pack:VoicePack){
  const result=inspectVoicePack(pack);
  if(!result.valid)return {valid:false,errors:result.errors};
  return {valid:true,language:pack.language,recorded:result.recordings.length,missing:result.missingCueIds.length};
}
/** One clip serves every authored cue with the same text (a lesson repeats its phrase in listen, repeat, recall
 * and checkpoint). Exact cue id first; otherwise a validated recording of another authored cue with identical text. */
export function recordingForCue(recordings:readonly RecordedCue[],cue:{id:string;language:TargetLanguage;text:string}):RecordedCue|undefined{
  const exact=recordings.find(r=>r.cueId===cue.id);
  if(exact)return exact;
  const fingerprint=cueFingerprint(cue.text);
  return recordings.find(r=>r.language===cue.language&&r.fingerprint===fingerprint&&
    authoredVoiceCues.some(a=>a.id===r.cueId&&a.text===cue.text));
}
/** Coverage by distinct authored texts, which is what a learner hears. */
export function voicePackTextCoverage(language:TargetLanguage,recordings:readonly RecordedCue[]):{texts:number;covered:number;missing:number}{
  const texts=new Set(authoredVoiceCues.filter(c=>c.language===language).map(c=>c.text));
  const byId=new Map(authoredVoiceCues.map(c=>[c.id,c.text]));
  const covered=new Set(recordings.filter(r=>r.language===language).map(r=>byId.get(r.cueId)).filter((x):x is string=>!!x&&texts.has(x)));
  return {texts:texts.size,covered:covered.size,missing:texts.size-covered.size};
}
