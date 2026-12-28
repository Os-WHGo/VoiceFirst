/** Offline pragmatic-language practice. No diagnosis, microphone or network. */
import React,{useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {explainPragmatics,pragmaticsScenarios,practiceUi,pragmaticsHelpIn,type PragmaticsDetail,type TargetLanguage} from '@voicefirst/core';
const s=StyleSheet.create({primary:{backgroundColor:'#C84436',borderRadius:14,minHeight:52,paddingHorizontal:16,alignItems:'center',justifyContent:'center'},primaryText:{color:'#FFFFFF',fontFamily:'Nunito-Bold',fontSize:15,textAlign:'center'},wrap:{backgroundColor:'#FFFFFF',borderColor:'#DCE6ED',borderWidth:1,borderRadius:13,padding:17,gap:10,marginTop:12},title:{fontSize:18,color:'#182941',fontFamily:'Nunito-Bold'},text:{fontSize:13,color:'#53657A',lineHeight:20,fontFamily:'DMSans-Regular'},phrase:{fontSize:17,color:'#182941',fontFamily:'Nunito-Bold'},heading:{color:'#53657A',fontFamily:'Nunito-Bold',textTransform:'uppercase',letterSpacing:0.6,fontSize:12},row:{flexDirection:'row',flexWrap:'wrap',gap:8},button:{borderWidth:1,borderColor:'#DCE6ED',borderRadius:12,padding:11,minHeight:44,justifyContent:'center'},active:{backgroundColor:'#D8F0FA'},buttonText:{color:'#182941',fontFamily:'Nunito-Bold'},item:{borderTopWidth:1,borderTopColor:'#DCE6ED',paddingTop:9,gap:5}});
function Choice({label,active,onPress}:{label:string;active:boolean;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} style={[s.button,active&&s.active]} onPress={onPress}><Text style={s.buttonText}>{label}</Text></Pressable>}
export function PragmaticsPractice({interfaceLanguage='es',nativeLanguage=interfaceLanguage}:{interfaceLanguage?:TargetLanguage;nativeLanguage?:TargetLanguage}){
 const u=practiceUi(interfaceLanguage);
 const [detail,setDetail]=useState<PragmaticsDetail>('step-by-step');
 const [chosen,setChosen]=useState(pragmaticsScenarios[0]?.id??'');
 const [revealed,setRevealed]=useState(false);
 const raw=explainPragmatics(chosen,detail);
 const scenario=raw?{...raw,...pragmaticsHelpIn(raw,nativeLanguage)}:null;
 return <View style={s.wrap}>
  <Text style={s.title}>{u.prgTitle}</Text>
  <Text style={s.text}>{u.prgIntro}</Text>
  <Text style={s.heading}>{u.prgChoose}</Text>
  <View style={s.row}>{pragmaticsScenarios.map(x=><Choice key={x.id} label={x.locale==='es-CL'?u.prgLocaleEsCl:x.locale==='en-CA'?u.prgLocaleEnCa:u.prgLocaleEs} active={chosen===x.id} onPress={()=>{setChosen(x.id);setRevealed(false)}}/>)}</View>
  <Text style={s.phrase}>{scenario?.utterance}</Text>
  <View style={s.row}><Choice label={u.prgBrief} active={detail==='brief'} onPress={()=>setDetail('brief')}/><Choice label={u.prgSteps} active={detail==='step-by-step'} onPress={()=>setDetail('step-by-step')}/></View>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:revealed}} style={({pressed})=>[s.primary,pressed&&{opacity:0.8}]} onPress={()=>setRevealed(x=>!x)}><Text style={s.primaryText}>{revealed?u.prgHide:u.prgShow}</Text></Pressable>
  {revealed&&scenario&&<View style={s.item}>
   {'literal' in scenario&&<><Text style={s.heading}>{u.prgLiteral}</Text><Text style={s.text}>{scenario.literal}</Text></>}
   <Text style={s.heading}>{u.prgMeaning}</Text><Text style={s.text}>{scenario.possibleMeaning}</Text>
   {'observableCue' in scenario&&<><Text style={s.heading}>{u.prgCue}</Text><Text style={s.text}>{scenario.observableCue}</Text></>}
   <Text style={s.heading}>{u.prgUnknown}</Text><Text style={s.text}>{scenario.uncertainty}</Text>
   <Text style={s.heading}>{u.prgClarify}</Text><Text style={s.text}>{scenario.clarification}</Text>
  </View>}
 </View>;
}
