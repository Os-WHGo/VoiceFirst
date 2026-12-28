#!/usr/bin/env node
/** Build-time mouth cues for MUMU, written into an existing voice pack.
 *
 * Runs Rhubarb Lip Sync (MIT, https://github.com/DanielSWolf/rhubarb-lip-sync) on every clip of a
 * pack and stores the result as `lipSync` on each recording of pack.json. Rhubarb runs on the
 * developer machine or CI runner only; the app ships the cues, never Rhubarb. English clips use the
 * pocketSphinx recognizer with the authored text as a dialog hint; the other languages use the
 * language-independent phonetic recognizer. Cues animate MUMU only: they are never evidence about
 * the learner's pronunciation.
 *
 * Usage:
 *   RHUBARB=/path/to/rhubarb node scripts/voice/add-mouth-cues.mjs <pack-dir> [--jobs 4]
 */
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {inspectVoicePack,authoredVoiceCues} from '../../packages/core/dist/index.js';

const run=promisify(execFile);
const [packDir,...rest]=process.argv.slice(2);
const rhubarb=process.env.RHUBARB;
if(!packDir||!rhubarb){console.error('Usage: RHUBARB=/path/to/rhubarb node scripts/voice/add-mouth-cues.mjs <pack-dir> [--jobs N]');process.exit(2);}
const jobs=Math.max(1,Number(rest[rest.indexOf('--jobs')+1])||4);
const manifestPath=resolve(packDir,'pack.json');
const pack=JSON.parse(await readFile(manifestPath,'utf8'));
const check=inspectVoicePack(pack);
if(!check.valid){console.error('Invalid pack:',check.errors.slice(0,5));process.exit(1);}
const {stdout:version}=await run(rhubarb,['--version']);
const tool=`rhubarb-lip-sync ${(version.match(/\d+\.\d+\.\d+/)||['unknown'])[0]}`;
const recognizer=pack.language.startsWith('en')?'pocketSphinx':'phonetic';
const textById=new Map(authoredVoiceCues.map(c=>[c.id,c.text]));
const tmp=await mkdtemp(join(tmpdir(),'vf-lipsync-'));

/** Rhubarb JSON -> compact [ms, viseme] list, merging repeats. */
export function compactCues(mouthCues){
 const out=[];
 for(const c of mouthCues){const t=Math.round(c.start*1000);if(out.length&&out.at(-1)[1]===c.value)continue;out.push([t,c.value]);}
 return out;
}
let done=0,failed=0;
const queue=[...pack.recordings.keys()];
async function worker(){
 while(queue.length){
  const i=queue.shift(),r=pack.recordings[i];
  const args=['-f','json','--extendedShapes','GHX','-r',recognizer,'-q'];
  if(recognizer==='pocketSphinx'&&textById.has(r.cueId)){
   const dialog=join(tmp,`${i}.txt`);await writeFile(dialog,textById.get(r.cueId));args.push('-d',dialog);
  }
  try{
   const {stdout}=await run(rhubarb,[...args,resolve(packDir,r.path)],{maxBuffer:8*1024*1024});
   const cues=compactCues(JSON.parse(stdout).mouthCues).filter(([t])=>t<=r.durationMs+50);
   if(cues.length)r.lipSync={tool,recognizer,cues};else failed++;
  }catch{failed++;}
  if(++done%50===0)console.error(`${pack.language}: ${done}/${pack.recordings.length}`);
 }
}
await Promise.all(Array.from({length:jobs},worker));
await rm(tmp,{recursive:true,force:true});
const after=inspectVoicePack(pack);
if(!after.valid){console.error('Pack invalid after adding cues:',after.errors.slice(0,5));process.exit(1);}
// One [ms,"V"] pair per line keeps pack.json readable and well under the app's 1 MB manifest limit.
const text=JSON.stringify(pack,null,2).replace(/\[\s+(\d+),\s+"([A-HX])"\s+\]/g,'[$1,"$2"]');
if(Buffer.byteLength(text)>1024*1024){console.error('pack.json would exceed 1 MB');process.exit(1);}
await writeFile(manifestPath,text+'\n');
console.log(`${pack.language}: lip-sync for ${done-failed}/${pack.recordings.length} clips (${recognizer}, ${tool})`);
