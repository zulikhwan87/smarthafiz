import { Fragment } from "preact";
import type { WordState } from "../../voice/reducer";

/**
 * states/hidden/current: indeks 1-based (sama seperti reducer). Satu-satunya komponen paparan teks al-Quran:
 * fon KFGQPC, RTL, sentiasa atas kad putih. Perkataan tersorok (dan belum ok/wrong) dipapar sebagai kotak kosong —
 * teksnya tidak dimasukkan ke DOM supaya jawapan tidak bocor.
 */
export function QuranText({ words, states, hidden, current, ayahNo, size }: {
  words: string[]; states?: WordState[]; hidden?: number[]; current?: number | null; ayahNo?: number; size?: number;
}) {
  return (
    <div class="quran" dir="rtl" lang="ar" style={size ? `font-size:${size}px` : undefined}>
      {words.map((w, i) => {
        const st = states?.[i + 1];
        const now = current === i + 1 ? " semasa" : "";
        if (hidden?.includes(i + 1) && st !== "ok" && st !== "wrong") {
          return <Fragment key={i}><span class={`w sorok${now}`} role="img" aria-label="perkataan tersorok" />{" "}</Fragment>;
        }
        const cls = st === "ok" ? " betul" : st === "wrong" ? " salah" : "";
        return <Fragment key={i}><span class={`w${cls}${now}`}>{w}</span>{" "}</Fragment>;
      })}
      {ayahNo !== undefined && <span class="noayat">{ayahNo}</span>}
    </div>
  );
}
