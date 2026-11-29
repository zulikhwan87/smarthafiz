import { createTilawa, prepareMicrophone, type LoadProgress, type PreparedMicrophone, type Tilawa, type TilawaModelInfo } from "@tilawa/core/web";
import type { EngineEvent } from "@tilawa/core";
import type { Question } from "../questions/types";
import { initVoiceState, passageOf, reduce, type VoiceState } from "./reducer";

export { prepareMicrophone };

let pending: Promise<Tilawa> | null = null;
let modelInfo: TilawaModelInfo | null = null;
let progress: ((p: LoadProgress) => void) | undefined;

/** Tilawa tunggal. Pemanggil terkini menerima kemajuan muat turun. Gagal → cubaan seterusnya bermula semula. */
export function getTilawa(onProgress?: (p: LoadProgress) => void): Promise<Tilawa> {
  if (onProgress) progress = onProgress;
  pending ??= createTilawa({
    tier: "lite",
    providers: ["wasm"], // tanpa WebGPU: fail jsep ORT (29 MB) tidak diperlukan
    assetBase: import.meta.env.BASE_URL + "tilawa/v1/", // dihos sendiri, berfungsi luar talian
    wasmPaths: import.meta.env.BASE_URL + "ort/",
    onProgress: (p) => progress?.(p),
  }).then((t) => {
    modelInfo = t.model;
    return t;
  }).catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

/** Maklumat model yang dimuat (null sebelum dimuat). */
export function getModelInfo(): TilawaModelInfo | null {
  return modelInfo;
}

/** Mula mendengar satu soalan suara. `prepared` mesti dari prepareMicrophone() dalam klik pengguna. */
export async function startListening(
  q: Question,
  prepared: PreparedMicrophone,
  onState: (s: VoiceState) => void,
): Promise<{ stop(): Promise<VoiceState> }> {
  let session: ReturnType<Tilawa["startMemorization"]> | null = null;
  try {
    const t = await getTilawa();
    session = t.startMemorization(passageOf(q), { confirm: { after: "next-word" } });
    let st = initVoiceState(q, Date.now());
    const apply = (e: EngineEvent) => {
      const n = reduce(st, e, q, Date.now());
      if (n !== st) {
        st = n;
        onState(st);
      }
    };
    session.subscribe(apply);
    const mic = await t.listen(session, { prepared });
    const s = session;
    return {
      async stop() {
        try {
          (await mic.stop()).forEach(apply);
        } finally {
          s.dispose();
        }
        return st;
      },
    };
  } catch (e) {
    prepared.release();
    session?.dispose();
    throw e;
  }
}
