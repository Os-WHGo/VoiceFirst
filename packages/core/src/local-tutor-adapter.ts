/** Pure bridge between verified local-model metadata and a native inference runtime.
 * The caller supplies a native adapter. This module never contacts a server. */
import type {TargetLanguage} from './types.js';
import type {AgeStage} from './learning-paths.js';
import type {TutorRequest,TutorLanguageFrame} from './local-tutor-scope.js';
import {authorizeTutorInference} from './tutor-inference-gate.js';
import {looksLikeCodeOutput} from './local-tutor-scope.js';
import {selectLocalTextModel,type LocalTextCandidate} from './local-inference-selection.js';
export interface NativeLocalTutor {modelId:string;infer(prompt:string,input:string,limitTokens:number):Promise<string>}
export type LocalTutorResult={status:'blocked';reason:string}|{status:'answered';text:string;modelId:string};
export async function runLocalTutor(args:{target:TargetLanguage;stage:AgeStage;request:TutorRequest;candidates:readonly LocalTextCandidate[];availableMemoryMb:number;adapter:NativeLocalTutor|null;maxOutputTokens?:number;frame?:TutorLanguageFrame;allowUntested?:boolean}):Promise<LocalTutorResult>{
 const selection=selectLocalTextModel(args.target,args.candidates,args.availableMemoryMb,{allowUntested:args.allowUntested===true});
 if(selection.status!=='ready')return {status:'blocked',reason:selection.status};
 if(!args.adapter||args.adapter.modelId!==selection.candidate.id)return {status:'blocked',reason:'native-adapter-unavailable'};
 const scope=authorizeTutorInference({target:args.target,stage:args.stage,request:args.request,modelReady:true,guardianApproved:false,networkConsent:false,execution:'local',frame:args.frame});
 if(scope.status!=='ready')return {status:'blocked',reason:scope.reason};
 const requested=args.maxOutputTokens??128;
 if(!Number.isInteger(requested)||requested<1)return {status:'blocked',reason:'invalid-token-limit'};
 const maxTokens=Math.min(requested,Math.min(256,selection.candidate.contextTokens));
 try{
  const response=await args.adapter.infer(scope.instruction,scope.learnerText,maxTokens);
  if(typeof response!=='string'||!response.trim()||response.length>4000)return {status:'blocked',reason:'invalid-model-response'};
  const text=cleanModelText(response);
  if(!text)return {status:'blocked',reason:'invalid-model-response'};
  if(looksLikeCodeOutput(text))return {status:'blocked',reason:'off-topic-output'};
  return {status:'answered',text,modelId:selection.candidate.id};
 }catch{return {status:'blocked',reason:'native-inference-failed'};}
}
/** Remove chat-template tokens a small model may echo and cap the length shown to the learner. */
export function cleanModelText(raw:string):string{
 const text=raw.replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').replace(/<\|[a-z_]{2,20}\|>|<\/?s>/gi,'').replace(/\n{3,}/g,'\n\n').trim();
 if(text.length<=1200)return text;
 const cut=text.slice(0,1200);const end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('\n'));
 return (end>400?cut.slice(0,end+1):cut).trim()+' …';
}
