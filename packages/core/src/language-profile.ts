/** The learner's three language choices, kept as separate fields (AGENTS.md):
 * the language they speak (explanations), the one they learn, and the app interface language.
 */
import {targetLanguages,type TargetLanguage} from './types.js';
import {canSelectCoursePair} from './course-languages.js';

export interface LanguageProfile {nativeLanguage:TargetLanguage;target:TargetLanguage;interfaceLanguage:TargetLanguage;
 /** False until the learner picks an interface language; until then it follows the native language. */
 interfaceChosen:boolean}
export const defaultLanguageProfile:LanguageProfile=Object.freeze({nativeLanguage:'es',target:'en-CA',interfaceLanguage:'es',interfaceChosen:false});
const isLanguage=(v:unknown):v is TargetLanguage=>typeof v==='string'&&(targetLanguages as readonly string[]).includes(v);
/** Stored data is untrusted: anything invalid falls back field by field, never to a same-language pair. */
export function validateLanguageProfile(raw:unknown):LanguageProfile{
 const r=(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}) as Record<string,unknown>;
 const nativeLanguage=isLanguage(r.nativeLanguage)?r.nativeLanguage:defaultLanguageProfile.nativeLanguage;
 let target=isLanguage(r.target)?r.target:defaultLanguageProfile.target;
 if(!canSelectCoursePair(nativeLanguage,target))target=targetLanguages.find(t=>canSelectCoursePair(nativeLanguage,t))!;
 const interfaceChosen=r.interfaceChosen===true&&isLanguage(r.interfaceLanguage);
 return {nativeLanguage,target,interfaceLanguage:interfaceChosen?r.interfaceLanguage as TargetLanguage:nativeLanguage,interfaceChosen};
}
/** Changing the native language keeps a chosen interface language, otherwise the interface follows it. */
export function withNativeLanguage(p:LanguageProfile,nativeLanguage:TargetLanguage):LanguageProfile{
 return validateLanguageProfile({...p,nativeLanguage,target:p.target===nativeLanguage?undefined:p.target});
}
export function withTarget(p:LanguageProfile,target:TargetLanguage):LanguageProfile{return validateLanguageProfile({...p,target});}
export function withInterfaceLanguage(p:LanguageProfile,interfaceLanguage:TargetLanguage):LanguageProfile{
 return validateLanguageProfile({...p,interfaceLanguage,interfaceChosen:true});
}
