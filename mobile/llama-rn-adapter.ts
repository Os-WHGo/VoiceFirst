/** Bridge to llama.rn's documented initLlama/completion API.
 * The native package is NOT bundled yet: inject its actual initLlama export from a
 * separately validated development build. No network requests or model downloads. */
import type {NativeLocalTutor} from '@voicefirst/core';
type ChatMessage={role:'system'|'user';content:string};
type LlamaContext={completion(params:{messages:ChatMessage[];n_predict:number;temperature:number;stop:string[];jinja?:boolean;enable_thinking?:boolean;reasoning_format?:'none'|'auto'|'deepseek'}):Promise<{text:string;content?:string}>;release():Promise<void>};
export type LlamaInitializer=(params:{model:string;n_ctx:number;n_gpu_layers:number})=>Promise<LlamaContext>;
export interface LlamaSession {adapter:NativeLocalTutor;close():Promise<void>}
const STOP=['<|im_end|>','<|eot_id|>','</s>','<|endoftext|>'];
export async function openLlamaRnSession(args:{modelId:string;verifiedFileUri:string;initLlama:LlamaInitializer;contextTokens:number}):Promise<LlamaSession>{
 if(!/^[a-zA-Z0-9._-]{1,100}$/.test(args.modelId)||!args.verifiedFileUri.startsWith('file:///')||args.verifiedFileUri.includes('..')||args.verifiedFileUri.includes('%')||args.verifiedFileUri.includes('?')||args.verifiedFileUri.includes('#')||args.verifiedFileUri.includes('\\')||!Number.isInteger(args.contextTokens)||args.contextTokens<512||args.contextTokens>8192)throw Error('Invalid local model session');
 const context=await args.initLlama({model:args.verifiedFileUri,n_ctx:args.contextTokens,n_gpu_layers:0});
 if(!context||typeof context.completion!=='function'||typeof context.release!=='function'){
  if(context&&typeof context.release==='function'){
   try{await context.release();}catch{/* Keep the original invalid-context failure. */}
  }
  throw Error('Invalid native context');
 }
 let closed=false;let busy=false;let pending:Promise<unknown>|null=null;
 return {adapter:{modelId:args.modelId,async infer(prompt,input,limitTokens){
  if(closed||busy)throw Error('Session unavailable');
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>6000||typeof input!=='string'||!input.trim()||input.length>2000)throw Error('Invalid inference input');
  if(!Number.isInteger(limitTokens)||limitTokens<1||limitTokens>256)throw Error('Invalid token budget');
  busy=true;
  const run=context.completion({messages:[{role:'system',content:prompt},{role:'user',content:input}],n_predict:limitTokens,temperature:0.2,stop:STOP,
   // Use the model's own chat template; models with a thinking mode (Qwen3) answer directly.
   jinja:true,enable_thinking:false,reasoning_format:'auto'});
  pending=run;
  try{const result=await run;const text=typeof result?.content==='string'&&result.content.trim()?result.content:result?.text;if(typeof text!=='string'||!text.trim()||text.length>4000)throw Error('Invalid inference output');return text;}
  finally{busy=false;pending=null;}
 }},async close(){if(closed)return;closed=true;
  // A running answer finishes (or fails) first, so the native context is always released exactly once.
  if(pending){try{await pending;}catch{/* released below anyway */}}
  await context.release();}};
}
