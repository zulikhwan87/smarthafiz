import type { LoadProgress, TilawaModelInfo } from "@tilawa/core/web";
import type { Question } from "../questions/types";
import type { VoiceState } from "./reducer";

export type Listening = { stop(): Promise<VoiceState> };
export type Prepared = { release(): void };

/** Sempadan Tilawa untuk VoiceQuestion; ujian menyuntik enjin palsu. */
export interface VoiceEngine {
  /** Muat model (sekali). onPct: 0..100. */
  load(onPct: (pct: number) => void): Promise<void>;
  /** Mesti dipanggil segerak dalam pengendali klik, sebelum sebarang await (iOS Safari). */
  prepare(): Prepared;
  start(q: Question, prepared: Prepared, onState: (s: VoiceState) => void): Promise<Listening>;
  /** Maklumat model untuk laporan; enjin palsu boleh tidak menyediakannya. */
  modelInfo?(): TilawaModelInfo | null;
}

/** Peratus keseluruhan: model 0–90, rujukan 90–95, pemanasan 95–100. */
export function overallPct(p: LoadProgress): number {
  const [from, span] = p.stage === "model" ? [0, 90] : p.stage === "reference" ? [90, 5] : [95, 5];
  return Math.min(100, Math.round(from + span * Math.max(0, Math.min(1, p.fraction))));
}

type SessionModule = typeof import("./session");
let mod: SessionModule | null = null;

/** Enjin sebenar melalui voice/session.ts; modul (dan onnxruntime) dimuat malas semasa load(). */
export const realEngine: VoiceEngine = {
  async load(onPct) {
    mod ??= await import("./session");
    await mod.getTilawa((p) => onPct(overallPct(p)));
  },
  prepare() {
    if (!mod) throw new Error("Enjin suara belum dimuat");
    return mod.prepareMicrophone();
  },
  start(q, prepared, onState) {
    if (!mod) return Promise.reject(new Error("Enjin suara belum dimuat"));
    return mod.startListening(q, prepared as Parameters<SessionModule["startListening"]>[1], onState);
  },
  modelInfo() {
    return mod?.getModelInfo() ?? null;
  },
};

/** Mesej Melayu untuk ralat mikrofon (MicrophoneError dikenal pasti melalui name/reason). */
export function micErrorMessage(e: unknown): string {
  const err = e as { name?: string; reason?: string } | null;
  if (err?.name === "MicrophoneError") {
    if (err.reason === "denied") return "Mikrofon tidak dibenarkan. Benarkan mikrofon dalam tetapan browser, atau tekan Langkau.";
    if (err.reason === "unavailable") return "Mikrofon tidak ditemui pada peranti ini. Sambungkan mikrofon, atau tekan Langkau.";
    if (err.reason === "insecure-context") return "Mikrofon memerlukan sambungan selamat (https). Buka app melalui https, atau tekan Langkau.";
  }
  return "Tidak dapat memulakan mikrofon. Cuba lagi, atau tekan Langkau.";
}
