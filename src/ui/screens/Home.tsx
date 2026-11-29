import { useEffect, useState } from "preact/hooks";
import { loadQuran, type Quran } from "../../data/quran";
import { randomSession } from "../../questions/generate";
import { InvalidSetError, readSetFromHash } from "../../sets/codec";
import { setToQuestions } from "../../sets/toQuestions";
import { store, type TeacherSet } from "../../storage";
import { BottomNav } from "../components/BottomNav";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import { SpeechBubble } from "../components/SpeechBubble";
import { useApp } from "../context";

export function Home() {
  const { navigate, toast } = useApp();
  const [picked, setPicked] = useState<number[]>([]);
  const [sets, setSets] = useState<TeacherSet[]>(() => store.sets());
  const [quran, setQuran] = useState<Quran | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    loadQuran().then((q) => alive && setQuran(q)).catch(() => alive && toast("Gagal memuat data al-Quran"));
    (async () => {
      const hash = location.hash.trim();
      try {
        const t = await readSetFromHash(hash);
        if (!t) return;
        store.saveSet(t);
        history.replaceState(null, "", location.pathname + location.search);
        if (alive) setSets(store.sets());
        toast(`Set diterima: ${t.title}`);
      } catch (e) {
        if (e instanceof InvalidSetError) {
          history.replaceState(null, "", location.pathname + location.search);
          toast("Pautan set tidak sah");
        } else throw e;
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const toggle = (j: number) => setPicked((p) => (p.includes(j) ? p.filter((x) => x !== j) : [...p, j].sort((a, b) => a - b)));

  const start = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    try {
      const q = quran ?? (await loadQuran());
      const questions = randomSession(q, picked, Math.random, 10);
      navigate({ name: "quiz", questions, scopeLabel: `Juz ${picked.join(", ")}` });
    } catch {
      toast("Tidak dapat menjana soalan");
    } finally {
      setBusy(false);
    }
  };

  const play = async (t: TeacherSet) => {
    try {
      const q = quran ?? (await loadQuran());
      const questions = setToQuestions(q, t, Math.random);
      if (!questions.length) return toast("Set ini tiada soalan yang sah");
      navigate({ name: "quiz", questions, scopeLabel: t.title });
    } catch {
      toast("Tidak dapat memuat set");
    }
  };

  return (
    <div class="fon">
      <Deco variant="home" />
      <Header />
      <div class="isi dua">
        <div class="lajur">
          <SpeechBubble right>Jom murajaah! 🔥</SpeechBubble>
          <div class="h">Assalamualaikum!</div>
          <p class="sub">Pilih juz untuk murajaah hari ini.</p>
        </div>
        <div class="lajur lebar">
          <Card title="Pilih Juz">
            <div class="juz">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                <button class={picked.includes(j) ? "pilih" : ""} aria-pressed={picked.includes(j)} onClick={() => toggle(j)}>{j}</button>
              ))}
            </div>
          </Card>
          <Button full disabled={!picked.length || busy} onClick={start}>Mula Sesi · 10 soalan</Button>
          {sets.map((t) => (
            <Card class="baris" key={t.title}>
              <div>
                <div class="label-kecil">SET DARIPADA GURU</div>
                <b style="font-size:14px">{t.title}</b>
              </div>
              <Button variant="lembut" style="padding:9px 14px;font-size:13px" onClick={() => play(t)}>Main</Button>
            </Card>
          ))}
          <button class="sub" style="background:none;border:0;text-decoration:underline;cursor:pointer;align-self:center" onClick={() => navigate({ name: "about" })}>Tentang</button>
        </div>
      </div>
      <BottomNav active="home" />
    </div>
  );
}
