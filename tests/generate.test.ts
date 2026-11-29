import { describe, expect, test } from "vitest";
import data from "../public/data/quran.json";
import { Quran } from "../src/data/quran";
import { makeQuestion, randomQuestion, randomSession } from "../src/questions/generate";
import type { Kind } from "../src/questions/types";

const q = new Quran(data.ayahs);
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const allJuz = Array.from({ length: 30 }, (_, i) => i + 1);

describe("generate", () => {
  test("sambung: target = ayat selepas prompt, bukan ayat terakhir surah", () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 500; i++) {
      const x = randomQuestion(q, "sambung", [30], rng);
      if (x.kind !== "sambung") throw new Error();
      expect(q.next(x.prompt)).toBe(x.target);
      expect(x.target.juz).toBe(30);
    }
  });
  test("ayat rawak bersuara ≤ 40 perkataan; lengkap ≥ 5", () => {
    const rng = mulberry32(2);
    const kinds: Kind[] = ["sambung", "lengkapA", "lengkapB", "surah"];
    for (let i = 0; i < 500; i++) {
      const k = kinds[i % 4];
      const x = randomQuestion(q, k, allJuz, rng);
      expect(x.target.w.length).toBeLessThanOrEqual(40);
      if (k === "lengkapA" || k === "lengkapB") expect(x.target.w.length).toBeGreaterThanOrEqual(5);
    }
  });
  test("lengkapA: shown = clamp(round(n/3), 2, 8)", () => {
    const x = makeQuestion(q, "lengkapA", q.get(2, 282)!, [1], mulberry32(3));
    expect(x).toMatchObject({ kind: "lengkapA", shown: 8 });
    const rng = mulberry32(4);
    for (let i = 0; i < 200; i++) {
      const y = randomQuestion(q, "lengkapA", allJuz, rng);
      if (y.kind !== "lengkapA") throw new Error();
      const n = y.target.w.length;
      expect(y.shown).toBe(Math.min(8, Math.max(2, Math.round(n / 3))));
    }
  });
  test("lengkapB: 3 berturut jika n≥8 selain 2; bukan pertama/terakhir", () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 300; i++) {
      const y = randomQuestion(q, "lengkapB", allJuz, rng);
      if (y.kind !== "lengkapB") throw new Error();
      const n = y.target.w.length;
      expect(y.hidden.length).toBe(n >= 8 ? 3 : 2);
      for (let j = 1; j < y.hidden.length; j++) expect(y.hidden[j]).toBe(y.hidden[j - 1] + 1);
      expect(y.hidden[0]).toBeGreaterThanOrEqual(2);
      expect(y.hidden.at(-1)!).toBeLessThanOrEqual(n - 1);
    }
  });
  test("surah: 4 pilihan unik, mengandungi target.s", () => {
    const rng = mulberry32(6);
    for (let i = 0; i < 200; i++) {
      const y = randomQuestion(q, "surah", [29, 30], rng);
      if (y.kind !== "surah") throw new Error();
      expect(new Set(y.options).size).toBe(4);
      expect(y.options).toContain(y.target.s);
    }
  });
  test("surah skop [2] (hanya Al-Baqarah) masih 4 pilihan, yang lain ialah surah 1,3,4", () => {
    const qn = randomQuestion(q, "surah", [2], mulberry32(7));
    if (qn.kind !== "surah") throw new Error();
    expect([...qn.options].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
  });
  test("randomSession: 10 soalan, semua dalam skop, campuran jenis, tiada sasaran berulang", () => {
    const rng = mulberry32(8);
    const s = randomSession(q, [30], rng);
    expect(s.length).toBe(10);
    for (const x of s) expect(x.target.juz).toBe(30);
    expect(new Set(s.map((x) => `${x.target.s}:${x.target.a}`)).size).toBe(10);
    const kinds = new Set<string>();
    for (let i = 0; i < 20; i++) randomSession(q, [30], rng, 10).forEach((x) => kinds.add(x.kind));
    expect(kinds.size).toBe(4);
  });
  test("makeQuestion menerima 2:282 (128 perkataan) untuk set guru", () => {
    const t = q.get(2, 282)!;
    expect(t.w.length).toBeGreaterThan(40);
    const s = makeQuestion(q, "sambung", t, [3], mulberry32(9));
    if (s.kind !== "sambung") throw new Error();
    expect(s.target).toBe(t);
    expect(s.prompt).toBe(q.get(2, 281));
    expect(makeQuestion(q, "surah", t, [3], mulberry32(9)).kind).toBe("surah");
    expect(makeQuestion(q, "lengkapB", t, [3], mulberry32(9)).kind).toBe("lengkapB");
  });
});
