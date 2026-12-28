import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../../'+path,import.meta.url),'utf8');

test('screen-off class is an explicit opt-in that defaults to off',()=>{
 const prefs=read('mobile/use-mumu-talk-prefs.ts');
 assert.match(prefs,/screenOff: false\}/);
 assert.match(prefs,/screenOff: v\.screenOff === true/);
 const app=read('mobile/App.tsx');
 assert.match(app,/screenOff=\{shell\.prefs\.screenOff&&screenOffSupported\(\)\}/);
 assert.match(app,/\{u\.screenOffBody\}/,'the consent explanation is shown next to the switch');
});

test('Android service is private, microphone-typed and declares no other background privilege',()=>{
 const manifest=read('mobile/modules/voicefirst-screen-off/android/src/main/AndroidManifest.xml');
 assert.match(manifest,/android:exported="false"/);
 assert.match(manifest,/android:foregroundServiceType="microphone"/);
 assert.doesNotMatch(manifest,/MEDIA_PLAYBACK|LOCATION|BOOT_COMPLETED|SYSTEM_ALERT_WINDOW/);
 const service=read('mobile/modules/voicefirst-screen-off/android/src/main/java/expo/modules/voicefirstscreenoff/ScreenOffVoiceService.kt');
 assert.match(service,/setOngoing\(true\)/,'persistent notification while it runs');
 assert.match(service,/ACTION_STOP/,'notification has a stop action');
 assert.match(service,/START_NOT_STICKY/,'never restarted by the OS on its own');
 assert.match(service,/acquire\(MAX_CLASS_MS\)/,'wake lock has an upper bound');
 assert.doesNotMatch(service,/AudioRecord|MediaRecorder|FileOutputStream/,'the service never records audio');
 const config=JSON.parse(read('mobile/modules/voicefirst-screen-off/expo-module.config.json'));
 assert.deepEqual(config.platforms,['apple','android']);
});

test('iOS module keeps only an output stream alive, never records, and stops on calls or lock-screen pause',()=>{
 const swift=read('mobile/modules/voicefirst-screen-off/ios/VoiceFirstScreenOffModule.swift');
 assert.match(swift,/Name\("VoiceFirstScreenOff"\)/);
 assert.doesNotMatch(swift,/inputNode|installTap|AVAudioRecorder|write\(|FileManager/,'no microphone access or files in the keep-alive');
 assert.match(swift,/interruptionNotification/);
 assert.match(swift,/if type == \.began \{\s*self\.requestStop\(\)/,'an incoming call ends the class');
 assert.match(swift,/pauseCommand, commands\.stopCommand, commands\.togglePlayPauseCommand/,'lock screen and headset can stop it');
 const app=JSON.parse(read('mobile/app.json')).expo;
 assert.deepEqual(app.ios.infoPlist.UIBackgroundModes,['audio'],'only the audio background mode');
});

test('the class starts the service only for an active guided class while visible',()=>{
 const course=read('mobile/LearningSessionCourse.tsx');
 assert.match(course,/const wantScreenOff=screenOff&&guided&&session\?\.status==='active';/);
 assert.match(course,/if\(!wantScreenOff\)\{if\(screenOffRunning\(\)\)void stopScreenOffClass\(\);return;\}/);
 assert.match(course,/if\(screenOffRunning\(\)\|\|!foreground\)return;/);
 assert.match(course,/onScreenOffStopRequested\(\(\)=>\{if\(live\.current\)haltRef\.current\(\);\}\)/);
 assert.match(course,/if\(!active&&!screenOffRunning\(\)\)\{/);
 const js=read('mobile/screen-off-class.ts');
 assert.match(js,/if\(Platform\.OS!=='android'&&Platform\.OS!=='ios'\)return null;/);
 assert.match(js,/PERMISSIONS\.RECORD_AUDIO/);
 assert.match(js,/if\(AppState\.currentState!=='active'\)return 'failed';/);
});

test('background audio and recognition are allowed only while the screen-off service runs',()=>{
 const voice=read('mobile/curated-voice-output.ts');
 assert.match(voice,/shouldPlayInBackground:screenOffRunning\(\)/);
 const answer=read('mobile/use-on-device-answer.ts');
 assert.match(answer,/state!=='active'&&!screenOffRunning\(\)\)stop\(\)/);
 const js=read('mobile/screen-off-class.ts');
 assert.match(js,/export const voiceMayRun=\(\)=>AppState\.currentState==='active'\|\|running;/);
 const app=read('mobile/app.json');
 assert.match(app,/"enableBackgroundRecording": false/,'expo-audio recorder background mode stays off');
});
