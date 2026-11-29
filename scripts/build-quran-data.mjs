// Gabung teks paparan QPC dengan bilangan perkataan ref-v2 (Tilawa) -> public/data/quran.json
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { juzOf } from "../src/data/juz.ts";

export function mergeWords(display, ref, overrides) {
  const ayahs = [];
  const mismatches = [];
  for (const r of ref.ayahs) {
    const key = `${r.s}:${r.a}`;
    const w = overrides[key] ?? display[key];
    if (!w || w.length !== r.w.length) mismatches.push(key);
    ayahs.push({ s: r.s, a: r.a, juz: juzOf(r.s, r.a), w: w ?? [] });
  }
  return { ayahs, mismatches };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  const display = read("data/raw/qpc-hafs-words.json");
  const ref = read("node_modules/@tilawa/core/assets/ref-v2.json");
  const overrides = read("data/word-map-overrides.json");
  const { ayahs, mismatches } = mergeWords(display, ref, overrides);
  if (mismatches.length) {
    console.error("mismatch:", mismatches.join(" "));
    process.exit(1);
  }
  fs.writeFileSync("public/data/quran.json", JSON.stringify({ v: 1, ayahs }));
  console.log(`${ayahs.length} ayat, 0 mismatch`);
}
