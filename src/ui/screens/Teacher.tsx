import { useEffect, useLayoutEffect, useState } from "preact/hooks";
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

/** saved = keadaan terakhir yang disimpan (untuk mengesan perubahan belum disimpan). */
type Mode = { m: "list" } | { m: "edit"; orig: string | null; set: TeacherSet; saved: TeacherSet };
const blank = (): Mode => {
  const set: TeacherSet = { v: 1, title: "", items: [] };
  return { m: "edit", orig: null, set, saved: set };
};
const editOf = (t: TeacherSet): Mode => ({ m: "edit", orig: t.title, set: t, saved: t });
const DISCARD_MSG = "Buang perubahan yang belum disimpan?";

export function Teacher() {
  const { navigate, toast, setGuard } = useApp();
  const [sets, setSets] = useState<TeacherSet[]>(() => store.mySets());
  const [mode, setMode] = useState<Mode>(() => (store.mySets().length ? { m: "list" } : blank()));
  const [quran, setQuran] = useState<Quran | null>(null);
  /** Set yang sedang dikongsi — sentiasa versi yang telah disimpan. */
  const [sharing, setSharing] = useState<TeacherSet | null>(null);
  const dirty = mode.m === "edit" && JSON.stringify(mode.set) !== JSON.stringify(mode.saved);

  useLayoutEffect(() => setGuard(dirty ? DISCARD_MSG : null), [dirty]);
  useLayoutEffect(() => () => setGuard(null), []);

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
    setMode(editOf(t));
    return t;
  };

  const remove = (title: string) => {
    if (!window.confirm(`Padam set "${title}"?`)) return;
    store.deleteMySet(title);
    const rest = store.mySets();
    setSets(rest);
    if (!rest.length) setMode(blank());
  };

  const play = async () => {
    const t = save();
    if (!t) return;
    setGuard(null); // baru disimpan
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
    setSharing(t);
  };

  const back = () => {
    if (dirty && !window.confirm(DISCARD_MSG)) return;
    setSharing(null);
    setSets(store.mySets());
    setMode(store.mySets().length ? { m: "list" } : blank());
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
                  <Button variant="lembut" style="padding:8px 12px;font-size:13px" aria-label={`Edit ${t.title}`} onClick={() => setMode(editOf(t))}>Edit</Button>
                  <Button variant="garis" style="padding:8px 12px;font-size:13px" aria-label={`Padam set ${t.title}`} onClick={() => remove(t.title)}>Padam</Button>
                </div>
              </Card>
            ))}
            <Button full onClick={() => setMode(blank())}>+ Set baharu</Button>
          </>
        ) : (
          <>
            <div class="h">{mode.orig ?? "Set baharu"}</div>
            <SetEditor value={mode.set} quran={quran} onChange={(set) => { setSharing(null); setMode({ ...mode, set }); }} />
            {sharing && <ShareSheet set={sharing} onClose={() => setSharing(null)} />}
            <Button full onClick={share}>🔗 Kongsi set (pautan / QR)</Button>
            <Button variant="lembut" full onClick={play}>Cuba set ini</Button>
            <div class="baris">
              <Button variant="garis" full onClick={() => { if (save()) toast("Set disimpan"); }}>Simpan</Button>
              <Button variant="garis" full onClick={back}>Kembali</Button>
            </div>
          </>
        )}
        <div class="pengisi" />
      </div>
      <BottomNav active="teacher" />
    </div>
  );
}
