import type { WordState } from "../../voice/reducer";

/** states/hidden: indeks 1-based (sama seperti reducer). Satu-satunya komponen paparan teks al-Quran: fon KFGQPC, RTL, sentiasa atas kad putih. */
export function QuranText({ words, states, hidden, ayahNo, size }: { words: string[]; states?: WordState[]; hidden?: number[]; ayahNo?: number; size?: number }) {
  return (
    <div class="quran" dir="rtl" lang="ar" style={size ? `font-size:${size}px` : undefined}>
      {words.map((w, i) => {
        const st = states?.[i + 1];
        const cls = hidden?.includes(i + 1) ? "sorok" : st === "ok" ? "betul" : st === "wrong" ? "salah" : "";
        return <><span class={`w ${cls}`}>{w}</span>{" "}</>;
      })}
      {ayahNo !== undefined && <span class="noayat">{ayahNo}</span>}
    </div>
  );
}
