#!/usr/bin/env node
/** Builds data/lexicon/ from graded-vocabulary sources downloaded by hand (see data/lexicon/README.md).
 *
 * Usage: node scripts/curriculum/build-lexicon-data.mjs <raw-dir>
 * <raw-dir> holds: EFLLex.tsv, FLELex_TreeTagger.txt, en_m3.xls.tsv, it_m3.xls.tsv (Kelly sheets exported
 * as TSV) and lemmatization-<lang>.txt from michmech/lemmatization-lists.
 * Each source keeps its own output file and licence; sources are never merged into one distributed file.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const out=join(root,'data/lexicon');
const LEVELS=['A1','A2','B1','B2','C1','C2'];
const lines=t=>t.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
const sha=b=>createHash('sha256').update(b).digest('hex');
/** CEFRLex: the level of a lemma is the first level whose textbooks use it (frequency > 0). */
function cefrlexLevels(text,freqColumns){
 const [head,...rows]=lines(text).map(l=>l.split('\t'));
 const cols=freqColumns.map(c=>head.indexOf(c));
 if(cols.some(c=>c<0))throw Error('Unexpected CEFRLex header: '+head.slice(0,9).join(','));
 const best=new Map();
 for(const r of rows){
  const lemma=r[0].trim().toLowerCase(),i=cols.findIndex(c=>Number(r[c])>0);
  if(!lemma||i<0)continue;
  if(!best.has(lemma)||i<best.get(lemma))best.set(lemma,i);
 }
 return best;
}
function kellyLevels(text){
 const best=new Map();
 for(const r of lines(text).slice(1).map(l=>l.split('\t'))){
  const level=(r.find(c=>/^[“"]?[ABC][12][”"]?$/.test(c.trim()))??'').replace(/[“”"]/g,'').trim();
  const i=LEVELS.indexOf(level);if(i<0)continue;
  const word=r.find(c=>c.trim()&&!/^[\d.]+$/.test(c.trim()))??'';
  for(const w of word.split(/[,/]/).map(x=>x.trim().toLowerCase()).filter(x=>x&&!x.includes(' ')))
   if(!best.has(w)||i<best.get(w))best.set(w,i);
 }
 return best;
}
const tsv=m=>[...m].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([w,i])=>`${w}\t${LEVELS[i]}`).join('\n')+'\n';
/** Inflected forms of graded lemmas only (form\tlemma). */
function forms(text,lemmas){
 const rows=new Set();
 for(const l of lines(text)){
  const [lemma,form]=l.split('\t').map(x=>x?.trim().toLowerCase());
  if(lemma&&form&&lemma!==form&&lemmas.has(lemma)&&/^\p{L}[\p{L}'’-]*$/u.test(form))rows.add(`${form}\t${lemma}`);
 }
 return [...rows].sort().join('\n')+'\n';
}
const raw=process.argv[2];
if(!raw)throw Error('Usage: build-lexicon-data.mjs <raw-dir>');
const read=f=>readFile(join(raw,f));
const sources=[];
const files={
 'en/efllex-levels.tsv':async()=>{const b=await read('EFLLex.tsv');sources.push(['EFLLex.tsv',sha(b)]);
  return cefrlexLevels(b.toString('utf8'),['level_freq@a1','level_freq@a2','level_freq@b1','level_freq@b2','level_freq@c1']);},
 'en/kelly-levels.tsv':async()=>{const b=await read('en_m3.xls.tsv');sources.push(['en_m3.xls',null]);return kellyLevels(b.toString('utf8'));},
 'fr/flelex-levels.tsv':async()=>{const b=await read('FLELex_TreeTagger.txt');sources.push(['FLELex_TreeTagger.txt',sha(b)]);
  return cefrlexLevels(b.toString('utf8'),['freq_A1','freq_A2','freq_B1','freq_B2','freq_C1','freq_C2']);},
 'it/kelly-levels.tsv':async()=>{const b=await read('it_m3.xls.tsv');sources.push(['it_m3.xls',null]);return kellyLevels(b.toString('utf8'));},
};
const lemmasByLang=new Map();
for(const [path,build] of Object.entries(files)){
 const m=await build(),lang=path.split('/')[0];
 await mkdir(join(out,lang),{recursive:true});
 await writeFile(join(out,path),tsv(m));
 const set=lemmasByLang.get(lang)??new Set();for(const k of m.keys())set.add(k);lemmasByLang.set(lang,set);
 console.log(path,m.size);
}
for(const [lang,set] of lemmasByLang){
 const b=await read(`lemmatization-${lang}.txt`);sources.push([`lemmatization-${lang}.txt`,sha(b)]);
 const text=forms(b.toString('utf8'),set);
 await writeFile(join(out,lang,'forms.tsv'),text);
 console.log(`${lang}/forms.tsv`,text.split('\n').length-1);
}
console.log(JSON.stringify(sources));
