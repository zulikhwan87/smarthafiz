import type { Ayah, Quran } from "../data/quran";
import { SURAH } from "../data/surah";
import type { Kind, Question, Rng } from "./types";

export type { Kind, Question, Rng } from "./types";

const MAX_VOICE_WORDS = 40;
export const MIN_LENGKAP_WORDS = 5;
const KINDS: Kind[] = ["sambung", "lengkapA", "lengkapB", "surah"];

const key = (x: Ayah) => `${x.s}:${x.a}`;
const pick = <T>(arr: T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Teks ayat ternormal: buang tanda waqaf (U+06D6–U+06DE, U+06E9) dan rapatkan ruang. */
export const normText = (w: string[]) => w.join(" ").replace(/[\u06D6-\u06DE\u06E9]/g, "").replace(/\s+/g, " ").trim();

const textIndex = new WeakMap<Quran, Map<string, Set<number>>>();
/** Surah-surah yang mengandungi ayat dengan teks (ternormal) yang sama seperti `x`. */
function surahsWithText(q: Quran, x: Ayah): Set<number> {
  let idx = textIndex.get(q);
  if (!idx) {
    idx = new Map();
    for (const y of q.ayahs) {
      const k = normText(y.w);
      let set = idx.get(k);
      if (!set) idx.set(k, (set = new Set()));
      set.add(y.s);
    }
    textIndex.set(q, idx);
  }
  return idx.get(normText(x.w)) ?? new Set([x.s]);
}
/** Ayat yang teksnya juga wujud dalam surah lain — jawapan "Tentukan surah" menjadi kabur. */
const ambiguousSurah = (q: Quran, x: Ayah) => surahsWithText(q, x).size > 1;

function surahOptions(q: Quran, target: Ayah, scope: number[], rng: Rng): number[] {
  // surah lain yang mengandungi ayat sama tidak boleh menjadi pilihan "salah"
  const banned = surahsWithText(q, target);
  const inScope = [...new Set(q.inJuz(scope).map((x) => x.s))].filter((s) => !banned.has(s));
  const wrong = shuffle(inScope, rng).slice(0, 3);
  if (wrong.length < 3) {
    const taken = new Set([target.s, ...wrong]);
    const rest = SURAH.map((x) => x.no)
      .filter((n) => !taken.has(n) && !banned.has(n) && !inScope.includes(n))
      .sort((a, b) => Math.abs(a - target.s) - Math.abs(b - target.s) || a - b);
    wrong.push(...rest.slice(0, 3 - wrong.length));
  }
  return shuffle([target.s, ...wrong], rng);
}

/** Set guru: ayat dipilih guru, tiada had perkataan. */
export function makeQuestion(q: Quran, kind: Kind, target: Ayah, scope: number[], rng: Rng): Question {
  const n = target.w.length;
  switch (kind) {
    case "sambung": {
      const prompt = q.get(target.s, target.a - 1);
      if (!prompt) throw new Error(`ayat ${key(target)} tiada ayat sebelumnya untuk sambung`);
      return { kind, prompt, target };
    }
    case "lengkapA":
      return { kind, target, shown: Math.min(8, Math.max(2, Math.round(n / 3))) };
    case "lengkapB": {
      const len = Math.max(0, Math.min(n >= 8 ? 3 : 2, n - 2));
      // indeks 1-based; permulaan sah: 2 .. n-len
      const start = len ? 2 + Math.floor(rng() * (n - len - 1)) : 0;
      return { kind, target, hidden: Array.from({ length: len }, (_, i) => start + i) };
    }
    case "surah":
      return { kind, target, options: surahOptions(q, target, scope, rng) };
  }
}

/** Calon sasaran rawak bersuara bagi satu jenis soalan dalam skop. */
function candidates(q: Quran, kind: Kind, scope: number[]): Ayah[] {
  const base = q.inJuz(scope).filter((x) => x.w.length <= MAX_VOICE_WORDS);
  switch (kind) {
    case "sambung": {
      const inScope = new Set(base.map(key));
      return base.filter((x) => x.a > 1 && inScope.has(`${x.s}:${x.a - 1}`));
    }
    case "lengkapA":
    case "lengkapB":
      return base.filter((x) => x.w.length >= MIN_LENGKAP_WORDS);
    case "surah":
      return base.filter((x) => !ambiguousSurah(q, x));
  }
}

function generate(q: Quran, kind: Kind, scope: number[], rng: Rng, used: Set<string>): Question {
  let pool = candidates(q, kind, scope).filter((x) => !used.has(key(x)));
  if (!pool.length) pool = candidates(q, kind, scope);
  if (!pool.length) throw new Error(`tiada ayat sesuai untuk ${kind} dalam skop`);
  return makeQuestion(q, kind, pick(pool, rng), scope, rng);
}

export function randomQuestion(q: Quran, kind: Kind, scope: number[], rng: Rng): Question {
  return generate(q, kind, scope, rng, new Set());
}

export function randomSession(q: Quran, scope: number[], rng: Rng, count = 10): Question[] {
  const used = new Set<string>();
  const out: Question[] = [];
  for (let i = 0; i < count; i++) {
    const item = generate(q, pick(KINDS, rng), scope, rng, used);
    used.add(key(item.target));
    out.push(item);
  }
  return out;
}
