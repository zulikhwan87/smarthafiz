import { SURAH, surahName } from "../src/data/surah";
test("114 surah, jumlah ayat 6236", () => {
  expect(SURAH.length).toBe(114);
  expect(SURAH.reduce((n,x)=>n+x.ayat,0)).toBe(6236);
});
test("nama rumi", () => { expect(surahName(1)).toBe("Al-Fatihah"); expect(surahName(112)).toBe("Al-Ikhlas"); expect(surahName(91)).toBe("Asy-Syams"); expect(surahName(114)).toBe("An-Nas"); });
