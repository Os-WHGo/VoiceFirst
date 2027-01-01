/** «Pregúntale a MUMU»: optional, experimental local AI tutor. Opt-in download of a pinned model,
 * native SHA-256 verification, then questions scoped to one course lesson. The authored curriculum
 * still owns progression and grading; the AI never scores pronunciation or changes progress.
 * Voice: the question can be dictated with the phone's on-device recognizer (no audio kept, the text lands in
 * the box for review and is never sent on its own) and the answer can be read aloud with the system voice. */
import {useEffect, useMemo, useRef, useState} from 'react';
import * as Speech from 'expo-speech';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import {askMumuUi, formatModelSize, lessonsFor, localTutorModels, localTutorCandidate, runLocalTutor, languageNameIn, mentionsHealthCondition, looksLikeOffTopicRequest,
  type LocalTutorModel, type TargetLanguage, type TutorCapability} from '@voicefirst/core';
import {Btn, Card, Chip, Kicker, Note, color, fonts, themed} from './mumu-talk-ui';
import {availableMemoryMb, deleteModel, downloadModel, localTutorSupported, storedModel, type ModelDownload} from './local-tutor-store';
import {closeLocalTutor, isLocalTutorOpen, openLocalTutor} from './local-tutor-runtime';
import {useOnDeviceAnswer} from './use-on-device-answer';

type Phase = {kind: 'checking'} | {kind: 'absent'; error?: string} | {kind: 'downloading'; fraction: number} |
  {kind: 'verifying'} | {kind: 'ready'; uri: string};
const capabilities: TutorCapability[] = ['explain-phrase', 'rephrase-answer', 'roleplay-turn'];

