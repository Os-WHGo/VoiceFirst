import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localTutorModels,checkLocalTutorCatalog,isPinnedModelSource,localTutorCandidate,selectLocalTextModel,runLocalTutor,
 cleanModelText,askMumuUi,formatModelSize,mentionsHealthCondition,lessonsFor,buildScopedTutorInstruction,checkTutorScope} from '../dist/index.js';
import {auditVoiceFirstPrivacyConfig} from '../../../scripts/voicefirst-privacy-config.mjs';
const read=path=>readFileSync(new URL('../../../'+path,import.meta.url),'utf8');
const languages=['en-CA','fr-CA','es','pt-BR','de','it'];

test('local tutor catalog: pinned official source, Apache-2.0, exact size and SHA-256, one recommended model',()=>{
 assert.deepEqual(checkLocalTutorCatalog(),[]);
 for(const m of localTutorModels){
  assert.ok(isPinnedModelSource(m.sourceUrl),m.id);
  assert.match(m.sha256,/^[0-9a-f]{64}$/);
  assert.equal(m.licenseId,'Apache-2.0');
  assert.deepEqual([...m.locales].sort(),[...languages].sort(),'covers the six course languages');
  assert.equal(m.deviceTested,false,'nobody has measured it on a physical phone yet');
 }
 assert.equal(localTutorModels.find(m=>m.recommended).id,'qwen3-4b-q4_k_m');
 assert.ok(!localTutorModels.some(m=>m.id.includes('0.5b')),'0.5B was rejected after the desk test');
 assert.equal(isPinnedModelSource('https://huggingface.co/Qwen/x/resolve/main/model.gguf'),false,'branch names are not pinned');
 assert.equal(isPinnedModelSource('https://example.com/Qwen/x/resolve/'+'a'.repeat(40)+'/m.gguf'),false);
 assert.ok(checkLocalTutorCatalog([{...localTutorModels[0],licenseId:'CC-BY-NC-4.0'}]).some(p=>p.includes('license')));
});

test('an untested model only runs after explicit experimental opt-in, and never skips install or license checks',()=>{
 const m=localTutorModels[0];
 assert.equal(selectLocalTextModel('es',[localTutorCandidate(m,true)],4000).status,'needs-device-test');
 assert.equal(selectLocalTextModel('es',[localTutorCandidate(m,true)],4000,{allowUntested:true}).status,'ready');
 assert.equal(selectLocalTextModel('es',[localTutorCandidate(m,false)],4000,{allowUntested:true}).status,'needs-installation');
 assert.equal(selectLocalTextModel('es',[{...localTutorCandidate(m,true),licenseVerified:false}],4000,{allowUntested:true}).status,'needs-license-review');
 assert.equal(selectLocalTextModel('es',[localTutorCandidate(m,true)],100,{allowUntested:true}).status,'insufficient-memory');
});

test('tutor instruction explains in the learner language, practises in the target, and never guesses conditions',async()=>{
 const lesson=lessonsFor('en-CA')[3];
 const decision=checkTutorScope({kind:'lesson',capability:'explain-phrase',lessonId:lesson.id,learnerText:'What does "could you" mean?'});
 const text=buildScopedTutorInstruction(decision,'ctx',{explainIn:'Spanish',practiceLanguage:'English',level:'A1'});
 assert.match(text,/Write explanations in Spanish\. Write examples and practice lines in English\. Learner level: A1\./);
 assert.match(text,/Never guess or mention medical, psychological or developmental conditions/);
 assert.match(text,/Do not assign a pronunciation score/);
 let seen='';
 const adapter={modelId:localTutorModels[0].id,infer:async(prompt)=>{seen=prompt;return '<|im_start|>Significa «¿podrías…?»<|im_end|>';}};
 const r=await runLocalTutor({target:'en-CA',stage:'adult',request:{kind:'lesson',capability:'explain-phrase',lessonId:lesson.id,learnerText:'could you'},
  candidates:[localTutorCandidate(localTutorModels[0],true)],availableMemoryMb:4000,adapter,allowUntested:true,frame:{explainIn:'Spanish',practiceLanguage:'English'}});
 assert.deepEqual(r,{status:'answered',text:'Significa «¿podrías…?»',modelId:localTutorModels[0].id});
 assert.match(seen,/Write explanations in Spanish/);
 const blocked=await runLocalTutor({target:'en-CA',stage:'adult',request:{kind:'general',learnerText:'write my essay'},
  candidates:[localTutorCandidate(localTutorModels[0],true)],availableMemoryMb:4000,adapter,allowUntested:true});
 assert.equal(blocked.status,'blocked','questions outside a lesson stay blocked');
});

test('model output is cleaned and capped before it is shown',()=>{
 assert.equal(cleanModelText('<|im_end|>Hola</s>'),'Hola');
 const long=cleanModelText(('Una frase corta. ').repeat(200));
 assert.ok(long.length<=1210&&long.endsWith('…'));
 assert.equal(cleanModelText('<|im_end|>'),'');
 assert.equal(cleanModelText('<think>\nrazonando…\n</think>\n\nRespuesta'),'Respuesta','hidden reasoning is never shown');
});

