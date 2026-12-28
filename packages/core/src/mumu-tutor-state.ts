/**
 * Which MUMU state to show in a lesson, derived only from signals the session already has.
 * Pure function: no timers, no audio, no microphone access.
 */
import type { MumuTutorState } from './mumu-face-controller.js';

export interface MumuLessonSignals {
  /** null when no session exists yet. */
  sessionStatus: 'active' | 'paused' | 'finished' | null;
  /** Answer or command microphone is capturing. */
  listening: boolean;
  /** Local recognition is processing captured audio. */
  processing: boolean;
  /** The tutor voice is playing. */
  narrating: boolean;
  /** Outputs of the latest session transition (kinds and codes only are read). */
  outputs: readonly { kind: string; outcome?: string; code?: string }[];
}

export function mumuTutorStateFor(sig: MumuLessonSignals): MumuTutorState {
  if (sig.listening) return 'escucha';
  if (sig.processing) return 'pensamiento';
  if (sig.narrating) return 'habla';
  if (sig.sessionStatus === null) return 'saludo';
  if (sig.sessionStatus === 'finished') return 'despedida';
  if (sig.sessionStatus === 'paused') return 'pausa';
  const o = sig.outputs;
  const fb = [...o].reverse().find(x => x.kind === 'feedback');
  if (fb) {
    if (fb.outcome === 'correct' || fb.outcome === 'correct-variant') return 'celebracion';
    // Uncertain speech is never an error: MUMU invites the learner to confirm, repeat or type.
    if (fb.outcome === 'needs-confirmation') return 'tu_turno';
    return 'correccion_amable';
  }
  if (o.some(x => x.kind === 'hint')) return 'pista';
  if (o.some(x => x.kind === 'message' && x.code === 'not-heard')) return 'no_entendi';
  if (o.some(x => x.kind === 'model' || x.kind === 'corrections')) return 'explicacion';
  if (o.some(x => x.kind === 'confirm-request')) return 'tu_turno';
  if (o.some(x => x.kind === 'message' && (x.code === 'goal' || x.code === 'orientation'))) return 'saludo';
  return 'espera';
}

/**
 * Poses that react to a moment. Expression poses have no eye layer, so MUMU cannot blink on them;
 * after this hold the face settles back to `espera`, where blinking resumes.
 */
export const MUMU_TRANSIENT_STATES: ReadonlySet<MumuTutorState> = new Set<MumuTutorState>([
  'saludo', 'celebracion', 'correccion_amable', 'pista', 'no_entendi', 'explicacion',
]);
export const MUMU_TRANSIENT_HOLD_MS = 2800;
