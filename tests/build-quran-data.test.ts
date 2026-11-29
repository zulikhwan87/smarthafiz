import { mergeWords } from "../scripts/build-quran-data.mjs";
const ref = { ayahs: [{ s:1,a:1,w:["a","b","c","d"] }, { s:1,a:2,w:["e","f"] }] };
test("bilangan sama → guna teks paparan", () => {
  const r = mergeWords({"1:1":["A","B","C","D"],"1:2":["E","F"]}, ref, {});
  expect(r.mismatches).toEqual([]); expect(r.ayahs[0].w).toEqual(["A","B","C","D"]); expect(r.ayahs[0].juz).toBe(1);
});
test("bilangan berbeza tanpa override → dilaporkan", () => {
  expect(mergeWords({"1:1":["A","B","C"],"1:2":["E","F"]}, ref, {}).mismatches).toEqual(["1:1"]);
});
test("override membetulkan", () => {
  const r = mergeWords({"1:1":["A","B","C"],"1:2":["E","F"]}, ref, {"1:1":["A","B","C","D"]});
  expect(r.mismatches).toEqual([]);
});
