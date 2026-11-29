import type { EngineEvent } from "@tilawa/core";
import { initVoiceState, isStalled, passageOf, reduce } from "../src/voice/reducer";
import type { Question } from "../src/questions/types";

const ayah = { s: 55, a: 13, juz: 27, w: ["a", "b", "c", "d", "e"] } as any;
const qB: Question = { kind: "lengkapB", target: ayah, hidden: [2] };
const qA: Question = { kind: "lengkapA", target: ayah, shown: 2 };

const pos = (surah: number, a: number, word: number, state = "locked"): EngineEvent =>
  ({ type: "position", v: 1, timeMs: 0, referenceVersion: "x", expected: null, state,
     observed: [{ word: { surah, ayah: a, word }, confidence: 1 }] }) as any;
const chk = (id: string, state: string, word: number, errorClass = "wrong_word", a = 13): EngineEvent =>
  ({ type: "checker", v: 1, id, timeMs: 0, state, errorClass, location: { surah: 55, ayah: a, word }, expected: "x", confidence: 1 }) as any;

test("passageOf", () => expect(passageOf(qB)).toEqual({ surah: 55, fromAyah: 13, toAyah: 13 }));

test("position locked pada sasaran menanda 1..word sebagai ok", () => {
  const s = reduce(initVoiceState(qB, 0), pos(55, 13, 3), qB, 100);
  expect(s.words.slice(1)).toEqual(["ok", "ok", "ok", "pending", "pending"]);
  expect(s.current).toBe(3);
  expect(s.lastProgressMs).toBe(100);
});

test("position bukan locked atau pada lokasi lain diabaikan", () => {
  const s0 = initVoiceState(qB, 0);
  expect(reduce(s0, pos(55, 16, 3), qB, 1)).toBe(s0);
  expect(reduce(s0, pos(55, 13, 3, "ambiguous"), qB, 1)).toBe(s0);
});

test("checker confirmed → wrong + dikira; resolved → kembali ok + dibuang; suspected/uncertain → tiada kesan", () => {
  let s = reduce(initVoiceState(qB, 0), pos(55, 13, 3), qB, 1);
  s = reduce(s, chk("e1", "suspected", 2), qB, 2);
  s = reduce(s, chk("e1", "uncertain", 2), qB, 2);
  expect(s.mistakes).toEqual([]);
  s = reduce(s, chk("e1", "confirmed", 2), qB, 3);
  expect(s.words[2]).toBe("wrong");
  expect(s.mistakes).toHaveLength(1);
  s = reduce(s, pos(55, 13, 3), qB, 4);
  expect(s.words[2]).toBe("wrong");
  s = reduce(s, chk("e1", "resolved", 2), qB, 5);
  expect(s.words[2]).toBe("ok");
  expect(s.mistakes).toEqual([]);
});

test("resolved pada perkataan belum dibaca → pending", () => {
  let s = reduce(initVoiceState(qB, 0), chk("e2", "confirmed", 5, "omitted_word"), qB, 1);
  expect(s.words[5]).toBe("wrong");
  s = reduce(s, chk("e2", "resolved", 5, "omitted_word"), qB, 2);
  expect(s.words[5]).toBe("pending");
});

test("lengkapA: kesilapan pada perkataan ≤ shown diabaikan dan perkataan itu tidak ditanda", () => {
  let s = reduce(initVoiceState(qA, 0), chk("e", "confirmed", 2), qA, 1);
  expect(s.mistakes).toEqual([]);
  s = reduce(s, pos(55, 13, 4), qA, 2);
  expect(s.words.slice(1)).toEqual(["pending", "pending", "ok", "ok", "pending"]);
});

test("done = true bila perkataan terakhir ok", () => {
  const s = reduce(initVoiceState(qB, 0), pos(55, 13, 5), qB, 1);
  expect(s.done).toBe(true);
});

test("isStalled selepas 8000 ms tanpa kemajuan, bukan sebelum", () => {
  const s = initVoiceState(qB, 1000);
  expect(isStalled(s, 8999)).toBe(false);
  expect(isStalled(s, 9000)).toBe(true);
  expect(isStalled(reduce(s, pos(55, 13, 5), qB, 1500), 99999)).toBe(false);
});

test("kelas sebutan (short_vowel) tidak dikira", () => {
  const s0 = initVoiceState(qB, 0);
  expect(reduce(s0, chk("p", "confirmed", 2, "short_vowel"), qB, 1).mistakes).toEqual([]);
});

test("checker confirmed pada ayat lain atau indeks luar julat diabaikan", () => {
  const s0 = initVoiceState(qB, 0);
  expect(reduce(s0, chk("x1", "confirmed", 2, "wrong_word", 16), qB, 1)).toBe(s0);
  expect(reduce(s0, chk("x2", "confirmed", 99), qB, 1)).toBe(s0);
  expect(reduce(s0, chk("x3", "confirmed", 0), qB, 1)).toBe(s0);
});

test("dua kesilapan (id berbeza) pada perkataan sama kekal wrong sehingga kedua-duanya resolved", () => {
  let s = reduce(initVoiceState(qB, 0), pos(55, 13, 3), qB, 1);
  s = reduce(s, chk("m1", "confirmed", 2), qB, 2);
  s = reduce(s, chk("m2", "confirmed", 2, "added_word"), qB, 3);
  expect(s.mistakes).toHaveLength(2);
  s = reduce(s, chk("m1", "resolved", 2), qB, 4);
  expect(s.words[2]).toBe("wrong");
  expect(s.mistakes).toHaveLength(1);
  s = reduce(s, chk("m2", "resolved", 2, "added_word"), qB, 5);
  expect(s.words[2]).toBe("ok");
  expect(s.mistakes).toEqual([]);
});

test("confirmed id berulang dikira sekali", () => {
  let s = reduce(initVoiceState(qB, 0), chk("d", "confirmed", 2), qB, 1);
  s = reduce(s, chk("d", "confirmed", 2), qB, 2);
  expect(s.mistakes).toHaveLength(1);
});

test("resolved dengan id tidak dikenali tidak berbuat apa-apa", () => {
  let s = reduce(initVoiceState(qB, 0), chk("k", "confirmed", 2), qB, 1);
  const after = reduce(s, chk("unknown", "resolved", 2), qB, 2);
  expect(after).toBe(s);
});
