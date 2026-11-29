import type { Ayah, Quran } from "../data/quran";
import { SURAH } from "../data/surah";
import type { Kind, Question, Rng } from "./types";

export type { Kind, Question, Rng } from "./types";

const MAX_VOICE_WORDS = 40;
const MIN_LENGKAP_WORDS = 5;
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

function surahOptions(q: Quran, target: Ayah, scope: number[], rng: Rng): number[] {
  const inScope = [...new Set(q.inJuz(scope).map((x) => x.s))].filter((s) => s !== target.s);
  const wrong = shuffle(inScope, rng).slice(0, 3);
  if (wrong.length < 3) {
    const taken = new Set([target.s, ...wrong]);
    const rest = SURAH.map((x) => x.no)
      .filter((n) => !taken.has(n) && !inScope.includes(n))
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
    default:
      return base;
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
