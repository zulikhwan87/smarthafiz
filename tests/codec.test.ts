// @vitest-environment node
import { expect, test } from "vitest";
import { MAX_SET_ITEMS, decodeSet, encodeSet, InvalidSetError, readSetFromHash, setLink } from "../src/sets/codec";
import type { TeacherSet } from "../src/storage";

const kinds = ["sambung", "lengkapA", "lengkapB", "surah"] as const;
function mk(n: number, title = "Set Ujian Ustaz — اختبار"): TeacherSet {
  return {
    v: 1,
    title,
    items: Array.from({ length: n }, (_, i) => {
      const kind = kinds[i % 4];
      const it: TeacherSet["items"][number] = { kind, s: 2 + (i % 100), a: 1 + (i % 2) };
      if (kind === "lengkapB") it.hidden = [1, 3];
      return it;
    }),
  };
}

test("round-trip set 30 soalan", async () => {
  const t = mk(30);
  expect(await decodeSet(await encodeSet(t))).toEqual(t);
});

test("encodeSet menolak > 30 soalan", async () => {
  expect(MAX_SET_ITEMS).toBe(30);
  await expect(encodeSet(mk(31))).rejects.toThrow(InvalidSetError);
});

test("pautan untuk 30 soalan ≤ 1200 aksara (muat satu QR)", async () => {
  const link = await setLink(mk(30), "https://example.com/app/");
  expect(link.length).toBeLessThanOrEqual(1200);
  expect(link).toContain("#set=");
});

test.each(["", "abc", "%%%", "<separuh kod sah>"])("decodeSet(%s) → InvalidSetError", async (c) => {
  let code = c;
  if (c.startsWith("<")) {
    const full = await encodeSet(mk(10));
    code = full.slice(0, Math.floor(full.length / 2));
  }
  await expect(decodeSet(code)).rejects.toBeInstanceOf(InvalidSetError);
});

test("item dengan surah/ayat tidak wujud (115:1, 1:8) → InvalidSetError", async () => {
  for (const [s, a] of [[115, 1], [1, 8]]) {
    const bad: TeacherSet = { v: 1, title: "x", items: [{ kind: "sambung", s, a }] };
    await expect(decodeSet(await encodeSet(bad))).rejects.toBeInstanceOf(InvalidSetError);
  }
});

test("readSetFromHash tanpa #set= → null", async () => {
  expect(await readSetFromHash("")).toBeNull();
  expect(await readSetFromHash("#lain=1")).toBeNull();
  const t = mk(3);
  expect(await readSetFromHash("#set=" + (await encodeSet(t)))).toEqual(t);
  await expect(readSetFromHash("#set=abc")).rejects.toBeInstanceOf(InvalidSetError);
});
