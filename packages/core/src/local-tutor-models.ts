/** Catalog of the optional local tutor models («Pregúntale a MUMU»). Pure data + checks: nothing here
 * downloads, installs or runs a model. Each entry is pinned to an exact upstream commit and SHA-256
 * (Hugging Face LFS object id, re-hashed locally after download), checked on 2026-12-28. License: Apache-2.0.
 * NOT measured on physical devices yet: `deviceTested` stays false until someone records load time,
 * memory, speed and heat on real phones (docs/LOCAL_TUTOR_AI.md). */
import {targetLanguages} from './types.js';
import {validateLocalModelPackage,type LocalModelPackage} from './local-model-package.js';
import type {LocalTextCandidate} from './local-inference-selection.js';
export interface LocalTutorModel extends LocalModelPackage {
 /** Display name; not translated (product + size). */
 label:string;
 fileName:string;
 /** Rough RAM needed to load and run with the context below, in MB. */
 memoryMb:number;
 deviceTested:boolean;
 recommended:boolean;
}
const repo=(name:string,commit:string,file:string)=>`https://huggingface.co/Qwen/${name}/resolve/${commit}/${file}`;
export const localTutorModels:readonly LocalTutorModel[]=[
 // Recommended: in a desk test with the app's own prompts (docs/LOCAL_TUTOR_AI.md) it was the only one that
 // corrected correctly, explained in the learner's language and ignored an off-topic instruction.
 {id:'qwen3-4b-q4_k_m',label:'Qwen3 4B (Q4_K_M)',runtime:'llama.cpp',locales:targetLanguages,
  fileName:'Qwen3-4B-Q4_K_M.gguf',bytes:2497280256,
  sha256:'7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5',licenseId:'Apache-2.0',licenseReviewed:true,
  sourceUrl:repo('Qwen3-4B-GGUF','bc640142c66e1fdd12af0bd68f40445458f3869b','Qwen3-4B-Q4_K_M.gguf'),
  contextTokens:2048,memoryMb:3300,deviceTested:false,recommended:true},
 // Lighter option for phones with less memory: correct more often than not, but often answers in English.
 {id:'qwen2.5-1.5b-instruct-q4_k_m',label:'Qwen2.5 1.5B Instruct (Q4_K_M)',runtime:'llama.cpp',locales:targetLanguages,
  fileName:'qwen2.5-1.5b-instruct-q4_k_m.gguf',bytes:1117320736,
  sha256:'6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e',licenseId:'Apache-2.0',licenseReviewed:true,
  sourceUrl:repo('Qwen2.5-1.5B-Instruct-GGUF','91cad51170dc346986eccefdc2dd33a9da36ead9','qwen2.5-1.5b-instruct-q4_k_m.gguf'),
  contextTokens:2048,memoryMb:1600,deviceTested:false,recommended:false},
];
// Qwen2.5-0.5B-Instruct was evaluated and REJECTED on 2026-12-28: it invented wrong meanings
// (e.g. "Could you say that again?" explained as asking for a rejection) and looped in role-play.
/** Only pinned Hugging Face URLs of the official Qwen organisation at a 40-hex commit are accepted. */
export function isPinnedModelSource(url:string):boolean{
 return /^https:\/\/huggingface\.co\/Qwen\/[A-Za-z0-9._-]+\/resolve\/[0-9a-f]{40}\/[A-Za-z0-9._-]+\.gguf$/.test(url);
}
export function checkLocalTutorCatalog(models:readonly LocalTutorModel[]=localTutorModels):string[]{
 const problems:string[]=[];const ids=new Set<string>();
 for(const m of models){
  if(ids.has(m.id))problems.push(m.id+': duplicate id');ids.add(m.id);
  const v=validateLocalModelPackage(m);if(v.status!=='valid')problems.push(m.id+': '+v.reason);
  if(!isPinnedModelSource(m.sourceUrl)||!m.sourceUrl.endsWith('/'+m.fileName))problems.push(m.id+': source not pinned');
  if(m.licenseId!=='Apache-2.0')problems.push(m.id+': license not approved');
  if(!(m.memoryMb>0)||m.contextTokens>4096)problems.push(m.id+': memory or context out of range');
 }
 if(models.filter(m=>m.recommended).length!==1)problems.push('exactly one recommended model');
 return problems;
}
/** Selection candidate for a model whose file was verified on this device (size + SHA-256). */
export function localTutorCandidate(model:LocalTutorModel,installed:boolean):LocalTextCandidate{
 return {id:model.id,runtime:model.runtime,languages:model.locales,installed,licenseVerified:model.licenseReviewed,
  deviceTested:model.deviceTested,memoryMb:model.memoryMb,contextTokens:model.contextTokens};
}
