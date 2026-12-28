/** Opt-in hands-free guided class with the screen off (Android and iOS, experimental).
 * The learner turns it on explicitly. While a guided class runs:
 * - Android: a microphone foreground service shows a persistent notification
 *   with a stop action and a headless JS task keeps the guide's timers alive.
 * - iOS: the "audio" background mode plus an output-only silent stream keep the
 *   audio session alive between turns; lock-screen and headset play/pause stop it.
 * Nothing records to disk; the existing on-device recognizer is still the only
 * microphone user. Web and builds without the native module: unsupported, never simulated.
 */
import {AppRegistry,AppState,PermissionsAndroid,Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';

type ScreenOffModule={
 isSupported():boolean;
 isRunning():boolean;
 startAsync(title:string,body:string,stopLabel:string,channelName:string):Promise<boolean>;
 stopAsync():Promise<boolean>;
 addListener(name:'onStopRequested'|'onStartFailed',callback:(value:unknown)=>void):{remove():void};
};
export const SCREEN_OFF_TASK='MumuTalkScreenOffKeepAlive';
// The headless task only exists so React Native keeps timers running; it never
// resolves on its own and does no work. Native finishes it when the class ends.
if(Platform.OS==='android'&&typeof AppRegistry.registerHeadlessTask==='function')
 AppRegistry.registerHeadlessTask(SCREEN_OFF_TASK,()=>()=>new Promise<void>(()=>{}));

function nativeModule():ScreenOffModule|null{
 if(Platform.OS!=='android'&&Platform.OS!=='ios')return null;
 try{
  const module=requireOptionalNativeModule<ScreenOffModule>('VoiceFirstScreenOff');
  if(!module||typeof module.startAsync!=='function'||typeof module.stopAsync!=='function')return null;
  return module.isSupported()?module:null;
 }catch{return null;}
}
let running=false;
const listeners=new Set<(running:boolean)=>void>();
const stopHandlers=new Set<()=>void>();
const setRunning=(value:boolean)=>{if(running===value)return;running=value;listeners.forEach(l=>l(value));};
let wired=false;
function wire(module:ScreenOffModule){
 if(wired)return;wired=true;
 module.addListener('onStopRequested',()=>{setRunning(false);stopHandlers.forEach(h=>h());});
 module.addListener('onStartFailed',()=>{setRunning(false);stopHandlers.forEach(h=>h());});
}
export const screenOffSupported=()=>nativeModule()!==null;
export const screenOffRunning=()=>running;
/** True while the app is visible, or while an opt-in screen-off class is running. */
export const voiceMayRun=()=>AppState.currentState==='active'||running;
export function onScreenOffChange(listener:(running:boolean)=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
/** Called when the learner stops the class from the notification, lock screen, headset or an incoming call. */
export function onScreenOffStopRequested(handler:()=>void){stopHandlers.add(handler);return()=>{stopHandlers.delete(handler);};}
export type ScreenOffCopy={title:string;body:string;stop:string;channel:string};
/** Must be called while the app is visible (Android refuses a microphone service otherwise; iOS cannot start audio from the background). */
export async function startScreenOffClass(copy:ScreenOffCopy):Promise<'started'|'unsupported'|'no-microphone'|'failed'>{
 const module=nativeModule();
 if(!module)return 'unsupported';
 if(running)return 'started';
 if(AppState.currentState!=='active')return 'failed';
 try{
  if(Platform.OS==='android'){
   const mic=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
   if(mic!==PermissionsAndroid.RESULTS.GRANTED)return 'no-microphone';
   // The notification carries the only stop control while the screen is off.
   if(typeof Platform.Version==='number'&&Platform.Version>=33)
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS' as never);
  }
  // iOS: microphone and speech permission are asked by the recognizer itself.
  wire(module);
  const ok=await module.startAsync(copy.title,copy.body,copy.stop,copy.channel);
  setRunning(ok);
  return ok?'started':'failed';
 }catch{setRunning(false);return 'failed';}
}
export async function stopScreenOffClass(){
 const module=nativeModule();
 setRunning(false);
 if(!module)return;
 try{await module.stopAsync();}catch{/* Best effort: the service also stops when the task is removed. */}
}
