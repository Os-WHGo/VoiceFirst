/** Opt-in storage for the local tutor model («Pregúntale a MUMU»).
 * - Nothing is downloaded until the learner presses the download button after reading the notice.
 * - The only network request is the pinned model file (Hugging Face, official Qwen repository).
 *   No learner text, audio or identifier is sent.
 * - The file lives in the app's private storage; it is accepted only if its size AND its SHA-256
 *   (computed natively, in streaming) match the catalog. Partial or wrong files are deleted.
 * Not available on web: there is no native runtime there. */
import {Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import * as FileSystem from 'expo-file-system/legacy';
import {verifyLocalModelFile,isPinnedModelSource,type LocalTutorModel} from '@voicefirst/core';

interface ModelStoreNative {
  fileSizeAsync(uri: string): Promise<number>;
  sha256FileAsync(uri: string): Promise<string>;
  availableMemoryMbAsync(): Promise<number>;
}
const native = (): ModelStoreNative | null =>
  Platform.OS === 'android' || Platform.OS === 'ios' ? requireOptionalNativeModule<ModelStoreNative>('VoiceFirstModelStore') : null;

export const localTutorSupported = (): boolean => !!native() && !!FileSystem.documentDirectory;

const dir = () => (FileSystem.documentDirectory ?? '') + 'local-tutor/';
export const modelUri = (m: LocalTutorModel) => dir() + m.fileName;
const partUri = (m: LocalTutorModel) => dir() + m.fileName + '.part';
const markerUri = (m: LocalTutorModel) => dir() + m.id + '.verified.json';

export type StoredModel = {state: 'absent'} | {state: 'installed'; uri: string};

/** Fast check at start-up: the marker written after a full SHA-256 verification plus the exact size. */
export async function storedModel(m: LocalTutorModel): Promise<StoredModel> {
  const n = native();
  if (!n || !FileSystem.documentDirectory) return {state: 'absent'};
  try {
    const marker = await FileSystem.readAsStringAsync(markerUri(m));
    const data = JSON.parse(marker) as {id?: string; sha256?: string; bytes?: number};
    if (data.id !== m.id || data.sha256 !== m.sha256 || data.bytes !== m.bytes) return {state: 'absent'};
    if ((await n.fileSizeAsync(modelUri(m))) !== m.bytes) return {state: 'absent'};
    return {state: 'installed', uri: modelUri(m)};
  } catch {
    return {state: 'absent'};
  }
}

export async function freeDiskBytes(): Promise<number> {
  try { return await FileSystem.getFreeDiskStorageAsync(); } catch { return -1; }
}

export async function availableMemoryMb(): Promise<number> {
  try { return (await native()?.availableMemoryMbAsync()) ?? -1; } catch { return -1; }
}

export type DownloadOutcome = {status: 'installed'; uri: string} | {status: 'cancelled'} |
  {status: 'failed'; reason: 'unsupported' | 'no-space' | 'network' | 'verification'};

export interface ModelDownload { promise: Promise<DownloadOutcome>; cancel(): void }

const safeDelete = async (uri: string) => { try { await FileSystem.deleteAsync(uri, {idempotent: true}); } catch { /* already gone */ } };

/** Download → verify size + SHA-256 natively → promote atomically → write marker. */
export function downloadModel(m: LocalTutorModel, onProgress: (fraction: number) => void): ModelDownload {
  let cancelled = false;
  let task: FileSystem.DownloadResumable | null = null;
  const promise = (async (): Promise<DownloadOutcome> => {
    const n = native();
    if (!n || !FileSystem.documentDirectory || !isPinnedModelSource(m.sourceUrl)) return {status: 'failed', reason: 'unsupported'};
    const free = await freeDiskBytes();
    if (free >= 0 && free < m.bytes + 300 * 1024 * 1024) return {status: 'failed', reason: 'no-space'};
    await FileSystem.makeDirectoryAsync(dir(), {intermediates: true}).catch(() => undefined);
    await safeDelete(partUri(m));
    await safeDelete(markerUri(m));
    task = FileSystem.createDownloadResumable(m.sourceUrl, partUri(m), {}, p => {
      if (p.totalBytesExpectedToWrite > 0) onProgress(Math.min(1, p.totalBytesWritten / p.totalBytesExpectedToWrite));
    });
    try {
      const result = await task.downloadAsync();
      if (cancelled) { await safeDelete(partUri(m)); return {status: 'cancelled'}; }
      if (!result || result.status !== 200) { await safeDelete(partUri(m)); return {status: 'failed', reason: 'network'}; }
    } catch {
      await safeDelete(partUri(m));
      return cancelled ? {status: 'cancelled'} : {status: 'failed', reason: 'network'};
    }
    onProgress(1);
    const verified = await verifyLocalModelFile(m, partUri(m), {fileSizeBytes: uri => n.fileSizeAsync(uri), sha256File: uri => n.sha256FileAsync(uri)});
    if (verified.status !== 'verified') { await safeDelete(partUri(m)); return {status: 'failed', reason: 'verification'}; }
    await safeDelete(modelUri(m));
    await FileSystem.moveAsync({from: partUri(m), to: modelUri(m)});
    await FileSystem.writeAsStringAsync(markerUri(m), JSON.stringify({id: m.id, sha256: m.sha256, bytes: m.bytes}));
    return {status: 'installed', uri: modelUri(m)};
  })();
  return {promise, cancel() { cancelled = true; void task?.pauseAsync().catch(() => undefined); }};
}

export async function deleteModel(m: LocalTutorModel): Promise<void> {
  await safeDelete(markerUri(m));
  await safeDelete(modelUri(m));
  await safeDelete(partUri(m));
}