export default function AskMumu({target, nativeLanguage, interfaceLanguage, level, visible, stopSignal = 0, rate = 1}:
  {target: TargetLanguage; nativeLanguage: TargetLanguage; interfaceLanguage: TargetLanguage; level: string; visible: boolean;
   stopSignal?: number; rate?: number}) {
  const a = askMumuUi(interfaceLanguage);
  const supported = localTutorSupported();
  const [model, setModel] = useState<LocalTutorModel>(localTutorModels.find(m => m.recommended) ?? localTutorModels[0]!);
  const [phase, setPhase] = useState<Phase>({kind: 'checking'});
  const download = useRef<ModelDownload | null>(null);
  const lessons = useMemo(() => {
    const all = lessonsFor(target);
    const inBand = all.filter(l => l.band === level);
    return inBand.length ? inBand : all;
  }, [target, level]);
  const [lessonIndex, setLessonIndex] = useState(0);
  const lesson = lessons[Math.min(lessonIndex, lessons.length - 1)];
  const [capability, setCapability] = useState<TutorCapability>('explain-phrase');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState<'loading' | 'thinking' | null>(null);
  const [answer, setAnswer] = useState<{text: string} | {error: string} | {notice: string} | null>(null);
  const size = formatModelSize(model.bytes, interfaceLanguage);
  // Dictation: explanations are asked in the known language; answers to improve and dialogue turns in the target one.
  const [dictationLanguage, setDictationLanguage] = useState<TargetLanguage>(nativeLanguage);
  const [partial, setPartial] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const mic = useOnDeviceAnswer(dictationLanguage, r => {
    setPartial('');
    const heard = r.text.trim();
    if (heard) setQuestion(q => (q.trim() ? `${q.trim()} ${heard}` : heard).slice(0, 1000));
  }, text => setPartial(text));
  const stopVoice = () => { mic.stop(); setPartial(''); void Speech.stop(); setSpeaking(false); };
  const stopVoiceRef = useRef(stopVoice); stopVoiceRef.current = stopVoice;
  useEffect(() => { setDictationLanguage(capability === 'explain-phrase' ? nativeLanguage : target); }, [capability, nativeLanguage, target]);
  // "Stop voice and microphone", leaving the screen and unmounting all silence both directions.
  useEffect(() => { if (stopSignal) stopVoiceRef.current(); }, [stopSignal]);
  useEffect(() => { if (!visible) stopVoiceRef.current(); }, [visible]);
  useEffect(() => () => stopVoiceRef.current(), []);
  const dictate = async () => {
    if (mic.listening) { mic.stop(); setPartial(''); return; }
    // Never listen while MUMU is speaking: the microphone must not pick up the app's own voice.
    void Speech.stop(); setSpeaking(false);
    setPartial('');
    await mic.start(`ask-mumu:${Date.now()}`);
  };
  const readAloud = (text: string) => {
    if (speaking) { void Speech.stop(); setSpeaking(false); return; }
    mic.stop(); setPartial('');
    setSpeaking(true);
    // Explanations are written in the known language, so that voice reads the answer.
    Speech.speak(text, {language: nativeLanguage, rate,
      onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false), onError: () => setSpeaking(false)});
  };

  useEffect(() => { setLessonIndex(0); }, [target, level]);
  useEffect(() => {
    let live = true;
    setPhase({kind: 'checking'});
    void storedModel(model).then(s => { if (live) setPhase(s.state === 'installed' ? {kind: 'ready', uri: s.uri} : {kind: 'absent'}); });
    return () => { live = false; };
  }, [model]);
  // Free the model's memory when the screen is hidden or unmounted.
  useEffect(() => { if (!visible) void closeLocalTutor(); }, [visible]);
  useEffect(() => () => { download.current?.cancel(); void closeLocalTutor(); }, []);

  const startDownload = () => {
    setAnswer(null);
    setPhase({kind: 'downloading', fraction: 0});
    const job = downloadModel(model, fraction => setPhase(p => p.kind === 'downloading' ? {kind: 'downloading', fraction} : p));
    download.current = job;
    void job.promise.then(outcome => {
      download.current = null;
      if (outcome.status === 'installed') setPhase({kind: 'ready', uri: outcome.uri});
      else if (outcome.status === 'cancelled') setPhase({kind: 'absent'});
      else setPhase({kind: 'absent', error: outcome.reason === 'no-space' ? a.failedSpace : outcome.reason === 'verification' ? a.failedVerify
        : outcome.reason === 'unsupported' ? a.unsupported : a.failedNetwork});
    });
  };
  useEffect(() => { if (phase.kind === 'downloading' && phase.fraction >= 1) setPhase({kind: 'verifying'}); }, [phase]);

  const remove = async () => {
    await closeLocalTutor();
    await deleteModel(model);
    setAnswer(null);
    setPhase({kind: 'absent'});
  };

  const ask = async () => {
    if (phase.kind !== 'ready' || !lesson || !question.trim() || busy) return;
    stopVoice();
    setAnswer(null);
    // Health / learning-condition questions never reach the model: fixed reply, no guess, no label.
    if (mentionsHealthCondition(question)) { setAnswer({notice: a.healthRedirect}); return; }
    // Attempts to override the instructions or to get code: fixed reply that points back to the lesson.
    if (looksLikeOffTopicRequest(question)) { setAnswer({notice: a.offTopicRedirect}); return; }
    setBusy('loading');
    try {
      // Check free memory only before loading: once loaded, the model itself uses that memory.
      // Weights are memory-mapped from the file, so 75 % of the estimate is the floor.
      if (!isLocalTutorOpen(model)) {
        const memory = await availableMemoryMb();
        if (memory > 0 && memory < model.memoryMb * 0.75) { setAnswer({error: a.lowMemory}); return; }
      }
      const session = await openLocalTutor(model, phase.uri);
      setBusy('thinking');
      const result = await runLocalTutor({
        target, stage: 'adult', request: {kind: 'lesson', capability, lessonId: lesson.id, learnerText: question.trim().slice(0, 1000)},
        candidates: [localTutorCandidate(model, true)], availableMemoryMb: model.memoryMb,
        adapter: session.adapter, maxOutputTokens: 200, allowUntested: true,
        frame: {explainIn: languageNameIn['en-CA'][nativeLanguage], practiceLanguage: languageNameIn['en-CA'][target], level: lesson.band},
      });
      setAnswer(result.status === 'answered' ? {text: result.text} : result.reason === 'off-topic-output' ? {notice: a.offTopicRedirect}
        : {error: result.reason === 'insufficient-memory' ? a.lowMemory : a.blocked});
    } catch {
      setAnswer({error: a.lowMemory});
    } finally {
      setBusy(null);
    }
  };

  if (!supported) return <View style={s.stack}><Note>{a.notice}</Note><Note>{a.unsupported}</Note></View>;
  const capLabel: Record<TutorCapability, string> = {'explain-phrase': a.capExplain, 'rephrase-answer': a.capRephrase, 'roleplay-turn': a.capRoleplay, 'pronunciation-tip': a.capExplain};

  return <View style={s.stack}>
    <Note>{a.notice}</Note>
    {phase.kind !== 'ready' && <Card>
      <Kicker>{a.modelLabel}</Kicker>
      <View style={s.row}>{localTutorModels.map(m => <Chip key={m.id} active={m.id === model.id} disabled={phase.kind === 'downloading' || phase.kind === 'verifying'}
        label={`${m.recommended ? a.recommended : a.lighter} · ${formatModelSize(m.bytes, interfaceLanguage)}`} onPress={() => setModel(m)}/>)}</View>
      <Text style={s.small}>{model.label} · {a.needsMemory.replace('{ram}', formatModelSize(model.memoryMb * 1e6, interfaceLanguage))}</Text>
      <Text style={s.body}>{a.privacy.replace('{size}', size)}</Text>
      <Text style={s.small}>{a.untested} {a.wifi.replace('{size}', size)}</Text>
      {phase.kind === 'absent' && <>
        {!!phase.error && <Text style={s.warn}>{phase.error}</Text>}
        <Btn variant="primary" icon="arrow" label={a.download.replace('{size}', size)} onPress={startDownload}/>
      </>}
      {phase.kind === 'downloading' && <>
        <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{min: 0, max: 100, now: Math.round(phase.fraction * 100)}}>
          <View style={[s.fill, {width: `${Math.round(phase.fraction * 100)}%`}]}/>
        </View>
        <Text style={s.small}>{a.downloading.replace('{pct}', String(Math.round(phase.fraction * 100)))}</Text>
        <Btn label={a.cancel} onPress={() => download.current?.cancel()}/>
      </>}
      {phase.kind === 'verifying' && <Text style={s.small}>{a.verifying}</Text>}
    </Card>}
    {phase.kind === 'ready' && lesson && <>
      <Card>
        <Kicker>{a.lessonLabel} · {lesson.band}</Kicker>
        <Text style={s.lesson}>{lesson.goal[nativeLanguage]}</Text>
        <View style={s.row}>
          <Btn style={s.half} label={a.prev} disabled={lessonIndex <= 0 || !!busy} onPress={() => { setLessonIndex(i => Math.max(0, i - 1)); setAnswer(null); }}/>
          <Btn style={s.half} label={a.next} disabled={lessonIndex >= lessons.length - 1 || !!busy} onPress={() => { setLessonIndex(i => Math.min(lessons.length - 1, i + 1)); setAnswer(null); }}/>
        </View>
        <View style={s.row}>{capabilities.map(c => <Chip key={c} active={capability === c} label={capLabel[c]} onPress={() => setCapability(c)}/>)}</View>
        <TextInput style={s.input} multiline maxLength={1000} value={question} onChangeText={setQuestion} placeholder={a.placeholder}
          placeholderTextColor={color.secondaryText} accessibilityLabel={a.placeholder}/>
        {mic.available ? <>
          <Text style={s.small}>{a.dictateIn}</Text>
          <View style={s.row}>{[...new Set([nativeLanguage, target])].map(l => <Chip key={l} active={dictationLanguage === l} disabled={mic.listening}
            label={languageNameIn[interfaceLanguage][l]} onPress={() => setDictationLanguage(l)}/>)}</View>
          <Btn icon={mic.listening ? 'stop' : 'mic'} label={mic.listening ? a.dictateStop : a.dictate} disabled={!!busy} onPress={() => { void dictate(); }}/>
          {mic.listening && <Text style={s.small} accessibilityLiveRegion="polite">{partial || a.listening}</Text>}
          {mic.model === 'missing' && <Text style={s.warn}>{a.dictationModelMissing}</Text>}
          {!!mic.issue && <Text style={s.warn}>{mic.issue}</Text>}
        </> : <Text style={s.small}>{a.dictationUnavailable}</Text>}
        <Btn variant="primary" icon="chat" label={busy === 'loading' ? a.loading : busy === 'thinking' ? a.thinking : a.ask}
          disabled={!!busy || !question.trim()} onPress={() => { void ask(); }}/>
        <Text style={s.small}>{a.voiceNote}</Text>
      </Card>
      {answer && <Card>
        {'text' in answer ? <>
          <Kicker>{a.answerLabel}</Kicker>
          <Text style={s.body} selectable>{answer.text}</Text>
          <Btn icon={speaking ? 'stop' : 'sound'} label={speaking ? a.stopReading : a.readAloud} onPress={() => readAloud(answer.text)}/>
          <Text style={s.small}>{a.systemVoice}</Text>
        </> : 'notice' in answer ? <Text style={s.body}>{answer.notice}</Text> : <Text style={s.warn}>{answer.error}</Text>}
      </Card>}
      <Note>{a.installed.replace('{size}', size)} {model.label}</Note>
      <Btn variant="quiet" label={a.del} disabled={!!busy} onPress={() => { void remove(); }}/>
    </>}
  </View>;
}

const s=themed(()=>StyleSheet.create({
  stack: {gap:12},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap:8},
  half: {flexGrow: 1, flexBasis: '40%'},
  body: {color: color.text, fontSize:16,lineHeight:24, fontFamily: fonts.regular},
  lesson: {color: color.text, fontSize:16,lineHeight:24, fontFamily: fonts.bold},
  small: {color: color.secondaryText, fontSize:13,lineHeight:20, fontFamily: fonts.regular},
  warn: {color: color.warning, fontSize:13,lineHeight:20, fontFamily: fonts.regular},
  input: {borderColor: color.inputBorder, borderWidth: 1, borderRadius: 12, padding:12, minHeight:72, color: color.text, fontSize:16, fontFamily: fonts.regular, textAlignVertical: 'top'},
  track: {height: 8, borderRadius: 4, backgroundColor: color.border, overflow: 'hidden'},
  fill: {height: 8, backgroundColor: color.primary},
}));
