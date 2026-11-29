import { useEffect, useState } from "preact/hooks";
import { loadQuran, type Quran } from "../../data/quran";
import { setToQuestions } from "../../sets/toQuestions";
import { store, type TeacherSet } from "../../storage";
import { BottomNav } from "../components/BottomNav";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import { SetEditor } from "../components/SetEditor";
import { ShareSheet } from "../components/ShareSheet";
import { useApp } from "../context";

type Mode = { m: "list" } | { m: "edit"; orig: string | null; set: TeacherSet };
const blank = (): Mode => ({ m: "edit", orig: null, set: { v: 1, title: "", items: [] } });

export function Teacher() {
  const { navigate, toast } = useApp();
  const [sets, setSets] = useState<TeacherSet[]>(() => store.mySets());
  const [mode, setMode] = useState<Mode>(() => (store.mySets().length ? { m: "list" } : blank()));
  const [quran, setQuran] = useState<Quran | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let alive = true;
    loadQuran().then((q) => alive && setQuran(q)).catch(() => alive && toast("Gagal memuat data al-Quran"));
    return () => {
      alive = false;
    };
  }, []);

  /** Simpan set yang sedang disunting; pulangkan set (tajuk dipangkas) atau null jika tajuk kosong. */
  const save = (): TeacherSet | null => {
    if (mode.m !== "edit") return null;
    const title = mode.set.title.trim().slice(0, 60);
    if (!title) {
      toast("Sila isi tajuk set");
      return null;
    }
    if (title !== mode.orig && store.mySets().some((x) => x.title === title)) {
      toast("Tajuk ini sudah digunakan untuk set lain");
      return null;
    }
    const t: TeacherSet = { ...mode.set, title };
    if (mode.orig && mode.orig !== title) store.deleteMySet(mode.orig);
    store.saveMySet(t);
    setSets(store.mySets());
    setMode({ m: "edit", orig: title, set: t });
    return t;
  };

  const remove = (title: string) => {
    store.deleteMySet(title);
    const rest = store.mySets();
    setSets(rest);
    if (!rest.length) setMode(blank());
  };

  const play = async () => {
    const t = save();
    if (!t) return;
    try {
      const q = quran ?? (await loadQuran());
      const questions = setToQuestions(q, t, Math.random);
      if (!questions.length) return toast("Set ini tiada soalan yang sah");
      navigate({ name: "quiz", questions, scopeLabel: t.title });
    } catch {
      toast("Tidak dapat memuat set");
    }
  };

  const share = () => {
    const t = save();
    if (!t) return;
    if (!t.items.length) return toast("Tambah sekurang-kurangnya satu soalan");
    setSharing(true);
  };

  return (
    <div class="fon">
      <Deco />
      <Header chip="Mod Guru" />
      <div class="isi">
        {mode.m === "list" ? (
          <>
            <div class="h">Set saya</div>
            {sets.map((t) => (
              <Card class="baris" key={t.title}>
                <div><b style="font-size:14px">{t.title}</b><div class="label-kecil">{t.items.length} soalan</div></div>
                <div class="alat">
                  <Button variant="lembut" style="padding:8px 12px;font-size:13px" onClick={() => setMode({ m: "edit", orig: t.title, set: t })}>{`Edit ${t.title}`}</Button>
                  <Button variant="garis" style="padding:8px 12px;font-size:13px" onClick={() => remove(t.title)}>{`Padam ${t.title}`}</Button>
                </div>
              </Card>
            ))}
            <Button full onClick={() => setMode(blank())}>+ Set baharu</Button>
          </>
        ) : (
          <>
            <div class="h">{mode.orig ?? "Set baharu"}</div>
            <SetEditor value={mode.set} quran={quran} onChange={(set) => setMode({ ...mode, set })} />
            {sharing && <ShareSheet set={{ ...mode.set, title: mode.set.title.trim() }} onClose={() => setSharing(false)} />}
            <Button full onClick={share}>🔗 Kongsi set (pautan / QR)</Button>
            <Button variant="lembut" full onClick={play}>Cuba set ini</Button>
            <div class="baris">
              <Button variant="garis" full onClick={() => { if (save()) toast("Set disimpan"); }}>Simpan</Button>
              <Button variant="garis" full onClick={() => { setSharing(false); setSets(store.mySets()); setMode(store.mySets().length ? { m: "list" } : blank()); }}>Kembali</Button>
            </div>
          </>
        )}
        <div class="pengisi" />
      </div>
      <BottomNav active="teacher" />
    </div>
  );
}
