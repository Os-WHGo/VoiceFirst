/** Source-config guard. Prevents accidental privilege escalation to
 * background recording/playback or unexpected background location access.
 * Does not prove runtime permission behavior on physical devices.
 */
export function auditVoiceFirstPrivacyConfig(input){
 const expo=input?.expo;
 const errors=[];
 if(!expo||typeof expo!=='object'||Array.isArray(expo))
  return {ok:false,errors:['Missing Expo app configuration']};
 if(!Array.isArray(expo.plugins))
  return {ok:false,errors:['Missing Expo plugin configuration']};
 const lookup=name=>expo.plugins.filter(p=>(Array.isArray(p)?p[0]:p)===name);
 const audio=lookup('expo-audio'),speech=lookup('expo-speech-recognition');
 if(audio.length!==1||!Array.isArray(audio[0])||!audio[0][1]||
    typeof audio[0][1]!=='object')
  errors.push('Expo audio requires one explicit permission and background-mode configuration');
 else{
  const p=audio[0][1];
  if(p.enableBackgroundRecording!==false)errors.push('Background recording must remain disabled');
  if(p.enableBackgroundPlayback!==false)errors.push('Background playback needs separate B2 authorization');
  if(typeof p.microphonePermission!=='string'||p.microphonePermission.trim().length<20)
   errors.push('Missing visible microphone consent purpose');
 }
 if(speech.length!==1||!Array.isArray(speech[0])||!speech[0][1]||
    typeof speech[0][1]!=='object')
  errors.push('Explicit speech-recognition permissions required');
 else{
  const p=speech[0][1];
  for(const key of ['microphonePermission','speechRecognitionPermission']){
   if(typeof p[key]!=='string'||p[key].trim().length<20)
    errors.push('Missing speech-recognition consent purpose '+key);
  }
 }
 // Optional local tutor (llama.rn): CPU only, no extra iOS memory entitlements and no
 // OpenCL/Hexagon native-library declarations. The model itself is an opt-in download.
 const llama=lookup('llama.rn');
 if(llama.length>1)errors.push('llama.rn plugin declared more than once');
 if(llama.length===1){
  const o=Array.isArray(llama[0])?llama[0][1]:undefined;
  if(!o||o.enableEntitlements!==false||o.enableOpenCLAndHexagon!==false)
   errors.push('llama.rn must run with enableEntitlements:false and enableOpenCLAndHexagon:false');
 }
 const modes=expo.ios?.infoPlist?.UIBackgroundModes;
 // Owner-approved (2026-12-28): only "audio", used solely by the opt-in
 // hands-free screen-off class. Every other iOS background mode stays blocked.
 if(modes!==undefined&&(!Array.isArray(modes)||modes.some(m=>m!=='audio')||modes.length>1))
  errors.push('Only the iOS audio background mode is approved (screen-off class)');
 const permissions=expo.android?.permissions;
 if(permissions!==undefined){
  if(!Array.isArray(permissions)||permissions.some(x=>typeof x!=='string'))
   errors.push('Malformed Android permissions');
  else if(permissions.some(x=>/^(?:android\.permission\.)?(?:ACCESS_BACKGROUND_LOCATION|FOREGROUND_SERVICE|FOREGROUND_SERVICE_MICROPHONE|FOREGROUND_SERVICE_MEDIA_PLAYBACK)$/.test(x)))
   errors.push('Android foreground service/background privileges need separate B2 approval');
 }
 return {ok:errors.length===0,errors};
}
