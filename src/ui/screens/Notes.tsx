import { useState } from "preact/hooks";
import { loadQuran } from "../../data/quran";
import { surahName } from "../../data/surah";
import { makeQuestion } from "../../questions/generate";
import type { Kind, Question } from "../../questions/types";
import { store, type Note } from "../../storage";
import { BottomNav } from "../components/BottomNav";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import { useApp } from "../context";

/** Had soalan setiap ulangan; catatan tertua diambil dahulu. */
const MAX_REPEAT = 10;
const KIND_LABEL: Record<Kind, string> = { sambung: "Sambung", lengkapA: "Lengkap (a)", lengkapB: "Lengkap (b)", surah: "Surah" };

export function Notes() {
  const { navigate, toast } = useApp();
  const [notes, setNotes] = useState<Note[]>(() => store.notes());
  const [busy, setBusy] = useState(false);

  const remove = (n: Note) => {
    store.removeNote(n);
    setNotes(store.notes());
  };

  const repeatAll = async () => {
    if (!notes.length || busy) return;
    setBusy(true);
    try {
      const q = await loadQuran();
      const questions: Question[] = [];
      const used: Note[] = [];
      const juz = new Set<number>();
      for (const n of notes) if (q.get(n.s, n.a)) juz.add(q.get(n.s, n.a)!.juz);
      const scope = [...juz].sort((a, b) => a - b);
      for (const n of notes) {
        if (questions.length >= MAX_REPEAT) break;
        const target = q.get(n.s, n.a);
        if (!target) continue;
        try {
          questions.push(makeQuestion(q, n.kind, target, scope, Math.random));
          used.push(n);
        } catch {
          /* catatan ini tidak dapat dijadikan soalan */
        }
      }
      if (!questions.length) return toast("Tiada soalan dapat dijana daripada catatan");
      navigate({ name: "quiz", questions, scopeLabel: "Ulang Catatan", repeatOf: used });
    } catch {
      toast("Tidak dapat menjana soalan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="fon">
      <Deco />
      <Header />
      <div class="isi">
        <div class="h">Catatan Murajaah</div>
        <Card>
          {notes.length === 0 ? (
            <p class="sub">Tiada catatan lagi. Ayat yang tersilap akan muncul di sini.</p>
          ) : (
            <div class="senarai">
              {notes.map((n) => {
                const label = `${surahName(n.s)} : ${n.a}`;
                return (
                  <div class="item" key={`${n.s}:${n.a}:${n.kind}`}>
                    <span>{label}</span>
                    <span class="tag k">{KIND_LABEL[n.kind]}</span>
                    <button class="btn lembut" style="padding:4px 10px;font-size:12px" aria-label={`Padam ${label}`} onClick={() => remove(n)}>✕</button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
        <Button full disabled={!notes.length || busy} onClick={repeatAll}>{notes.length > MAX_REPEAT ? `Ulang ${MAX_REPEAT} catatan` : "Ulang semua"}</Button>
        <div class="pengisi" />
      </div>
      <BottomNav active="notes" />
    </div>
  );
}
