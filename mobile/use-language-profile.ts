/** Persists the learner's native, target and interface languages as three separate fields.
 * Unreadable stored data is never overwritten until the learner changes a language.
 */
import {useEffect,useRef,useState} from 'react';
import Storage from 'expo-sqlite/kv-store';
import {defaultLanguageProfile,validateLanguageProfile,type LanguageProfile} from '@voicefirst/core';
export const LANGUAGE_PROFILE_KEY='voicefirst.language-profile.v1';
export function useLanguageProfile(){
 const [profile,setProfile]=useState<LanguageProfile>(defaultLanguageProfile);
 const [loaded,setLoaded]=useState(false);
 const writer=useRef(Promise.resolve());
 const touched=useRef(false);
 useEffect(()=>{
  let live=true;
  void Storage.getItem(LANGUAGE_PROFILE_KEY).then(raw=>{
   if(!live||touched.current)return;
   if(raw!==null){try{setProfile(validateLanguageProfile(JSON.parse(raw)));}catch{/* keep defaults; data stays untouched */}}
  }).catch(()=>undefined).finally(()=>{if(live)setLoaded(true);});
  return()=>{live=false;};
 },[]);
 const change=(next:LanguageProfile)=>{
  touched.current=true;
  const safe=validateLanguageProfile(next);
  setProfile(safe);
  writer.current=writer.current.catch(()=>undefined).then(()=>Storage.setItem(LANGUAGE_PROFILE_KEY,JSON.stringify(safe)));
 };
 return {profile,loaded,change};
}
