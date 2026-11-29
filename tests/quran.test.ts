import data from "../public/data/quran.json";
import { Quran } from "../src/data/quran";
const q = new Quran(data.ayahs);
test("6236 ayat", () => expect(q.ayahs.length).toBe(6236));
test("next tidak melintas surah", () => { expect(q.next(q.get(1,7)!)).toBeUndefined(); expect(q.next(q.get(85,1)!)!.a).toBe(2); });
test("inJuz([30]) bermula 78:1 berakhir 114:6", () => { const j = q.inJuz([30]); expect([j[0].s,j[0].a]).toEqual([78,1]); expect(j.at(-1)!.s).toBe(114); });
test("tanda waqaf wujud dalam teks paparan (2:2)", () => expect(q.get(2,2)!.w.join(" ")).toMatch(/[ۖۗۚۛۙۘ]/));
