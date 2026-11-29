import { useEffect, useRef, useState } from "preact/hooks";
import type { Question } from "../../questions/types";
import { scoreVoice } from "../../scoring";
import { micErrorMessage, type Listening, type VoiceEngine } from "../../voice/engine";
import { initVoiceState, isStalled, type Mistake, type VoiceState } from "../../voice/reducer";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ReportButton } from "../components/ReportButton";
import { QuranText } from "../components/QuranText";
import { SpeechBubble } from "../components/SpeechBubble";

type VoiceQ = Exclude<Question, { kind: "surah" }>;
type Phase = "idle" | "starting" | "listening" | "checking" | "finished";
type Finished = { stars: number; tag: string | null; label: string; mistakes: Mistake[] };

const AUTO_FINISH_MS = 1500;
const STALL_CHECK_MS = 1000;

const ignoredUpTo = (q: VoiceQ) => (q.kind === "lengkapA" ? q.shown : 0);

/** Indeks (1-based) yang tersorok pada mulanya. */
function baseHidden(q: VoiceQ): number[] {
  const n = q.target.w.length;
  if (q.kind === "lengkapB") return q.hidden;
  const from = q.kind === "lengkapA" ? q.shown + 1 : 1;
  return Array.from({ length: Math.max(0, n - from + 1) }, (_, i) => from + i);
}

const MISTAKE_LABEL: Record<string, string> = {
  wrong_word: "Salah", omitted_word: "Tertinggal", added_word: "Tambahan", skipped_passage: "Terlangkau",
};

function tagFor(completed: boolean, mistakes: Mistake[], helpUsed: boolean): string | null {
  if (!completed) return "Tidak habis";
  const omitted = mistakes.filter((m) => m.errorClass === "omitted_word").length;
  const wrong = mistakes.length - omitted;
  const parts = [wrong ? `${wrong} salah` : "", omitted ? `${omitted} tertinggal` : ""].filter(Boolean);
  if (parts.length) return parts.join(", ");
  return helpUsed ? "Guna bantuan" : null;
}

export function Stars({ n, max = 3, size }: { n: number; max?: number; size?: number }) {
  return (
    <div class="bintang" role="img" aria-label={`${n} bintang`} style={size ? `font-size:${size}px` : undefined}>
      {"★".repeat(n)}<span class="kosong">{"★".repeat(Math.max(0, max - n))}</span>
    </div>
  );
}

