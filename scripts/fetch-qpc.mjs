// Muat turun teks QPC Hafs (perkataan demi perkataan) dari quran.com API v4.
// Guna: node scripts/fetch-qpc.mjs  -> data/raw/qpc-hafs-words.json
import fs from "node:fs";

const OUT = "data/raw/qpc-hafs-words.json";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {};
for (let n = 1; n <= 114; n++) {
  const url = `https://api.quran.com/api/v4/verses/by_chapter/${n}?words=true&word_fields=text_qpc_hafs&per_page=300`;
  let j;
  for (let t = 0; t < 5; t++) {
    const r = await fetch(url);
    if (r.ok) { j = await r.json(); break; }
    await sleep(2000 * (t + 1));
  }
  if (!j) throw new Error("gagal surah " + n);
  for (const v of j.verses) {
    out[v.verse_key] = v.words.filter((w) => w.char_type_name !== "end").map((w) => w.text_qpc_hafs);
  }
  console.log("surah", n, j.verses.length);
  await sleep(300);
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(Object.keys(out).length, "ayat ->", OUT);
