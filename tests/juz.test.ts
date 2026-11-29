import { JUZ_START, juzOf } from "../src/data/juz";
test("30 permulaan juz", () => expect(JUZ_START.length).toBe(30));
test.each([[1,1,1],[2,141,1],[2,142,2],[2,253,3],[11,5,11],[11,6,12],[18,74,15],[18,75,16],[67,1,29],[77,50,29],[78,1,30],[114,6,30]])
  ("juzOf(%i,%i) = %i", (s,a,j) => expect(juzOf(s,a)).toBe(j));