export function VoiceQuestion({ q, engine, onDone }: { q: VoiceQ; engine: VoiceEngine; onDone: (stars: number, tag: string | null) => void }) {
  const [vs, setVs] = useState<VoiceState>(() => initVoiceState(q, Date.now()));
  const [phase, setPhase] = useState<Phase>("idle");
  const [ready, setReady] = useState(false);
  const [pct, setPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [result, setResult] = useState<Finished | null>(null);

  const vsRef = useRef(vs);
  const micRef = useRef<Listening | null>(null);
  const helpRef = useRef(false);
  const endedRef = useRef(false);
  const doneTimer = useRef<number | undefined>(undefined);
  const stallTimer = useRef<number | undefined>(undefined);
  const alive = useRef(true);

  const clearTimers = () => {
    clearTimeout(doneTimer.current);
    clearInterval(stallTimer.current);
    doneTimer.current = undefined;
    stallTimer.current = undefined;
  };

  useEffect(() => {
    alive.current = true;
    engine
      .load((p) => alive.current && setPct(p))
      .then(() => alive.current && setReady(true))
      .catch(() => alive.current && setError("Gagal memuatkan model suara. Semak sambungan internet dan muat semula, atau tekan Langkau."));
    return () => {
      alive.current = false;
      endedRef.current = true;
      clearTimers();
      const mic = micRef.current;
      micRef.current = null;
      mic?.stop().catch(() => {});
    };
  }, []);

  const n = q.target.w.length;
  const skip = ignoredUpTo(q);

  async function finish(how: "auto" | "manual" | "stall" | "skip") {
    if (endedRef.current) return;
    endedRef.current = true;
    clearTimers();
    const mic = micRef.current;
    micRef.current = null;
    if (how === "skip") {
      // terus ke soalan seterusnya; mikrofon dihentikan di latar
      mic?.stop().catch(() => {});
      return onDone(0, "Dilangkau");
    }
    let s = vsRef.current;
    if (mic) {
      if (alive.current) setPhase("checking");
      try {
        s = await mic.stop();
      } catch {
        /* guna keadaan terakhir */
      }
    }
    // Dinilai daripada keadaan selepas flush untuk semua cara tamat (termasuk tersekat):
    // jika acara terakhir menunjukkan ayat habis dibaca, ia dikira habis.
    const completed = s.words.slice(skip + 1).every((w) => w !== "pending");
    const stars = scoreVoice({ mistakes: s.mistakes.length, completed, helpUsed: helpRef.current, skipped: false });
    if (!alive.current) return;
    vsRef.current = s;
    setVs(s);
    setPhase("finished");
    setResult({
      stars,
      tag: stars === 3 ? null : tagFor(completed, s.mistakes, helpRef.current),
      label: !completed ? "Bacaan tidak habis" : stars === 3 ? "Sempurna!" : stars === 2 ? "Hampir sempurna!" : "Teruskan usaha!",
      mistakes: s.mistakes,
    });
  }

  const onState = (s: VoiceState) => {
    if (endedRef.current) return;
    vsRef.current = s;
    setVs(s);
    if (s.done && doneTimer.current === undefined) doneTimer.current = window.setTimeout(() => finish("auto"), AUTO_FINISH_MS);
  };

  const onMic = () => {
    if (phase === "listening") return void finish("manual");
    if (phase !== "idle" || !ready) return;
    let prepared: ReturnType<VoiceEngine["prepare"]>;
    try {
      prepared = engine.prepare(); // segerak, sebelum sebarang await
    } catch (e) {
      setError(micErrorMessage(e));
      return;
    }
    setError(null);
    setPhase("starting");
    const s0 = initVoiceState(q, Date.now());
    vsRef.current = s0;
    setVs(s0);
    engine.start(q, prepared, onState).then(
      (mic) => {
        if (endedRef.current || !alive.current) {
          mic.stop().catch(() => {});
          return;
        }
        micRef.current = mic;
        const listeningSince = Date.now(); // jam tersekat bermula bila mikrofon hidup, bukan semasa klik/izin
        setPhase("listening");
        stallTimer.current = window.setInterval(() => {
          const v = vsRef.current;
          if (isStalled({ ...v, lastProgressMs: Math.max(v.lastProgressMs, listeningSince) }, Date.now())) finish("stall");
        }, STALL_CHECK_MS);
      },
      (e) => {
        if (!alive.current) return;
        setPhase("idle");
        setError(micErrorMessage(e));
      },
    );
  };

  const hidden = phase === "finished" ? [] : baseHidden(q).filter((i) => !revealed.includes(i));
  const nextHelp = hidden.find((i) => vs.words[i] === "pending");
  const onHelp = () => {
    if (nextHelp === undefined) return;
    helpRef.current = true;
    setRevealed((r) => [...r, nextHelp]);
  };

  const current = phase === "listening" ? Math.min(n, (vs.current ?? skip) + 1) : null;
  const answer = <QuranText words={q.target.w} states={vs.words} hidden={hidden} current={current} ayahNo={q.target.a} />;
  const instr = q.kind === "sambung" ? "BACA AYAT SETERUSNYA ↓" : q.kind === "lengkapA" ? "BACA BAKI AYAT INI" : "BACA PENUH, TERMASUK YANG DISOROK";

  const micLabel = !ready
    ? `Memuatkan model… ${pct}%`
    : phase === "listening" ? "⏹ Berhenti" : phase === "starting" ? "Membuka mikrofon…" : phase === "checking" ? "Menyemak…" : "🎤 Mula baca";

  return (
    <div class="isi dua">
      <div class="lajur lebar">
        {q.kind === "sambung" && (
          <Card>
            <div class="label-kecil">AYAT INI</div>
            <QuranText words={q.prompt.w} ayahNo={q.prompt.a} />
          </Card>
        )}
        <Card>
          <div class="label-kecil">{instr}</div>
          {answer}
        </Card>
        {result && (
          <Card class="tengah">
            <Stars n={result.stars} />
            <b style="color:var(--pink);font-size:18px">{result.label}</b>
            {result.mistakes.length > 0 && (
              <div class="senarai" style="margin-top:10px;text-align:left">
                {result.mistakes.map((m) => (
                  <div class="item" key={m.id ?? m.word}>
                    <span>Perkataan ke-{m.word} · <span class="arab">{q.target.w[m.word - 1]}</span></span>
                    <span class="tag m">{MISTAKE_LABEL[m.errorClass] ?? "Salah"}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
      <div class="lajur kawalan">
        {result ? (
          <>
            <Button full onClick={() => onDone(result.stars, result.tag)}>Seterusnya →</Button>
            <ReportButton q={q} state={vs} engine={engine} />
          </>
        ) : (
          <>
            {phase === "listening" && <div class="mic" aria-hidden="true">🎤</div>}
            {phase === "listening" && <SpeechBubble>Mendengar… teruskan bacaan</SpeechBubble>}
            <Button variant="lembut" full disabled={!ready || phase === "starting" || phase === "checking"} onClick={onMic}>{micLabel}</Button>
            {error && <Card class="ralat"><span role="alert">{error}</span></Card>}
            <div class="baris">
              <Button variant="garis" disabled={nextHelp === undefined || phase === "checking"} onClick={onHelp}>💡 Bantuan</Button>
              <Button variant="garis" disabled={phase === "checking"} onClick={() => finish("skip")}>Langkau →</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
