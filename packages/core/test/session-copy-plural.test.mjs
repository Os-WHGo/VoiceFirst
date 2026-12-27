import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionCountText,sessionCopy} from '../dist/index.js';

const langs=['en-CA','fr-CA','es','pt-BR','de','it'];

test('count of 1 uses the singular variant in every known language',()=>{
 for(const k of langs){
  const one=sessionCountText('sumPracticed',k,1,{goals:'G'});
  assert.match(one,/\b1\b/);
  assert.doesNotMatch(one,/\b1 (activities|activités|actividades|atividades|Aufgaben)\b/,`${k}: ${one}`);
  assert.equal(sessionCountText('sumOnRequest',k,1),sessionCopy.sumOnRequestOne[k]);
  assert.doesNotMatch(sessionCountText('goal',k,1,{goals:'G',total:1}),/\{/);
 }
 assert.equal(sessionCountText('sumPracticed','es',1,{goals:'saludar'}),'Practicaste 1 actividad sobre: saludar.');
});

test('other counts keep the plural wording and keys without a singular are unchanged',()=>{
 assert.equal(sessionCountText('sumPracticed','es',3,{goals:'saludar'}),'Practicaste 3 actividades sobre: saludar.');
 assert.equal(sessionCountText('sumPracticed','en-CA',0,{goals:'x'}),'You practised 0 activities on: x.');
 assert.equal(sessionCountText('sumNotCounted','es',1),'Sin contar (audio poco claro u omitido): 1.');
});

test('singular variants exist for the counted keys',()=>{
 for(const key of ['goal','sumPracticed','sumOnRequest'])assert.ok(key+'One' in sessionCopy,key);
});

test('every singular variant keeps the placeholders of its plural key except the count',()=>{
 for(const key of Object.keys(sessionCopy).filter(x=>x.endsWith('One')&&x.slice(0,-3) in sessionCopy)){
  const base=key.slice(0,-3);assert.ok(base in sessionCopy,key);
  for(const k of langs){
   const ph=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).filter(n=>n!=='count'&&n!=='total').sort().join();
   assert.equal(ph(sessionCopy[key][k]),ph(sessionCopy[base][k]),`${key} ${k}`);
  }
 }
});
