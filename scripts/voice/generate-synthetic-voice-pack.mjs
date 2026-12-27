#!/usr/bin/env node
/** Build-time synthetic narration for VoiceFirst's authored cues.
 *
 * Runs on a developer machine or CI runner, never inside the app. espeak-ng data
 * (GPL-3.0) is only used here to phonemize; the app ships the resulting WAV clips,
 * not espeak-ng or the TTS model. Every clip is declared `synthetic-tts` with its
 * voice, licence and source, so it can never be presented as a human recording.
 *
 * Usage:
 *   SHERPA_ONNX_NODE=/path/to/node_modules/sherpa-onnx-node \
 *   node scripts/voice/generate-synthetic-voice-pack.mjs <lang> <models-dir> <output-pack-dir>
 *
 * <models-dir> holds the extracted sherpa-onnx `vits-piper-*` folders listed below,
 * from https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models.
 * Optional intelligibility gate (recommended): set VOICEFIRST_ASR_PARAKEET (and
 * VOICEFIRST_ASR_WHISPER) to sherpa-onnx ASR model folders. Each clip is then
 * re-synthesised up to MAX_ATTEMPTS times until an independent ASR transcribes it
 * with CER <= MAX_CER; cues that never pass are left out, so the app falls back to
 * system TTS for them. Passing the gate is not a pronunciation approval.
 * Voices match the app locale, except en-CA and fr-CA: no Canadian voice with a clear
 * redistribution licence exists, so they use a standard-accent voice (en-US, fr-FR) that the
 * core validator accepts only as a declared accent fallback (syntheticAccentFallbacks). The
 * course text itself keeps Canadian vocabulary and idioms; the app discloses the accent.
 */
import {createRequire} from 'node:module';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createAsrVerifier} from './check-synthetic-pack-asr.mjs';

