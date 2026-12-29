/** Adult-friendly learning preferences, controlled from App's single persisted store (V3 look: grouped chips
 * and switches). Same five preferences as before; nothing here asks for or stores a diagnosis. */
import React from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {type ExperiencePreferences,type CorrectionTiming,type InstructionFormat,type UiText} from '@voicefirst/core';
import {Chip,Kicker,SwitchMark,color,type as typo, themed} from './mumu-talk-ui';

/** Short group titles of the welcome (mockup 03). Settings keeps the full titles from UiText. */
export type AdjustmentHeadings={corrections:string;instructions:string;visual:string;voice:string;turns:string};
function Switch({label,on,onPress}:{label:string;on:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="switch" accessibilityState={{checked:on}} onPress={onPress} style={({pressed})=>[s.switchRow,pressed&&{opacity:0.76}]}>
  <Text style={[typo.label,{color:color.text,flex:1}]}>{label}</Text><SwitchMark on={on}/>
 </Pressable>;
}
export function LearningAdjustments({settings,onChange,ui,headings,showIntro=false}:{settings:ExperiencePreferences;onChange:(next:ExperiencePreferences)=>void;ui:UiText;headings?:AdjustmentHeadings;showIntro?:boolean}){
 const change=(patch:Partial<ExperiencePreferences>)=>onChange({...settings,...patch});
 const voice=<View style={s.row}><Chip label={ui.voiceSlow} active={settings.speechRate<0.95} onPress={()=>change({speechRate:0.8})}/><Chip label={ui.voiceNormal} active={settings.speechRate>=0.95} onPress={()=>change({speechRate:1})}/></View>;
 const turns=<View style={s.row}><Chip label={ui.answerWhenReady} active={settings.answerControl==='wait-for-me'} onPress={()=>change({answerControl:'wait-for-me'})}/><Chip label={ui.answerAuto} active={settings.answerControl==='auto-after-silence'} onPress={()=>change({answerControl:'auto-after-silence'})}/></View>;
 return <View style={s.wrap}>
  {showIntro&&<Text style={[typo.body,{color:color.secondaryText}]}>{ui.prefsIntro}</Text>}
  <Kicker>{headings?.corrections??ui.corrections}</Kicker>
  <View style={s.row}>{([['after-each-answer',ui.corrEach],['after-exercise',ui.corrExercise],['on-request',ui.corrRequest]] as [CorrectionTiming,string][]).map(([value,label])=><Chip key={value} label={label} active={settings.correctionTiming===value} onPress={()=>change({correctionTiming:value})}/>)}</View>
  <Kicker>{headings?.instructions??ui.instructions}</Kicker>
  <View style={s.row}>{([['one-step',ui.instrOneStep],['full-context',ui.instrFull]] as [InstructionFormat,string][]).map(([value,label])=><Chip key={value} label={label} active={settings.instructionFormat===value} onPress={()=>change({instructionFormat:value})}/>)}</View>
  <Kicker>{headings?.visual??ui.visual}</Kicker>
  <View style={s.row}><Chip label={ui.visualCalm} active={settings.sensoryPresentation==='calm'} onPress={()=>change({sensoryPresentation:'calm'})}/><Chip label={ui.visualStandard} active={settings.sensoryPresentation==='standard'} onPress={()=>change({sensoryPresentation:'standard'})}/></View>
  {headings?<><Kicker>{headings.voice}</Kicker>{voice}<Kicker>{headings.turns}</Kicker>{turns}</>:<><Kicker>{ui.pace}</Kicker>{voice}{turns}</>}
  {!headings&&<View style={s.card}>
   <Switch label={ui.showTranscript} on={settings.subtitles} onPress={()=>change({subtitles:!settings.subtitles})}/>
   <View style={s.sep}/>
   <Switch label={ui.resumeLast} on={settings.returnToLastStep} onPress={()=>change({returnToLastStep:!settings.returnToLastStep})}/>
  </View>}
  <Text style={[typo.small,{color:color.secondaryText}]}>{ui.prefsNote}</Text>
 </View>;
}
const s=themed(()=>StyleSheet.create({wrap:{gap:8},row:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:8},
 card:{backgroundColor:color.surface,borderColor:color.border,borderWidth:1,borderRadius:13,paddingHorizontal:16,marginTop:8},
 switchRow:{minHeight:56,flexDirection:'row',alignItems:'center',gap:12},sep:{height:StyleSheet.hairlineWidth,backgroundColor:color.border}}));
