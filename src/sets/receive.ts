import { store } from "../storage";
import { InvalidSetError, readSetFromHash } from "./codec";

/** ok bila set diterima, ok:false bila pautan rosak, null bila tiada pautan set dalam hash. */
export type ReceiveResult = { ok: true; title: string } | { ok: false } | null;

const clearHash = () => history.replaceState(history.state, "", location.pathname + location.search);

/** Terima set guru daripada `location.hash` (#set=…): simpan, buang hash. Dipanggil semasa mula dan pada hashchange. */
export async function receiveSetFromHash(): Promise<ReceiveResult> {
  const hash = location.hash.trim();
  try {
    const t = await readSetFromHash(hash);
    if (!t) return null;
    store.saveSet(t);
    clearHash();
    return { ok: true, title: t.title };
  } catch (e) {
    if (e instanceof InvalidSetError) {
      clearHash();
      return { ok: false };
    }
    throw e;
  }
}
