import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {uiTexts,uiText,interfaceLanguageNames,targetLanguages,defaultLanguageProfile,validateLanguageProfile,withNativeLanguage,withTarget,withInterfaceLanguage} from '../dist/index.js';

test('interface copy exists in all six languages with the same keys',()=>{
 const keys=Object.keys(uiTexts.es).sort();
 for(const lang of targetLanguages){
  assert.deepEqual(Object.keys(uiTexts[lang]).sort(),keys,lang);
  for(const k of keys){
   const v=uiTexts[lang][k];
   const out=typeof v==='function'?v(3,'en-CA',2,1):v;
   assert.equal(typeof out,'string',`${lang}.${k}`);assert.ok(out.trim().length>0,`${lang}.${k}`);
  }
  assert.ok(interfaceLanguageNames[lang]);
 }
 for(const lang of targetLanguages.filter(l=>l!=='es'))assert.notEqual(uiTexts[lang].title,uiTexts.es.title,lang);
});

test('interface copy discloses synthetic voices, the beta and no certification in every language',()=>{
 for(const lang of targetLanguages){
  const t=uiText(lang);
  assert.match(t.packVerified(5,lang,5,0),/\(5 /,lang);
  assert.ok(t.packAccent('en-US').includes('en-US'),lang);
  assert.ok(/C2/.test(t.betaLong)&&/C2/.test(t.footer),lang);
 }
});

test('native, target and interface languages stay separate fields',()=>{
 let p=defaultLanguageProfile;
 assert.deepEqual([p.nativeLanguage,p.target,p.interfaceLanguage],['es','en-CA','es']);
 p=withNativeLanguage(p,'de');
 assert.equal(p.interfaceLanguage,'de','interface follows the native language until chosen');
 p=withInterfaceLanguage(p,'it');
 p=withNativeLanguage(p,'pt-BR');
 assert.deepEqual([p.nativeLanguage,p.target,p.interfaceLanguage],['pt-BR','en-CA','it'],'a chosen interface language is kept');
 p=withTarget(p,'fr-CA');assert.equal(p.target,'fr-CA');
 p=withNativeLanguage(p,'fr-CA');
 assert.notEqual(p.target,'fr-CA','native and target never coincide');
});

test('all 30 pairs can be stored and stored data is untrusted',()=>{
 let pairs=0;
 for(const nativeLanguage of targetLanguages)for(const target of targetLanguages)if(nativeLanguage!==target){
  const p=validateLanguageProfile({nativeLanguage,target});assert.equal(p.target,target);pairs++;
 }
 assert.equal(pairs,30);
 for(const bad of [null,'x',[],{nativeLanguage:'xx',target:'yy',interfaceLanguage:'zz',interfaceChosen:true},{nativeLanguage:'it',target:'it'}]){
  const p=validateLanguageProfile(bad);
  assert.ok(targetLanguages.includes(p.nativeLanguage)&&targetLanguages.includes(p.target)&&targetLanguages.includes(p.interfaceLanguage));
  assert.notEqual(p.nativeLanguage,p.target);
 }
});

test('mobile home screen reads its copy from the interface language and persists the profile',()=>{
 const app=readFileSync(new URL('../../../mobile/App.tsx',import.meta.url),'utf8');
 assert.match(app,/uiText\(interfaceLanguage\)/);
 assert.match(app,/useLanguageProfile\(\)/);
 assert.match(readFileSync(new URL('../../../mobile/WelcomeFlow.tsx',import.meta.url),'utf8'),/withInterfaceLanguage/,'interface-language picker (welcome and Settings)');
 assert.doesNotMatch(app,/Aprende con tu voz/,'no hard-coded Spanish title');
});