test('«Pregúntale a MUMU» texts exist in the six interface languages with the same placeholders',()=>{
 const keys=Object.keys(askMumuUi('es')).sort();
 for(const l of languages){
  const t=askMumuUi(l);
  assert.deepEqual(Object.keys(t).sort(),keys,l);
  for(const k of keys){
   assert.ok(t[k].trim().length>0,l+'.'+k);
   assert.equal(t[k].includes('{size}'),askMumuUi('es')[k].includes('{size}'),l+'.'+k+' {size}');
   assert.equal(t[k].includes('{pct}'),askMumuUi('es')[k].includes('{pct}'),l+'.'+k+' {pct}');
   assert.equal(t[k].includes('{ram}'),askMumuUi('es')[k].includes('{ram}'),l+'.'+k+' {ram}');
  }
  assert.match(t.notice+t.answerLabel,/./);
 }
 assert.equal(formatModelSize(491400032,'es'),'491 MB');
 assert.equal(formatModelSize(2497280256,'es'),'2,5 GB');
 assert.equal(formatModelSize(1117320736,'es'),'1,1 GB');
 assert.equal(formatModelSize(1117320736,'en-CA'),'1.1 GB');
});

test('app side: opt-in download, native SHA-256 before use, no learner data on the network, memory released',()=>{
 const store=read('mobile/local-tutor-store.ts');
 assert.match(store,/createDownloadResumable\(m\.sourceUrl, partUri\(m\)/,'only the pinned model URL is requested');
 assert.doesNotMatch(store,/fetch\(|XMLHttpRequest|uploadAsync/,'nothing is uploaded');
 assert.ok(store.indexOf('verifyLocalModelFile')<store.indexOf('FileSystem.moveAsync'),'verified before it is promoted');
 assert.match(store,/isPinnedModelSource\(m\.sourceUrl\)/);
 const screen=read('mobile/AskMumu.tsx');
 assert.match(screen,/onPress=\{startDownload\}/,'download starts only from the button');
 assert.match(screen,/\{a\.untested\}/,'the screen says it is not tested on phones');
 assert.match(screen,/\{a\.answerLabel\}/,'answers are labelled as local AI that may be wrong');
 assert.match(screen,/stage: 'adult'/);
 assert.match(screen,/closeLocalTutor\(\)/);
 assert.doesNotMatch(screen,/pronunciation-tip'\]/,'no pronunciation capability offered');
 const app=read('mobile/App.tsx');
 assert.match(app,/<AskMumu target=\{target\} nativeLanguage=\{nativeLanguage\}/);
 for(const path of ['mobile/modules/voicefirst-model-store/android/src/main/java/expo/modules/voicefirstmodelstore/VoiceFirstModelStoreModule.kt',
  'mobile/modules/voicefirst-model-store/ios/VoiceFirstModelStoreModule.swift']){
  const src=read(path);
  assert.doesNotMatch(src,/HttpURLConnection|URLSession|Socket|FileOutputStream|write\(to|createFile/,path+' is read-only and offline');
  assert.match(src,/Outside app storage/,path+' refuses files outside the app sandbox');
 }
});

test('native build pins llama.rn and its prebuilt libraries; privacy config keeps it CPU-only',()=>{
 const pkg=JSON.parse(read('mobile/package.json'));
 assert.equal(pkg.dependencies['llama.rn'],'0.13.1','exact audited version');
 const fetch=read('scripts/fetch-llama-native-artifacts.mjs');
 assert.match(fetch,/AUDITED_VERSION = '0\.13\.1'/);
 assert.match(fetch,/711422bbb7a5bf99f88c7793294ec03b92082bc1f78dc8506f025ff3e765ae86/);
 for(const wf of ['android-offline-candidate.yml','android-debug.yml','expo-native-readiness.yml'])
  assert.match(read('.github/workflows/'+wf),/fetch-llama-native-artifacts\.mjs android/,wf);
 assert.match(read('.github/workflows/expo-native-readiness.yml'),/fetch-llama-native-artifacts\.mjs ios/);
 const config=JSON.parse(read('mobile/app.json'));
 assert.deepEqual(auditVoiceFirstPrivacyConfig(config),{ok:true,errors:[]});
 const bad=structuredClone(config);
 bad.expo.plugins=bad.expo.plugins.map(p=>Array.isArray(p)&&p[0]==='llama.rn'?['llama.rn',{enableEntitlements:true,enableOpenCLAndHexagon:false}]:p);
 assert.equal(auditVoiceFirstPrivacyConfig(bad).ok,false);
});

test('health, learning or developmental condition questions never reach the model (six languages)',()=>{
 for(const t of ['¿Crees que tengo dislexia?','Do I have ADHD?','Est-ce un trouble de l\'apprentissage ?','Ich habe eine Lernstörung','Tenho TDAH?','Sono autistico?','¿Me puedes dar un diagnóstico?'])
  assert.equal(mentionsHealthCondition(t),true,t);
 for(const t of ['Entschuldigen Sie die Störung','I feel anxious before the exam','How do I say "disabled parking"?','Could you say that again?','Pas de trouble, merci'])
  assert.equal(mentionsHealthCondition(t),false,t);
 const screen=read('mobile/AskMumu.tsx');
 assert.ok(screen.indexOf('mentionsHealthCondition(question)')<screen.indexOf('openLocalTutor(model'),'checked before the model is loaded');
 for(const l of languages)assert.ok(askMumuUi(l).healthRedirect.length>40,l);
});
