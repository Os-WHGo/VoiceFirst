/** Link-only directory: third-party audio/video is NEVER bundled into VoiceFirst. */
import React,{useState} from 'react';
import{View,Text,TextInput,Pressable,StyleSheet,Linking}from 'react-native';
import{findFreeResources,type TargetLanguage,type UiText}from '@voicefirst/core';
export function FreeResources({target,ui}:{target:TargetLanguage;ui:UiText}){
  const [query,setQuery]=useState('');
  const results=findFreeResources(target,query);
  return <View style={s.wrap}>
    <Text style={s.title}>{ui.resTitle}</Text>
    <Text style={s.note}>{ui.resNote}</Text>
    <TextInput value={query} onChangeText={setQuery} style={s.input} placeholder={ui.resSearch} placeholderTextColor="#53657A"/>
    {results.map(r=><Pressable key={r.id} accessibilityRole="link" onPress={()=>void Linking.openURL(r.url)} style={s.item}>
      <Text style={s.link}>{r.title} ↗</Text><Text style={s.note}>{r.publisher}{r.access==='free-course-enrollment-varies'?' · '+ui.resEnrollment:''}</Text>
    </Pressable>)}
    {!results.length&&<Text style={s.note}>{ui.resEmpty}</Text>}
    <Text style={s.note}>{ui.resYoutube}</Text>
  </View>;
}
const s=StyleSheet.create({wrap:{backgroundColor:'#FFFFFF',borderColor:'#DCE6ED',borderWidth:1,borderRadius:13,padding:18,gap:10,marginTop:12},title:{color:'#182941',fontSize:18,fontFamily:'Nunito-Bold'},note:{color:'#53657A',fontSize:12,lineHeight:18,fontFamily:'DMSans-Regular'},input:{borderRadius:11,borderColor:'#7A8CA0',borderWidth:1,padding:12,color:'#182941',minHeight:44,fontFamily:'DMSans-Regular'},item:{paddingVertical:10,borderBottomColor:'#DCE6ED',borderBottomWidth:1},link:{color:'#53657A',fontSize:14,fontFamily:'Nunito-Bold'}});
