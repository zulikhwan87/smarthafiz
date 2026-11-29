import type { EngineEvent } from "@tilawa/core";
import type { Question } from "../questions/types";

export type WordState = "pending" | "ok" | "wrong";
export type Mistake = { word: number; errorClass: string; expected?: string; id?: string };
export type VoiceState = {
  /** indeks 1..n; [0] tidak digunakan */
  words: WordState[];
  /** perkataan tertinggi yang telah dicapai (dibaca), atau null */
  current: number | null;
  mistakes: Mistake[];
  lastProgressMs: number;
  done: boolean;
};

const COUNTED = new Set(["wrong_word", "omitted_word", "added_word", "skipped_passage"]);
const STALL_MS = 8000;

export function passageOf(q: Question): { surah: number; fromAyah: number; toAyah: number } {
  return { surah: q.target.s, fromAyah: q.target.a, toAyah: q.target.a };
}

const ignoredUpTo = (q: Question): number => (q.kind === "lengkapA" ? q.shown : 0);

export function initVoiceState(q: Question, nowMs: number): VoiceState {
  const n = q.target.w.length;
  return {
    words: Array.from({ length: n + 1 }, () => "pending" as WordState),
    current: null,
    mistakes: [],
    lastProgressMs: nowMs,
    done: false,
  };
}

function finish(s: VoiceState): VoiceState {
  const n = s.words.length - 1;
  return { ...s, done: n > 0 && s.words[n] !== "pending" };
}

export function reduce(s: VoiceState, e: EngineEvent, q: Question, nowMs: number): VoiceState {
  const { s: surah, a: ayah } = q.target;
  const skip = ignoredUpTo(q);
  const n = s.words.length - 1;

  if (e.type === "position") {
    const top = e.observed?.[0];
    if (e.state !== "locked" || !top || top.word.surah !== surah || top.word.ayah !== ayah) return s;
    const reached = Math.min(top.word.word, n);
    const words = s.words.slice();
    for (let i = skip + 1; i <= reached; i++) if (words[i] !== "wrong") words[i] = "ok";
    const advanced = reached > (s.current ?? 0);
    return finish({
      ...s,
      words,
      current: advanced ? reached : s.current,
      lastProgressMs: advanced ? nowMs : s.lastProgressMs,
    });
  }

  if (e.type === "checker") {
    const L = e.location;
    if (L.surah !== surah || L.ayah !== ayah || L.word <= skip || L.word < 1 || L.word > n) return s;
    if (!COUNTED.has(e.errorClass)) return s;
    if (e.state === "confirmed") {
      if (s.mistakes.some((m) => m.id === e.id)) return s;
      const words = s.words.slice();
      words[L.word] = "wrong";
      return finish({
        ...s,
        words,
        mistakes: [...s.mistakes, { word: L.word, errorClass: e.errorClass, expected: e.expected, id: e.id }],
      });
    }
    if (e.state === "resolved") {
      const gone = s.mistakes.find((m) => m.id === e.id);
      if (!gone) return s;
      const mistakes = s.mistakes.filter((m) => m.id !== e.id);
      const words = s.words.slice();
      if (!mistakes.some((m) => m.word === gone.word)) {
        words[gone.word] = s.current !== null && gone.word <= s.current ? "ok" : "pending";
      }
      return finish({ ...s, words, mistakes });
    }
  }
  return s;
}

export function isStalled(s: VoiceState, nowMs: number): boolean {
  return !s.done && nowMs - s.lastProgressMs >= STALL_MS;
}
