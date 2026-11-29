import { useState } from "preact/hooks";
import type { Quran } from "../../data/quran";
import { SURAH, surahName } from "../../data/surah";
import { makeQuestion } from "../../questions/generate";
import type { Kind } from "../../questions/types";
import { MAX_SET_ITEMS } from "../../sets/codec";
import type { TeacherSet } from "../../storage";
import { Card } from "./Card";
import { QuranText } from "./QuranText";

type Item = TeacherSet["items"][number];

export const KIND_LABEL: Record<Kind, string> = {
  sambung: "Sambung ayat",
  lengkapA: "Lengkapkan (a)",
  lengkapB: "Lengkapkan (b)",
  surah: "Tentukan surah",
};
const KIND_TAG: Record<Kind, string> = { sambung: "h", lengkapA: "k", lengkapB: "k", surah: "m" };
const KINDS = Object.keys(KIND_LABEL) as Kind[];
const MIN_WORDS = 5;
export const MAX_TITLE = 60;

export function SetEditor({ value, onChange, quran }: { value: TeacherSet; onChange: (t: TeacherSet) => void; quran: Quran | null }) {
  const [kind, setKind] = useState<Kind>("sambung");
  const [s, setS] = useState(1);
  const [a, setA] = useState(2);
  const [override, setOverride] = useState<{ key: string; list: number[] } | null>(null);

  const firstAyah = kind === "sambung" ? 2 : 1;
  const total = SURAH[s - 1].ayat;
  const ayahs = Array.from({ length: total - firstAyah + 1 }, (_, i) => firstAyah + i);
  const target = quran?.get(s, a);
  const n = target?.w.length ?? 0;
  const tooShort = !!target && (kind === "lengkapA" || kind === "lengkapB") && n < MIN_WORDS;
  const full = value.items.length >= MAX_SET_ITEMS;

  const changeKind = (k: Kind) => {
    setKind(k);
    if (k === "sambung" && a < 2) setA(2);
  };
  const changeSurah = (ns: number) => {
    setS(ns);
    const min = kind === "sambung" ? 2 : 1;
    setA(Math.min(Math.max(a, min), SURAH[ns - 1].ayat));
  };

  const key = `${s}:${a}`;
  const defaultHidden = (): number[] => {
    if (!quran || !target || tooShort) return [];
    const q = makeQuestion(quran, "lengkapB", target, [], () => 0);
    if (q.kind !== "lengkapB" || !q.hidden.length) return [];
    // lalai: sorok di tengah ayat (permulaan sah 2 .. n-len)
    const len = q.hidden.length;
    const start = Math.min(Math.max(2, Math.floor((n - len) / 2) + 1), n - len);
    return Array.from({ length: len }, (_, i) => start + i);
  };
  const hidden = kind === "lengkapB" ? (override?.key === key ? override.list : defaultHidden()) : [];

  const toggle = (i: number) => {
    if (i < 2 || i > n - 1) return;
    const next = hidden.includes(i) ? hidden.filter((x) => x !== i) : [...hidden, i].sort((x, y) => x - y);
    if (!next.length) return;
    setOverride({ key, list: next });
  };

  const add = () => {
    if (!target || tooShort || full) return;
    const item: Item = { kind, s, a };
    if (kind === "lengkapB") item.hidden = hidden;
    onChange({ ...value, items: [...value.items, item] });
  };
  const move = (i: number, d: number) => {
    const items = [...value.items];
    [items[i], items[i + d]] = [items[i + d], items[i]];
    onChange({ ...value, items });
  };
  const remove = (i: number) => onChange({ ...value, items: value.items.filter((_, j) => j !== i) });

  const shown = kind === "lengkapA" && quran && target && !tooShort ? (() => {
    const q = makeQuestion(quran, "lengkapA", target, [], () => 0);
    return q.kind === "lengkapA" ? q.shown : 0;
  })() : 0;
  const prompt = kind === "sambung" ? quran?.get(s, a - 1) : undefined;

  return (
    <>
      <input
        class="medan-teks"
        aria-label="Tajuk set"
        placeholder="Tajuk set"
        maxLength={MAX_TITLE}
        value={value.title}
        onInput={(e) => onChange({ ...value, title: (e.currentTarget as HTMLInputElement).value })}
      />
      <Card>
        <div class="senarai">
          {value.items.length === 0 && <div class="sub-gelap">Belum ada soalan.</div>}
          {value.items.map((it, i) => (
            <div class="item" key={i}>
              <span>{i + 1} · {surahName(it.s)} : {it.a}</span>
              <span class="alat">
                <span class={`tag ${KIND_TAG[it.kind]}`}>{KIND_LABEL[it.kind]}</span>
                <button class="ikon-btn" aria-label={`Naikkan soalan ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>▲</button>
                <button class="ikon-btn" aria-label={`Turunkan soalan ${i + 1}`} disabled={i === value.items.length - 1} onClick={() => move(i, 1)}>▼</button>
                <button class="ikon-btn" aria-label={`Padam soalan ${i + 1}`} onClick={() => remove(i)}>✕</button>
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="+ Tambah soalan">
        <div class="senarai">
          <label class="medan"><span>Jenis</span>
            <select aria-label="Jenis" value={kind} onChange={(e) => changeKind((e.currentTarget as HTMLSelectElement).value as Kind)}>
              {KINDS.map((k) => <option value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </label>
          <label class="medan"><span>Surah</span>
            <select aria-label="Surah" disabled={!quran} value={s} onChange={(e) => changeSurah(Number((e.currentTarget as HTMLSelectElement).value))}>
              {SURAH.map((x) => <option value={x.no}>{x.no}. {x.rumi}</option>)}
            </select>
          </label>
          <label class="medan"><span>Ayat</span>
            <select aria-label="Ayat" value={a} onChange={(e) => setA(Number((e.currentTarget as HTMLSelectElement).value))}>
              {ayahs.map((x) => <option value={x}>{x}</option>)}
            </select>
          </label>
        </div>
        {prompt && <div class="pratonton"><div class="label-kecil">Ayat sebelum</div><QuranText words={prompt.w} size={20} /></div>}
        {target && kind === "lengkapB" && !tooShort && (
          <div class="pratonton">
            <div class="label-kecil">Ketik perkataan untuk sorok / tunjuk</div>
            <div class="quran" dir="rtl" lang="ar" style="font-size:20px">
              {target.w.map((w, i) => (
                <button
                  key={i}
                  class={`w kata${hidden.includes(i + 1) ? " sorok-guru" : ""}`}
                  aria-label={`Perkataan ${i + 1}`}
                  aria-pressed={hidden.includes(i + 1)}
                  disabled={i === 0 || i === n - 1}
                  onClick={() => toggle(i + 1)}
                >{w}</button>
              ))}
            </div>
          </div>
        )}
        {target && kind !== "lengkapB" && !tooShort && (
          <div class="pratonton">
            <QuranText
              words={target.w}
              size={20}
              hidden={kind === "sambung" ? undefined : kind === "lengkapA" ? target.w.map((_, i) => i + 1).filter((i) => i > shown) : undefined}
            />
          </div>
        )}
        {tooShort && <p class="ralat">Ayat ini terlalu pendek untuk Lengkapkan (minimum {MIN_WORDS} perkataan).</p>}
        {full && <p class="ralat">Maksimum {MAX_SET_ITEMS} soalan</p>}
        <button class="btn hijau penuh" style="margin-top:10px" disabled={!target || tooShort || full} onClick={add}>
          Tambah ke set
        </button>
      </Card>
    </>
  );
}
