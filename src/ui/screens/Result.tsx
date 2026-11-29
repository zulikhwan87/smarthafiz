import { useEffect, useRef, useState } from "preact/hooks";
import { surahName } from "../../data/surah";
import { store, type Note } from "../../storage";
import { BottomNav } from "../components/BottomNav";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import { SpeechBubble } from "../components/SpeechBubble";
import { useApp, type Outcome } from "../context";
import { Stars } from "./VoiceQuestion";

const noteOf = (o: Outcome): Note => ({ s: o.q.target.s, a: o.q.target.a, kind: o.q.kind });
const same = (n: Note, o: Outcome) => n.s === o.q.target.s && n.a === o.q.target.a && n.kind === o.q.kind;

export function Result({ outcomes, scopeLabel, repeatOf }: { name?: "result"; outcomes: Outcome[]; scopeLabel: string; repeatOf?: Note[] }) {
  const { navigate, toast } = useApp();
  const [saved, setSaved] = useState(false);
  const recorded = useRef(false);
  const stars = outcomes.reduce((a, o) => a + o.stars, 0);
  const max = 3 * outcomes.length;
  const weak = outcomes.filter((o) => o.stars < 3);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    store.addHistory({ at: new Date().toISOString(), scope: scopeLabel, stars, max });
    if (repeatOf?.length) {
      store.applyRepeatResults(
        repeatOf.map((note) => ({ note, stars: outcomes.find((o) => same(note, o))?.stars ?? 0 })),
      );
    }
  }, []);

  const save = () => {
    store.addNotes(weak.map(noteOf));
    setSaved(true);
    toast("Disimpan ke Catatan");
  };

  const ratio = max ? stars / max : 0;
  return (
    <div class="fon">
      <Deco />
      <Header chip="Selesai" />
      <div class="isi">
        <SpeechBubble>{ratio >= 0.8 ? "MasyaAllah! 🎉" : ratio >= 0.5 ? "Bagus! Teruskan 💪" : "Jangan putus asa! 💪"}</SpeechBubble>
        <Stars n={Math.round(ratio * 3)} size={46} />
        <p class="sub" style="text-align:center;font-size:16px;font-weight:700">{stars} / {max} bintang · {scopeLabel}</p>
        {weak.length > 0 ? (
          <>
            <Card title="Perlu murajaah">
              <div class="senarai">
                {weak.map((o, i) => (
                  <div class="item" key={i}>
                    <span>{surahName(o.q.target.s)} : {o.q.target.a}</span>
                    <span class={`tag ${o.q.kind === "surah" ? "k" : "m"}`}>{o.tag ?? "Ulang"}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Button full disabled={saved} onClick={save}>{saved ? "✅ Disimpan" : "📝 Simpan ke Catatan"}</Button>
          </>
        ) : (
          <Card><b>Semua jawapan sempurna! 🌟</b></Card>
        )}
        <Button variant="garis" full onClick={() => navigate({ name: "home" })}>Sesi baharu</Button>
        <div class="pengisi" />
      </div>
      <BottomNav active="home" />
    </div>
  );
}
