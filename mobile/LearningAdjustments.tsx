/** Adult-friendly learning preferences, controlled from App's single persisted store. */
import React from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {type ExperiencePreferences,type CorrectionTiming,type InstructionFormat,type UiText} from '@voicefirst/core';
const s=StyleSheet.create({wrap:{backgroundColor:'#142339',borderWidth:1,borderColor:'#2B435A',borderRadius:18,padding:17,gap:12,marginTop:12},title:{color:'#F2F7FC',fontSize:18,fontWeight:'700'},text:{color:'#A6BBD0',fontSize:12,lineHeight:19},heading:{color:'#89D4C5',fontSize:13,fontWeight:'700'},row:{flexDirection:'row',flexWrap:'wrap',gap:8},action:{minHeight:44,borderRadius:10,padding:11,borderColor:'#89D4C5',borderWidth:1,justifyContent:'center'},active:{backgroundColor:'#22414A'},label:{color:'#F2F7FC',fontWeight:'600',fontSize:12}});
function Toggle({label,chosen,onPress}:{label:string;chosen:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:chosen}} style={[s.action,chosen&&s.active]} onPress={onPress}><Text style={s.label}>{label}</Text></Pressable>;
}
export function LearningAdjustments({settings,onChange,ui}:{settings:ExperiencePreferences;onChange:(next:ExperiencePreferences)=>void;ui:UiText}){
 const change=(patch:Partial<ExperiencePreferences>)=>onChange({...settings,...patch});
 return <View style={s.wrap}>
  <Text style={s.title}>{ui.prefsTitle}</Text>
  <Text style={s.text}>{ui.prefsIntro}</Text>
  <Text style={s.heading}>{ui.corrections}</Text>
  <View style={s.row}>{([['after-each-answer',ui.corrEach],['after-exercise',ui.corrExercise],['on-request',ui.corrRequest]] as [CorrectionTiming,string][]).map(([value,label])=><Toggle key={value} label={label} chosen={settings.correctionTiming===value} onPress={()=>change({correctionTiming:value})}/>)}</View>
  <Text style={s.heading}>{ui.instructions}</Text>
  <View style={s.row}>{([['one-step',ui.instrOneStep],['full-context',ui.instrFull]] as [InstructionFormat,string][]).map(([value,label])=><Toggle key={value} label={label} chosen={settings.instructionFormat===value} onPress={()=>change({instructionFormat:value})}/>)}</View>
  <Text style={s.heading}>{ui.visual}</Text>
  <View style={s.row}><Toggle label={ui.visualCalm} chosen={settings.sensoryPresentation==='calm'} onPress={()=>change({sensoryPresentation:'calm'})}/><Toggle label={ui.visualStandard} chosen={settings.sensoryPresentation==='standard'} onPress={()=>change({sensoryPresentation:'standard'})}/></View>
  <Text style={s.heading}>{ui.pace}</Text>
  <View style={s.row}><Toggle label={ui.voiceSlow} chosen={settings.speechRate<0.95} onPress={()=>change({speechRate:0.8})}/><Toggle label={ui.voiceNormal} chosen={settings.speechRate>=0.95} onPress={()=>change({speechRate:1})}/><Toggle label={ui.answerWhenReady} chosen={settings.answerControl==='wait-for-me'} onPress={()=>change({answerControl:'wait-for-me'})}/><Toggle label={ui.answerAuto} chosen={settings.answerControl==='auto-after-silence'} onPress={()=>change({answerControl:'auto-after-silence'})}/></View>
  <Text style={s.heading}>{ui.reading}</Text>
  <View style={s.row}><Toggle label={ui.showTranscript} chosen={settings.subtitles} onPress={()=>change({subtitles:!settings.subtitles})}/><Toggle label={ui.resumeLast} chosen={settings.returnToLastStep} onPress={()=>change({returnToLastStep:!settings.returnToLastStep})}/></View>
  <Text style={s.text}>{ui.prefsNote}</Text>
 </View>;
}
