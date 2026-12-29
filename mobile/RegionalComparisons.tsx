/** Original comparisons of written usage. The OS voice may not be regional or offline.
 * No child-facing product is enabled by this display and no external data is sent.
 */
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import * as Speech from 'expo-speech';
import Storage from 'expo-sqlite/kv-store';
import {defaultRegionalPreferences,regionalExamplesFor,validateRegionalPreferences,variantsFor,practiceUi,practiceText,regionalIntentIn,regionalUsageNoteIn,type PracticeUiText,
  type LanguageVariant,type RegionalPreferences,type TargetLanguage} from '@voicefirst/core';
import {themed, color} from './mumu-talk-ui';

const key=(target:TargetLanguage)=>`voicefirst.regional.settings.v1.${target}`;
const regionLabels=(u:PracticeUiText):Record<LanguageVariant,string>=>({
  'en-CA':'🇨🇦 '+u.regCanada,'en-US':'🇺🇸 '+u.regUS,'en-GB':'🇬🇧 '+u.regUK,
  'fr-CA':'🇨🇦 '+u.regQuebec,'fr-FR':'🇫🇷 '+u.regFrance,
});
const styles=themed(()=>StyleSheet.create({wrap:{backgroundColor:color.surface,borderRadius:13,borderColor:color.border,borderWidth:1,padding:17,gap:12,marginTop:12},
  title:{color:color.text,fontSize:16,fontFamily:'Nunito-Bold'},sub:{color:color.secondaryText,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},
  cue:{color:color.text,fontSize:16,lineHeight:24,fontFamily:'Nunito-Bold'},region:{color:color.secondaryText,fontSize:13,fontFamily:'Nunito-Bold'},row:{flexDirection:'row',flexWrap:'wrap',gap:8},
  item:{padding:12,borderWidth:1,borderColor:color.border,borderRadius:12,gap:4},button:{borderWidth:1,borderColor:color.border,borderRadius:12,padding:8,minHeight:44,justifyContent:'center'},buttonOn:{backgroundColor:color.primaryTint},primary:{backgroundColor:color.primary,borderRadius:14,minHeight:56,paddingHorizontal:16,alignItems:'center',justifyContent:'center'},primaryText:{color:color.onPrimary,fontFamily:'Nunito-Bold',fontSize:16,textAlign:'center'},btnText:{color:color.text,fontSize:13,fontFamily:'Nunito-Bold'},warn:{color:color.warning,fontSize:13,fontFamily:'DMSans-Regular'}}));
function Action({text,onPress,chosen=false}:{text:string;onPress:()=>void;chosen?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected:chosen}} onPress={onPress} style={[styles.button,chosen&&styles.buttonOn]}><Text style={styles.btnText}>{text}</Text></Pressable>;
}
export function RegionalComparisons({target,interfaceLanguage='es',nativeLanguage=interfaceLanguage,rate=0.88,onPrimaryChange}:{target:TargetLanguage;interfaceLanguage?:TargetLanguage;nativeLanguage?:TargetLanguage;rate?:number;onPrimaryChange?:(primary:LanguageVariant|null)=>void}){
  const u=practiceUi(interfaceLanguage);
  const label=regionLabels(u);
  const initial=useMemo(()=>defaultRegionalPreferences(target),[target]);
  const [pref,setPref]=useState<RegionalPreferences|null>(initial);
  const [compareNow,setCompareNow]=useState(false);
  const [error,setError]=useState('');
  const [pending,setPending]=useState(true);
  const pendingWrites=useRef(Promise.resolve());
  useEffect(()=>{
    let live=true;onPrimaryChange?.(null);setPref(initial);setCompareNow(false);setPending(true);setError('');void Speech.stop();
    if(!initial){setPending(false);return()=>{live=false;};}
    void Storage.getItem(key(target)).then(raw=>{
      if(!live)return;
      let resolved=initial;
      if(raw!==null){
        try{resolved=validateRegionalPreferences(target,JSON.parse(raw))??initial;}
        catch{setError(u.regInvalidSaved);}
      }
      setPref(resolved);
      onPrimaryChange?.(resolved.primary);
    }).catch(()=>{if(live)setError(u.regReadFailed);}).finally(()=>{if(live)setPending(false);});
    return()=>{live=false;void Speech.stop();};
  },[target,initial,onPrimaryChange]);
  const save=(next:RegionalPreferences)=>{
    setPref(next);onPrimaryChange?.(next.primary);setError('');
    pendingWrites.current=pendingWrites.current.catch(()=>undefined).then(()=>Storage.setItem(key(target),JSON.stringify(next)));
    void pendingWrites.current.catch(()=>setError(u.regSaveFailed));
  };
  if(!initial)return null;
  const selected=pref??initial;
  const examples=regionalExamplesFor(target,selected,compareNow);
  return <View style={styles.wrap}>
    <Text style={styles.title}>{u.regTitle}</Text>
    <Text style={styles.sub}>{u.regIntro}</Text>
    {pending?<Text style={styles.sub}>{u.regLoading}</Text>:<>
      <Text style={styles.region}>{u.regPrimary}</Text>
      <View style={styles.row}>{variantsFor(target).map(v=><Action key={v} text={label[v]} chosen={selected.primary===v} onPress={()=>save({...selected,primary:v,compare:variantsFor(target).filter(x=>x!==v)})}/>)}</View>
      <Text style={styles.region}>{u.regCompare}</Text>
      <View style={styles.row}>{variantsFor(target).filter(v=>v!==selected.primary).map(v=><Action key={v} text={label[v]} chosen={selected.compare.includes(v)} onPress={()=>save({...selected,compare:selected.compare.includes(v)?selected.compare.filter(x=>x!==v):[...selected.compare,v]})}/>)}</View>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityState={{expanded:compareNow}} onPress={()=>{void Speech.stop();setCompareNow(x=>!x);}} style={({pressed})=>[styles.primary,pressed&&{opacity:0.8}]}><Text style={styles.primaryText}>{compareNow?u.regHideComparisons:u.regShowComparisons}</Text></Pressable>
        <Action text={selected.display==='always'?u.regAutoOn:u.regAutoOff} onPress={()=>save({...selected,display:selected.display==='always'?'on-demand':'always'})} chosen={selected.display==='always'}/>
      </View>
      {examples.map(s=><View key={s.id} style={styles.item}>
        <Text style={styles.sub}>{s.cefr} · {regionalIntentIn(s.id,nativeLanguage)} · {s.topic==='work'?u.regTopicWork:u.regTopicEveryday}</Text>
        {s.examples.map(e=><View key={e.locale} style={{gap:4,marginTop:4}}>
          <Text style={styles.region}>{label[e.locale]} · {e.register==='polite'?u.regPolite:e.register==='informal'?u.regInformal:u.regNeutral}</Text>
          <Text selectable style={styles.cue}>{e.sentence}</Text>
          <Text style={styles.sub}>{regionalUsageNoteIn(s.id,e.locale,nativeLanguage)}</Text>
          <View style={styles.row}><Action text={practiceText(u.regListen,{region:label[e.locale]})} onPress={()=>{
            void Speech.stop();Speech.speak(e.sentence,{language:e.locale,rate,onError:()=>setError(u.regNoVoice)});
          }}/></View>
        </View>)}
      </View>)}
    </>}
    {!!error&&<Text style={styles.warn}>{error}</Text>}
    <Text style={styles.sub}>{u.regFooter}</Text>
  </View>;
}
