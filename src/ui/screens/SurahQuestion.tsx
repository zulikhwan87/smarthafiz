import { useState } from "preact/hooks";
import { surahName } from "../../data/surah";
import type { Question } from "../../questions/types";
import { scoreSurah } from "../../scoring";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { QuranText } from "../components/QuranText";

type SurahQ = Extract<Question, { kind: "surah" }>;

export function SurahQuestion({ q, last, onDone }: { q: SurahQ; last?: boolean; onDone: (stars: number, tag: string | null) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const answer = q.target.s;
  const correct = picked === answer;
  const answerText = `Surah ${surahName(answer)}, ayat ${q.target.a}`;

  return (
    <div class="isi dua">
      <div class="lajur lebar">
        <Card>
          <div class="label-kecil">AYAT INI DARIPADA SURAH APA?</div>
          <QuranText words={q.target.w} />
        </Card>
      </div>
      <div class="lajur kawalan">
        <div class="pilihan">
          {q.options.map((s) => {
            const cls = picked === null ? "" : s === answer ? "betul" : s === picked ? "salah" : "";
            return (
              <button key={s} class={`btn ${cls}`} disabled={picked !== null} onClick={() => setPicked(s)}>
                {surahName(s)}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <Card>
              <span role="status">{correct ? `✅ Betul! ${answerText}` : `❌ Belum tepat. Jawapan: ${answerText}`}</span>
            </Card>
            <Button full onClick={() => onDone(scoreSurah(correct), correct ? null : "Surah salah")}>
              {last ? "Lihat keputusan →" : "Seterusnya →"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
