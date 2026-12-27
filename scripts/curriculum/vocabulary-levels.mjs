/** Lexical level check: flags words in a lesson whose graded CEFR level is well above the lesson's band.
 *
 * Data: data/lexicon/ (EFLLex, FLELex: CC BY-NC-SA 4.0; Kelly: CC BY-NC-SA 2.0; forms: ODbL), used under the
 * owner's decision that VoiceFirst is never commercial. A word's level is the lowest level any source gives it
 * (lenient). Unknown words (names, Canadian or regional words, numbers) are reported apart, never flagged.
 * A frequency list is not a pedagogical verdict: flags are candidates for human review.
 */
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(fileURLToPath(new URL('../..',import.meta.url)));
export const LEVELS=['A0','A1','A2','B1','B2','C1','C2'];
const dataLang={'en-CA':'en','fr-CA':'fr',it:'it'};
export const lexiconSources={
 en:['efllex-levels.tsv','kelly-levels.tsv'],fr:['flelex-levels.tsv'],it:['kelly-levels.tsv'],
};
export function hasLexicon(language){return !!dataLang[language];}
const cache=new Map();
export function loadLexicon(language){
 const lang=dataLang[language];if(!lang)return null;
 if(cache.has(lang))return cache.get(lang);
 const levels=new Map(),formsOf=new Map();
 for(const f of lexiconSources[lang])
  for(const l of readFileSync(join(root,'data/lexicon',lang,f),'utf8').split('\n')){
   const [w,lv]=l.split('\t');if(!w)continue;
   const i=LEVELS.indexOf(lv);if(!levels.has(w)||i<levels.get(w))levels.set(w,i);
  }
 const formsFile=join(root,'data/lexicon',lang,'forms.tsv');
 if(existsSync(formsFile))for(const l of readFileSync(formsFile,'utf8').split('\n')){
  const [form,lemma]=l.split('\t');if(!form)continue;
  (formsOf.get(form)??formsOf.set(form,[]).get(form)).push(lemma);
 }
 const lex={levelOf(word){
  const w=word.toLowerCase();
  const cands=[w,...(formsOf.get(w)??[])].map(x=>levels.get(x)).filter(x=>x!==undefined);
  return cands.length?Math.min(...cands):undefined;
 }};
 cache.set(lang,lex);return lex;
}
/** Words of a phrase; French and Italian elisions (l', j', dell') and English clitics ('s, n't) are dropped. */
export function words(text){
 return (text.normalize('NFC').match(/\p{L}+(?:[-]\p{L}+)*/gu)??[])
  .filter(w=>w.length>1||/^[aàyòeoéèi]$/iu.test(w))
  .filter(w=>!/^(?:s|t|ll|re|ve|d|m|qu|n|l|j|c|dell|nell|all|sull|dall)$/iu.test(w));
}
/** Phrases a learner hears or says in a lesson: model utterances and their presented alternatives. */
export function lessonPhrases(lesson){
 return [...new Set(lesson.exercises.flatMap(e=>[e.utterance,...e.alternatives]))];
}
/** Words at least `gap` levels above the lesson band. */
export function lessonVocabulary(lesson,gap=2){
 const lex=loadLexicon(lesson.language);if(!lex)return null;
 const band=LEVELS.indexOf(lesson.band);
 const flagged=new Map(),unknown=new Set();let known=0;
 for(const p of lessonPhrases(lesson))for(const w of words(p)){
  if(/^\p{Lu}/u.test(w)&&!p.startsWith(w))continue; // proper names inside a sentence
  const lv=lex.levelOf(w);
  if(lv===undefined){unknown.add(w.toLowerCase());continue;}
  known++;
  if(lv-Math.max(band,1)>=gap)flagged.set(w.toLowerCase(),LEVELS[lv]);
 }
 return {id:lesson.id,band:lesson.band,known,unknown:[...unknown],flagged:[...flagged].map(([word,level])=>({word,level}))};
}
