import { scoreSurah, scoreVoice } from "../src/scoring";

test.each([[0,true,false,false,3],[1,true,false,false,2],[2,true,false,false,2],[3,true,false,false,1],
           [0,false,false,false,1],[0,true,true,false,2],[3,true,true,false,1],[0,true,false,true,0]])
  ("mistakes=%i completed=%s help=%s skipped=%s → %i", (m,c,h,sk,exp)=> expect(scoreVoice({mistakes:m,completed:c,helpUsed:h,skipped:sk})).toBe(exp));

test("scoreSurah", () => { expect(scoreSurah(true)).toBe(3); expect(scoreSurah(false)).toBe(0); });
