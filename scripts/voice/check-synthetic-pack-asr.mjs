#!/usr/bin/env node
/** Objective intelligibility check for a generated voice pack (build machine only).
 * Transcribes every clip with an independent offline ASR model and reports the
 * character error rate (CER) against the authored text. A high CER flags clips a
 * person must listen to; a low CER is NOT a pronunciation or naturalness approval.
 *
 *   SHERPA_ONNX_NODE=.../sherpa-onnx-node \
 *   node scripts/voice/check-synthetic-pack-asr.mjs <pack-dir> <parakeet-model-dir> [max-cer=0.15] [whisper-small-dir]
 *
 * Parakeet detects the language itself and often mistakes one-word greetings or
 * short questions for English. When a Whisper model is given, clips above the
 * threshold are re-checked with Whisper forced to the pack language; the lower
 * CER is kept and the second engine is recorded.
 */
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {authoredVoiceCues} from '../../packages/core/dist/index.js';

export function normalizeForCer(text){
 return text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export function characterErrorRate(reference,hypothesis){
 const a=[...normalizeForCer(reference)],b=[...normalizeForCer(hypothesis)];
 if(!a.length)return b.length?1:0;
 let prev=Array.from({length:b.length+1},(_,j)=>j);
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++)row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
  prev=row;
 }
 return prev[b.length]/a.length;
}
/** Parakeet first; clips above maxCer are re-checked with Whisper forced to the language. */
export function createAsrVerifier(sherpa,{parakeetDir,whisperDir,language,maxCer=0.15}){
 const m=resolve(parakeetDir);
 const recognizer=new sherpa.OfflineRecognizer({featConfig:{sampleRate:16000,featureDim:80},
  modelConfig:{transducer:{encoder:join(m,'encoder.int8.onnx'),decoder:join(m,'decoder.int8.onnx'),joiner:join(m,'joiner.int8.onnx')},
   tokens:join(m,'tokens.txt'),modelType:'nemo_transducer',numThreads:2,provider:'cpu',debug:false}});
 const w=whisperDir?resolve(whisperDir):null;
 const whisper=w?new sherpa.OfflineRecognizer({featConfig:{sampleRate:16000,featureDim:80},
  modelConfig:{whisper:{encoder:join(w,'small-encoder.int8.onnx'),decoder:join(w,'small-decoder.int8.onnx'),
   language:language.slice(0,2),task:'transcribe'},tokens:join(w,'small-tokens.txt'),numThreads:2,provider:'cpu',debug:false}}):null;
 const transcribe=(engine,samples,sampleRate)=>{const s=engine.createStream();s.acceptWaveform({sampleRate,samples});engine.decode(s);return engine.getResult(s).text.trim();};
 return (reference,samples,sampleRate)=>{
  let heard=transcribe(recognizer,samples,sampleRate),cer=characterErrorRate(reference,heard),engine='parakeet';
  if(whisper&&cer>maxCer){
   const second=transcribe(whisper,samples,sampleRate),secondCer=characterErrorRate(reference,second);
   if(secondCer<cer){heard=second;cer=secondCer;engine='whisper-forced-language';}
  }
  return {heard,cer,engine};
 };
}
async function main(){
 const [packDir,modelDir,maxArg,whisperDir]=process.argv.slice(2);
 if(!packDir||!modelDir||!process.env.SHERPA_ONNX_NODE)throw Error('Usage: SHERPA_ONNX_NODE=... check-synthetic-pack-asr.mjs <pack-dir> <parakeet-dir> [max-cer]');
 const maxCer=maxArg?Number(maxArg):0.15;
 const sherpa=createRequire(import.meta.url)(resolve(process.env.SHERPA_ONNX_NODE));
 const pack=JSON.parse(await readFile(join(resolve(packDir),'pack.json'),'utf8'));
 const verify=createAsrVerifier(sherpa,{parakeetDir:modelDir,whisperDir,language:pack.language,maxCer});
 const text=new Map(authoredVoiceCues.map(c=>[c.id,c.text]));
 const rows=[];
 for(const r of pack.recordings){
  const wave=sherpa.readWave(join(resolve(packDir),r.path));
  const reference=text.get(r.cueId);
  rows.push({cueId:r.cueId,text:reference,...verify(reference,wave.samples,wave.sampleRate)});
 }
 rows.sort((x,y)=>y.cer-x.cer);
 const flagged=rows.filter(x=>x.cer>maxCer);
 const mean=rows.reduce((s,x)=>s+x.cer,0)/rows.length;
 console.log(JSON.stringify({pack:pack.id,clips:rows.length,meanCer:+mean.toFixed(4),maxCer,flagged:flagged.length,
  worst:rows.slice(0,8).map(x=>({cer:+x.cer.toFixed(3),engine:x.engine,text:x.text,heard:x.heard}))},null,1));
 if(flagged.length)process.exitCode=2;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(e=>{console.error('ASR CHECK ERROR:',e.message);process.exitCode=1;});
