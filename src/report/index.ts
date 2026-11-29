import type { TilawaModelInfo } from "@tilawa/core/web";
import { surahName } from "../data/surah";
import type { Question } from "../questions/types";
import type { VoiceState } from "../voice/reducer";

const KIND: Record<Question["kind"], string> = {
  sambung: "Sambung ayat", lengkapA: "Lengkapkan ayat (a)", lengkapB: "Lengkapkan ayat (b)", surah: "Tentukan surah",
};
const ERR: Record<string, string> = {
  wrong_word: "Perkataan salah", omitted_word: "Perkataan tertinggal", added_word: "Perkataan tambahan", skipped_passage: "Bahagian terlangkau",
};

/** Teks BM ringkas untuk guru/pembangun bila murid yakin bacaannya betul tetapi app menandakan salah. */
export function buildReport(q: Question, s: VoiceState, model: TilawaModelInfo | null, ua: string): string {
  const errs = s.mistakes.length
    ? s.mistakes.map((m) => `- ${ERR[m.errorClass] ?? m.errorClass} — perkataan ke-${m.word}`)
    : ["- Tiada kesilapan dikesan"];
  const m = model ? `${model.id}${model.version ? ` ${model.version}` : ""} (tier ${model.tier ?? "?"}, ${model.backend})` : "tidak diketahui";
  return [
    "SmartHafiz — laporan: saya baca betul",
    `Ayat: ${surahName(q.target.s)} : ${q.target.a}`,
    `Jenis soalan: ${KIND[q.kind]}`,
    "Dikesan oleh app:",
    ...errs,
    `Model: ${m}`,
    `Peranti: ${ua}`,
  ].join("\n");
}
