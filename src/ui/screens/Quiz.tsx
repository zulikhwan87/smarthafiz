import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { surahName } from "../../data/surah";
import type { Question } from "../../questions/types";
import type { Note } from "../../storage";
import { realEngine, type VoiceEngine } from "../../voice/engine";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import { useApp, type Outcome } from "../context";
import { SurahQuestion } from "./SurahQuestion";
import { VoiceQuestion } from "./VoiceQuestion";

const KIND_LABEL: Record<Question["kind"], string> = {
  sambung: "Sambung ayat", lengkapA: "Lengkapkan ayat (a)", lengkapB: "Lengkapkan ayat (b)", surah: "Tentukan surah",
};

const EXIT_MSG = "Keluar? Kemajuan sesi ini tidak disimpan.";

export function Quiz({ questions, scopeLabel, repeatOf, engine = realEngine }: {
  questions: Question[]; scopeLabel: string; repeatOf?: Note[]; engine?: VoiceEngine;
}) {
  const { navigate, setGuard } = useApp();
  const [idx, setIdx] = useState(0);
  const outcomes = useRef<Outcome[]>([]);
  const q = questions[idx];
  const total = questions.length;

  useLayoutEffect(() => {
    setGuard(EXIT_MSG); // Back semasa kuiz minta pengesahan
    return () => setGuard(null);
  }, []);

  /** Keluar ke Utama tanpa merekod sejarah. */
  const exit = () => {
    if (!window.confirm(EXIT_MSG)) return;
    setGuard(null);
    navigate({ name: "home" });
  };

  const onDone = (stars: number, tag: string | null) => {
    if (outcomes.current.length > idx) return; // sudah direkod
    outcomes.current = [...outcomes.current, { q, stars, tag: stars >= 3 ? null : tag }];
    if (idx + 1 >= total) {
      setGuard(null);
      navigate({ name: "result", outcomes: outcomes.current, scopeLabel, repeatOf });
    }
    else setIdx(idx + 1);
  };

  if (!q) return null;
  return (
    <div class="fon">
      <Deco />
      <Header chip={`${idx + 1} / ${total}`} onExit={exit} />
      <div class="isi" style="flex:0 0 auto;padding-bottom:0">
        <div class="progres"><div style={`width:${Math.round((idx / total) * 100)}%`} /></div>
        <div class="baris">
          <span class="sub" style="font-weight:700">{KIND_LABEL[q.kind]}</span>
          <span class="sub">{q.kind === "surah" ? scopeLabel : surahName(q.target.s)}</span>
        </div>
      </div>
      {q.kind === "surah" ? (
        <SurahQuestion key={idx} q={q} last={idx + 1 === total} onDone={onDone} />
      ) : (
        <VoiceQuestion key={idx} q={q} engine={engine} onDone={onDone} />
      )}
      <div style="height:10px" />
    </div>
  );
}
