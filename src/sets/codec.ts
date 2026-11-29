import { SURAH } from "../data/surah";
import type { Kind } from "../questions/types";
import type { TeacherSet } from "../storage";

export const MAX_SET_ITEMS = 30;

export class InvalidSetError extends Error {
  constructor(message = "Kod set tidak sah") {
    super(message);
    this.name = "InvalidSetError";
  }
}

const KIND_TO_CODE: Record<Kind, string> = { sambung: "m", lengkapA: "a", lengkapB: "b", surah: "s" };
const CODE_TO_KIND: Record<string, Kind> = { m: "sambung", a: "lengkapA", b: "lengkapB", s: "surah" };

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  writer.write(data as BufferSource).catch(() => {});
  writer.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

function toB64Url(b: Uint8Array): string {
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(code: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(code)) throw new InvalidSetError();
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function encodeSet(t: TeacherSet): Promise<string> {
  if (t.items.length > MAX_SET_ITEMS) throw new InvalidSetError(`Maksimum ${MAX_SET_ITEMS} soalan`);
  const compact = {
    v: 1,
    t: t.title,
    i: t.items.map((it) => {
      const row: (string | number)[] = [KIND_TO_CODE[it.kind], it.s, it.a];
      if (it.hidden && it.hidden.length) row.push(it.hidden.join(","));
      return row;
    }),
  };
  const raw = new TextEncoder().encode(JSON.stringify(compact));
  return toB64Url(await pipe(raw, new CompressionStream("deflate-raw")));
}

const isPosInt = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n > 0;

export async function decodeSet(code: string): Promise<TeacherSet> {
  try {
    const bytes = fromB64Url(code);
    const json = new TextDecoder("utf-8", { fatal: true }).decode(await pipe(bytes, new DecompressionStream("deflate-raw")));
    const o = JSON.parse(json);
    if (!o || o.v !== 1 || typeof o.t !== "string" || !Array.isArray(o.i)) throw new InvalidSetError();
    if (o.i.length > MAX_SET_ITEMS) throw new InvalidSetError();
    const items = o.i.map((row: unknown) => {
      if (!Array.isArray(row)) throw new InvalidSetError();
      const [k, s, a, h] = row;
      const kind = typeof k === "string" && Object.hasOwn(CODE_TO_KIND, k) ? CODE_TO_KIND[k] : undefined;
      if (!kind || !isPosInt(s) || !isPosInt(a) || s > 114 || a > SURAH[s - 1].ayat) throw new InvalidSetError();
      const item: TeacherSet["items"][number] = { kind, s, a };
      if (h !== undefined) {
        if (typeof h !== "string") throw new InvalidSetError();
        const hidden = h.split(",").map((x) => (/^\d+$/.test(x) ? Number(x) : NaN));
        if (!hidden.length || !hidden.every(isPosInt)) throw new InvalidSetError();
        item.hidden = hidden;
      }
      return item;
    });
    return { v: 1, title: o.t, items };
  } catch (e) {
    throw e instanceof InvalidSetError ? e : new InvalidSetError();
  }
}

export async function setLink(t: TeacherSet, base: string): Promise<string> {
  return `${base}#set=${await encodeSet(t)}`;
}

export async function readSetFromHash(hash: string): Promise<TeacherSet | null> {
  const m = /(?:^#?|&)set=([^&]*)/.exec(hash);
  if (!m) return null;
  return decodeSet(m[1]);
}
