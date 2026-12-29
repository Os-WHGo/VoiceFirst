/** Link-only directory: third-party audio/video is NEVER bundled into VoiceFirst. */
import React,{useState} from 'react';
import {themed, color} from './mumu-talk-ui';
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
const s=themed(()=>StyleSheet.create({wrap:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:13,padding:16,gap:8,marginTop:12},title:{color:color.text,fontSize:16,fontFamily:'Nunito-Bold'},note:{color:color.secondaryText,fontSize:13,lineHeight:20,fontFamily:'DMSans-Regular'},input:{borderRadius:11,borderColor:color.inputBorder,borderWidth:1,padding:12,color:color.text,minHeight:44,fontFamily:'DMSans-Regular'},item:{paddingVertical:8,borderBottomColor:color.border,borderBottomWidth:1},link:{color:color.secondaryText,fontSize:13,fontFamily:'Nunito-Bold'}}));
