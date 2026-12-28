/** Loads llama.rn only on Android/iOS and only when the learner opens a verified local model.
 * One session at a time; it is released when the screen closes or the model is deleted. */
import {Platform} from 'react-native';
import {openLlamaRnSession, type LlamaInitializer, type LlamaSession} from './llama-rn-adapter';
import type {LocalTutorModel} from '@voicefirst/core';

let current: {modelId: string; session: Promise<LlamaSession>} | null = null;

function initializer(): LlamaInitializer | null {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const llama = require('llama.rn') as {initLlama?: unknown};
    return typeof llama.initLlama === 'function' ? (llama.initLlama as LlamaInitializer) : null;
  } catch {
    return null;
  }
}

/** True when this model's session is already loaded (its memory is then already in use). */
export function isLocalTutorOpen(model: LocalTutorModel): boolean {
  return current?.modelId === model.id;
}

export async function openLocalTutor(model: LocalTutorModel, verifiedUri: string): Promise<LlamaSession> {
  if (current?.modelId === model.id) return current.session;
  await closeLocalTutor();
  const init = initializer();
  if (!init) throw Error('Local runtime unavailable');
  const session = openLlamaRnSession({modelId: model.id, verifiedFileUri: verifiedUri, initLlama: init, contextTokens: model.contextTokens});
  current = {modelId: model.id, session};
  session.catch(() => { if (current?.session === session) current = null; });
  return session;
}

export async function closeLocalTutor(): Promise<void> {
  const open = current;
  current = null;
  if (!open) return;
  try { await (await open.session).close(); } catch { /* failed to open, or busy: nothing to release */ }
}
