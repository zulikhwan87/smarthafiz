import data from "../public/data/quran.json";
import { Quran } from "../src/data/quran";
import { setToQuestions } from "../src/sets/toQuestions";
import type { TeacherSet } from "../src/storage";

const q = new Quran(data.ayahs);
const rng = () => 0.5;

test("lengkapB: hidden ditapis (2..n-1, unik, tertib)", () => {
  const n = q.get(2, 255)!.w.length;
  const t: TeacherSet = { v: 1, title: "T", items: [{ kind: "lengkapB", s: 2, a: 255, hidden: [5, 1, 3, 3, n, 0, 4.5] }] };
  const [r] = setToQuestions(q, t, rng);
  expect(r.kind).toBe("lengkapB");
  expect(r.kind === "lengkapB" && r.hidden).toEqual([3, 5]);
});

test("lengkapB: hidden tidak sah → kekal yang dijana", () => {
  const t: TeacherSet = { v: 1, title: "T", items: [{ kind: "lengkapB", s: 2, a: 255, hidden: [1, 999] }] };
  const [r] = setToQuestions(q, t, rng);
  expect(r.kind === "lengkapB" && r.hidden.length).toBeGreaterThan(0);
  expect(r.kind === "lengkapB" && r.hidden.every((i) => i >= 2)).toBe(true);
});

test("item hilang atau gagal dilangkau", () => {
  const t: TeacherSet = {
    v: 1,
    title: "T",
    items: [
      { kind: "surah", s: 1, a: 1 },
      { kind: "surah", s: 999, a: 1 },
      { kind: "sambung", s: 1, a: 1 }, // tiada ayat sebelum → throw
      { kind: "sambung", s: 1, a: 2 },
    ],
  };
  const out = setToQuestions(q, t, rng);
  expect(out.map((x) => x.kind)).toEqual(["surah", "sambung"]);
});

test("pautan berniat jahat: lengkapA/lengkapB pada ayat < 5 perkataan dilangkau", () => {
  expect(q.get(112, 1)!.w.length).toBeLessThan(5);
  expect(q.get(108, 1)!.w.length).toBeLessThan(5);
  const t: TeacherSet = {
    v: 1,
    title: "T",
    items: [
      { kind: "lengkapA", s: 112, a: 1 },
      { kind: "lengkapB", s: 108, a: 1, hidden: [2] },
      { kind: "lengkapA", s: 2, a: 255 },
      { kind: "surah", s: 112, a: 1 },
    ],
  };
  const out = setToQuestions(q, t, rng);
  expect(out.map((x) => [x.kind, x.target.s, x.target.a])).toEqual([["lengkapA", 2, 255], ["surah", 112, 1]]);
});