const root=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const MAX_ATTEMPTS=6,MAX_CER=0.15;
const release='https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/';
/** Licence is the most restrictive of dataset and base model (see docs). */
export const syntheticVoices=Object.freeze({
 es:{folder:'vits-piper-es_ES-davefx-medium',voiceLocale:'es-ES',modelLicense:'CC0-1.0',
  attribution:'Piper voice es_ES-davefx (dataset CC0; base model rdh CC0).'},
 'pt-BR':{folder:'vits-piper-pt_BR-faber-medium',voiceLocale:'pt-BR',modelLicense:'CC-BY-4.0',
  attribution:'Piper voice pt_BR-faber (dataset CC0); base model trained on Hi-Fi TTS reader 92 (CC BY 4.0).'},
 de:{folder:'vits-piper-de_DE-thorsten-medium',voiceLocale:'de-DE',modelLicense:'CC0-1.0',
  attribution:'Piper voice de_DE-thorsten, Thorsten-Voice dataset (CC0); base model rdh CC0.'},
 it:{folder:'vits-piper-it_IT-paola-medium',voiceLocale:'it-IT',modelLicense:'CC-BY-4.0',
  attribution:'Piper voice it_IT-paola (dataset CC0); base model trained on Hi-Fi TTS reader 92 (CC BY 4.0).'},
 'en-CA':{folder:'vits-piper-en_US-ljspeech-medium',voiceLocale:'en-US',modelLicense:'Public-Domain',
  attribution:'Piper voice en_US-ljspeech (LJ Speech dataset, public domain; trained from scratch). US accent, Canadian course text.'},
 'fr-CA':{folder:'vits-piper-fr_FR-siwis-medium',voiceLocale:'fr-FR',modelLicense:'CC-BY-4.0',
  attribution:'Piper voice fr_FR-siwis (SIWIS dataset CC BY 4.0); base model Hi-Fi TTS reader 92 (CC BY 4.0). France accent, Quebec course text.'},
});
/** 16-bit mono PCM with short silences so players do not clip the first phoneme. */
export function pcmWav(samples,sampleRate,padMs=120){
 const pad=Math.round(sampleRate*padMs/1000),frames=samples.length+2*pad;
 const buffer=Buffer.alloc(44+frames*2);
 buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);
 buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);
 buffer.writeUInt32LE(sampleRate,24);buffer.writeUInt32LE(sampleRate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);
 buffer.write('data',36);buffer.writeUInt32LE(frames*2,40);
 for(let i=0;i<samples.length;i++){
  const v=Math.max(-1,Math.min(1,samples[i]));
  buffer.writeInt16LE(Math.round(v<0?v*32768:v*32767),44+2*(pad+i));
 }
 return buffer;
}
/** Float samples of a pcmWav() buffer, as a player (or the ASR check) will read them. */
export function wavSamples(wav){
 const out=new Float32Array((wav.length-44)/2);
 for(let i=0;i<out.length;i++)out[i]=wav.readInt16LE(44+2*i)/32768;
 return out;
}
async function main(){
 const [lang,modelsDir,out]=process.argv.slice(2);
 const voice=syntheticVoices[lang];
 if(!voice||!modelsDir||!out)throw Error('Usage: generate-synthetic-voice-pack.mjs <'+Object.keys(syntheticVoices).join('|')+'> <models-dir> <output-pack-dir>');
 const sherpaPath=process.env.SHERPA_ONNX_NODE;
 if(!sherpaPath)throw Error('Set SHERPA_ONNX_NODE to an installed sherpa-onnx-node 1.x package directory (2.x has no built-in phonemizer for these languages).');
 const sherpa=createRequire(import.meta.url)(resolve(sherpaPath));
 const dir=join(resolve(modelsDir),voice.folder),name=voice.folder.replace('vits-piper-','');
 const modelFile=join(dir,`${name}.onnx`);
 const modelSha=createHash('sha256').update(await readFile(modelFile)).digest('hex');
 const tts=new sherpa.OfflineTts({model:{vits:{model:modelFile,tokens:join(dir,'tokens.txt'),dataDir:join(dir,'espeak-ng-data')},
  numThreads:2,provider:'cpu',debug:false},maxNumSentences:1});
 const src=await mkdtemp(join(tmpdir(),`voicefirst-synth-${lang}-`));
 try{
  execFileSync(process.execPath,[join(root,'scripts/voice-pack.mjs'),'plan',lang,src],{stdio:'pipe'});
  const script=JSON.parse(await readFile(join(src,'script.json'),'utf8'));
  await mkdir(join(src,'clips'),{recursive:true});
  const synthesis={engine:`sherpa-onnx-node ${sherpa.version??createRequire(import.meta.url)(join(resolve(sherpaPath),'package.json')).version} (Piper VITS, espeak-ng phonemizer at build time)`,model:`${name} sha256:${modelSha}`,
   modelLicense:voice.modelLicense,modelSource:`${release}${voice.folder}.tar.bz2`,voiceLocale:voice.voiceLocale};
  const asr=process.env.VOICEFIRST_ASR_PARAKEET?createAsrVerifier(sherpa,{parakeetDir:process.env.VOICEFIRST_ASR_PARAKEET,
   whisperDir:process.env.VOICEFIRST_ASR_WHISPER,language:lang,maxCer:MAX_CER}):null;
  const recordings=[],excluded=[];
  const seenTexts=new Set();
  for(const cue of script.cues){
   // One clip per distinct text: the app reuses it for every cue with the same words (recordingForCue).
   if(seenTexts.has(cue.text))continue;
   seenTexts.add(cue.text);
   let best=null;
   for(let attempt=1;attempt<=(asr?MAX_ATTEMPTS:1);attempt++){
    const audio=tts.generate({text:cue.text,sid:0,speed:1.0});
    if(!audio?.samples?.length)throw Error(`No audio generated for ${cue.id}`);
    // Gate the exact bytes that will ship (padding + 16-bit quantisation), not the float output.
    const wav=pcmWav(audio.samples,audio.sampleRate);
    const check=asr?asr(cue.text,wavSamples(wav),audio.sampleRate):null;
    if(!best||check.cer<best.check.cer)best={wav,check,attempt};
    if(!asr||check.cer<=MAX_CER)break;
   }
   if(asr&&best.check.cer>MAX_CER){excluded.push({cueId:cue.id,text:cue.text,heard:best.check.heard,cer:+best.check.cer.toFixed(3)});continue;}
   await writeFile(join(src,cue.file),best.wav);
   recordings.push({cueId:cue.id,file:cue.file,license:'licensed-third-party',
    permissionReference:`${voice.modelLicense}: ${voice.attribution}`.slice(0,200),
    rightsOwner:'VoiceFirst (synthetic narration of original text)',
    rightsReference:`voice weights ${voice.modelLicense}; text voicefirst-original`,
    // No person has listened to these clips yet: say so instead of inventing a reviewer.
    reviewer:asr?`unreviewed-synthetic; automatic ASR check CER ${best.check.cer.toFixed(3)} (${best.check.engine})`
     :'unreviewed-synthetic (automatic checks only)',
    production:'synthetic-tts',synthesis});
  }
  await writeFile(join(src,'rights.json'),JSON.stringify({schema:1,language:lang,recordings},null,2)+'\n');
  execFileSync(process.execPath,[join(root,'scripts/voice-pack.mjs'),'build',lang,src,resolve(out)],{stdio:'inherit'});
  await writeFile(join(resolve(out),'ATTRIBUTION.txt'),[
   `VoiceFirst synthetic narration (${lang}). Machine-generated speech, not a human recording.`,
   `Voice: ${voice.attribution}`,`Licence of voice weights as applied here: ${voice.modelLicense}.`,
   `Source: ${synthesis.modelSource}`,`Model SHA-256: ${modelSha}`,
   'Generated with sherpa-onnx (Apache-2.0). Text: original VoiceFirst content.',''].join('\n'));
  if(asr)await writeFile(`${resolve(out)}.asr-report.json`,JSON.stringify({pack:`voicefirst-${lang}-v1`,
   gate:{maxCer:MAX_CER,maxAttempts:MAX_ATTEMPTS},included:recordings.length,excluded},null,1)+'\n');
  if(excluded.length)console.log(`Left out ${excluded.length} cue(s) that failed the ASR gate; the app uses system TTS for them:`,excluded.map(x=>x.text).join(' | '));
 }finally{await rm(src,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(e=>{console.error('SYNTHETIC PACK ERROR:',e.message);process.exitCode=1;});
