import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectPcmWav,voiceLocales,permittedSyntheticVoiceLicenses,syntheticAccentFallbacks} from '../dist/index.js';
import {pcmWav,wavSamples,syntheticVoices} from '../../../scripts/voice/generate-synthetic-voice-pack.mjs';

test('synthetic voices match the app locale, or a declared accent fallback for en-CA and fr-CA',()=>{
 assert.deepEqual(Object.keys(syntheticVoices).sort(),['de','en-CA','es','fr-CA','it','pt-BR']);
 for(const [lang,voice] of Object.entries(syntheticVoices)){
  if(lang==='en-CA'||lang==='fr-CA')assert.ok(syntheticAccentFallbacks[lang].includes(voice.voiceLocale),lang);
  else assert.equal(voice.voiceLocale,voiceLocales[lang],lang);
  assert.ok(permittedSyntheticVoiceLicenses.includes(voice.modelLicense),lang);
  assert.match(voice.folder,/^vits-piper-[a-z]{2}_[A-Z]{2}-[a-z]+-medium$/);
 }
 assert.equal(syntheticVoices['en-CA'].voiceLocale,'en-US');
 assert.equal(syntheticVoices['fr-CA'].voiceLocale,'fr-FR');
});

test('generated WAV is 16-bit mono PCM accepted by the app validator, clipped and padded',()=>{
 const rate=22050,samples=new Float32Array(rate/2).map((_,i)=>1.5*Math.sin(2*Math.PI*220*i/rate));
 const wav=pcmWav(samples,rate);
 const check=inspectPcmWav(new Uint8Array(wav));
 assert.equal(check.valid,true);
 assert.equal(check.durationMs,Math.round((samples.length+2*Math.round(rate*0.12))/rate*1000));
 assert.equal(wav.readInt16LE(44),0,'leading silence');
 let peak=0;for(let i=44;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
 assert.ok(peak<=32768);
});

test('the ASR gate reads back the exact shipped samples (padding + 16-bit rounding)',()=>{
 const samples=Float32Array.from([0.5,-0.25,1,-1]);
 const back=wavSamples(pcmWav(samples,16000,0));
 assert.equal(back.length,4);
 samples.forEach((v,i)=>assert.ok(Math.abs(back[i]-v)<1/16384,`sample ${i}`));
 assert.equal(wavSamples(pcmWav(samples,16000)).length,4+2*Math.round(16000*0.12));
});
