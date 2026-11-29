import { MicrophoneError, type EngineEvent } from "@tilawa/core";
import { act, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, vi } from "vitest";
import type { Ayah } from "../src/data/quran";
import type { Question } from "../src/questions/types";
import { store } from "../src/storage";
import { AppContext, type Route } from "../src/ui/context";
import { Quiz } from "../src/ui/screens/Quiz";
import { Result } from "../src/ui/screens/Result";
import type { VoiceEngine } from "../src/voice/engine";
import { initVoiceState, reduce, type VoiceState } from "../src/voice/reducer";

const A1: Ayah = { s: 85, a: 1, juz: 30, w: ["وَٱلسَّمَآءِ", "ذَاتِ", "ٱلْبُرُوجِ"] };
const A2: Ayah = { s: 85, a: 2, juz: 30, w: ["وَٱلْيَوْمِ", "ٱلْمَوْعُودِ"] };
const A5: Ayah = { s: 85, a: 5, juz: 30, w: ["ٱلنَّارِ", "ذَاتِ", "ٱلْوَقُودِ", "إِذْ", "هُمْ"] };

const sambung: Question = { kind: "sambung", prompt: A1, target: A2 };
const lengkapA: Question = { kind: "lengkapA", target: A5, shown: 2 };
const lengkapB: Question = { kind: "lengkapB", target: A5, hidden: [2, 3] };
const surahQ = (t: Ayah = A2): Question => ({ kind: "surah", target: t, options: [90, 85, 101, 80] });

const pos = (q: Question, word: number): EngineEvent =>
  ({ type: "position", v: 1, timeMs: 0, referenceVersion: "x", expected: null, state: "locked",
     observed: [{ word: { surah: q.target.s, ayah: q.target.a, word }, confidence: 1 }] }) as any;
const chk = (q: Question, id: string, word: number, errorClass = "wrong_word"): EngineEvent =>
  ({ type: "checker", v: 1, id, timeMs: 0, state: "confirmed", errorClass,
     location: { surah: q.target.s, ayah: q.target.a, word }, expected: "x", confidence: 1 }) as any;

/** Enjin palsu: memancarkan acara buatan tangan melalui reducer sebenar. */
function fakeEngine(o: {
  startError?: unknown; prepareError?: unknown; startDelayMs?: number; loadPct?: number; neverLoad?: boolean;
  /** acara terakhir yang dikeluarkan (flush) oleh stop() */
  stopEvents?: (q: Question) => EngineEvent[];
  /** stop() tidak selesai sehingga release() dipanggil */
  stopPending?: boolean;
} = {}) {
  let st: VoiceState | null = null;
  let q: Question | null = null;
  let onState: ((s: VoiceState) => void) | null = null;
  let release: () => void = () => {};
  const stop = vi.fn(async () => {
    if (o.stopPending) await new Promise<void>((r) => (release = r));
    for (const e of o.stopEvents?.(q!) ?? []) st = reduce(st!, e, q!, Date.now());
    return st!;
  });
  const engine = {
    load: vi.fn((p: (pct: number) => void) => {
      p(o.loadPct ?? 100);
      return o.neverLoad ? new Promise<void>(() => {}) : Promise.resolve();
    }),
    prepare: vi.fn(() => {
      if (o.prepareError) throw o.prepareError;
      return { release: vi.fn() };
    }),
    start: vi.fn(async (qq: Question, _prep: unknown, cb: (s: VoiceState) => void) => {
      expect(engine.prepare).toHaveBeenCalled();
      if (o.startError) throw o.startError;
      if (o.startDelayMs) await new Promise((r) => setTimeout(r, o.startDelayMs));
      q = qq;
      onState = cb;
      st = initVoiceState(qq, Date.now());
      return { stop };
    }),
  } satisfies VoiceEngine;
  const emit = (e: EngineEvent) =>
    act(() => {
      st = reduce(st!, e, q!, Date.now());
      onState!(st);
    });
  return { engine, emit, stop, release: () => release() };
}

const navigate = vi.fn<(r: Route) => void>();
const toast = vi.fn<(m: string) => void>();
const mountQuiz = (questions: Question[], engine: VoiceEngine, repeatOf?: any) =>
  render(
    <AppContext.Provider value={{ navigate, toast }}>
      <Quiz questions={questions} scopeLabel="Juz 30" repeatOf={repeatOf} engine={engine} />
    </AppContext.Provider>,
  );
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const hiddenBoxes = () => screen.queryAllByLabelText("perkataan tersorok");
const micBtn = () => screen.getByRole("button", { name: /Mula baca/ });

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  navigate.mockReset();
  toast.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("sambung: prompt penuh, sasaran tersorok tanpa bocor; position → hijau; perkataan akhir → tamat auto 1.5 s → bintang", async () => {
  const { engine, emit, stop } = fakeEngine();
  mountQuiz([sambung, surahQ()], engine);
  await flush();
  for (const w of A1.w) expect(screen.getByText(w)).toBeTruthy();
  expect(screen.queryByText(A2.w[0])).toBeNull();
  expect(screen.queryByText(A2.w[1])).toBeNull();
  expect(hiddenBoxes()).toHaveLength(2);

  fireEvent.click(micBtn());
  expect(engine.prepare).toHaveBeenCalledTimes(1); // segerak dalam klik
  await flush();
  expect(engine.start).toHaveBeenCalledTimes(1);

  emit(pos(sambung, 1));
  expect(screen.getByText(A2.w[0]).className).toContain("betul");
  expect(hiddenBoxes()).toHaveLength(1);
  emit(pos(sambung, 2));
  await tick(1400);
  expect(stop).not.toHaveBeenCalled();
  await tick(200);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("3 bintang")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Seterusnya/ })).toBeTruthy();
});

test("lengkapkan (a): hanya `shown` perkataan pertama kelihatan", async () => {
  mountQuiz([lengkapA], fakeEngine().engine);
  await flush();
  expect(screen.getByText(A5.w[0])).toBeTruthy();
  expect(screen.getByText(A5.w[1])).toBeTruthy();
  for (const w of A5.w.slice(2)) expect(screen.queryByText(w)).toBeNull();
  expect(hiddenBoxes()).toHaveLength(3);
});

test("lengkapkan (b): perkataan `hidden` tersorok", async () => {
  mountQuiz([lengkapB], fakeEngine().engine);
  await flush();
  for (const i of [0, 3, 4]) expect(screen.getByText(A5.w[i])).toBeTruthy();
  expect(screen.queryByText(A5.w[1])).toBeNull();
  expect(screen.queryByText(A5.w[2])).toBeNull();
  expect(hiddenBoxes()).toHaveLength(2);
});

test("Bantuan mendedahkan perkataan tersorok pertama dan markah −1", async () => {
  const { engine, emit } = fakeEngine();
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(screen.getByRole("button", { name: /Bantuan/ }));
  expect(screen.getByText(A5.w[1])).toBeTruthy();
  expect(screen.queryByText(A5.w[2])).toBeNull();
  expect(hiddenBoxes()).toHaveLength(1);
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 5));
  await tick(1500);
  expect(screen.getByLabelText("2 bintang")).toBeTruthy();
});

test("sambung: Bantuan mendedahkan perkataan sasaran pertama yang belum dibaca", async () => {
  const { engine, emit } = fakeEngine();
  mountQuiz([sambung], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(sambung, 1));
  fireEvent.click(screen.getByRole("button", { name: /Bantuan/ }));
  expect(screen.getByText(A2.w[1])).toBeTruthy();
  expect(hiddenBoxes()).toHaveLength(0);
});

test("Langkau menghentikan mikrofon, 0⭐ dan terus ke soalan seterusnya", async () => {
  const { engine, stop } = fakeEngine();
  mountQuiz([sambung, surahQ()], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  fireEvent.click(screen.getByRole("button", { name: /Langkau/ }));
  await flush();
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByText("2 / 2")).toBeTruthy();
  expect(screen.getByText(/daripada surah apa/i)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Al-Buruj" }));
  fireEvent.click(screen.getByRole("button", { name: /Lihat keputusan/ }));
  const r = navigate.mock.calls[0][0];
  expect(r.name).toBe("result");
  if (r.name !== "result") return;
  expect(r.outcomes.map((o) => o.stars)).toEqual([0, 3]);
  expect(r.outcomes[0].tag).toBe("Dilangkau");
});

test("MicrophoneError denied → mesej jelas; Langkau kekal aktif", async () => {
  const { engine } = fakeEngine({ startError: new MicrophoneError("denied", "no") });
  mountQuiz([sambung], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  expect(screen.getByText("Mikrofon tidak dibenarkan. Benarkan mikrofon dalam tetapan browser, atau tekan Langkau.")).toBeTruthy();
  expect((screen.getByRole("button", { name: /Langkau/ }) as HTMLButtonElement).disabled).toBe(false);
});

test("prepare() membaling MicrophoneError segerak → mesej jelas; Langkau kekal aktif", async () => {
  const { engine } = fakeEngine({ prepareError: { name: "MicrophoneError", reason: "unavailable" } });
  mountQuiz([sambung], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  expect(engine.start).not.toHaveBeenCalled();
  expect(screen.getByText("Mikrofon tidak ditemui pada peranti ini. Sambungkan mikrofon, atau tekan Langkau.")).toBeTruthy();
  expect((screen.getByRole("button", { name: /Langkau/ }) as HTMLButtonElement).disabled).toBe(false);
  expect((micBtn() as HTMLButtonElement).disabled).toBe(false);
});

test("jam tersekat bermula bila mikrofon benar-benar hidup (izin lambat 9 s)", async () => {
  const { engine, stop } = fakeEngine({ startDelayMs: 9000 });
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await tick(9000);
  expect(screen.getByRole("button", { name: /Berhenti/ })).toBeTruthy();
  await tick(1000);
  expect(stop).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Berhenti/ })).toBeTruthy();
  await tick(8000);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Bacaan tidak habis")).toBeTruthy();
});

test("model belum siap → butang 🎤 tunjuk peratus muat", async () => {
  mountQuiz([sambung], fakeEngine({ loadPct: 42, neverLoad: true }).engine);
  await flush();
  const b = screen.getByRole("button", { name: /Memuatkan model… 42%/ }) as HTMLButtonElement;
  expect(b.disabled).toBe(true);
});

test("tersekat 8 s → mikrofon dihenti, 1⭐, 'Bacaan tidak habis'", async () => {
  const { engine, emit, stop } = fakeEngine();
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 2));
  await tick(9000);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("1 bintang")).toBeTruthy();
  expect(screen.getByText("Bacaan tidak habis")).toBeTruthy();
  // selepas tamat, semua perkataan didedahkan
  expect(hiddenBoxes()).toHaveLength(0);
});

test("perkataan salah ditanda merah dan dikira", async () => {
  const { engine, emit } = fakeEngine();
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 3));
  emit(chk(lengkapB, "e1", 3));
  expect(screen.getByText(A5.w[2]).className).toContain("salah");
  emit(pos(lengkapB, 5));
  await tick(1500);
  expect(screen.getByLabelText("2 bintang")).toBeTruthy();
});

test("tentukan surah: 4 butang; salah → merah + betul hijau + mesej jawapan", async () => {
  mountQuiz([surahQ()], fakeEngine().engine);
  await flush();
  const names = ["Al-Balad", "Al-Buruj", "Al-Qari'ah", "'Abasa"];
  for (const n of names) expect(screen.getByRole("button", { name: n })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Al-Balad" }));
  expect(screen.getByRole("button", { name: "Al-Balad" }).className).toContain("salah");
  expect(screen.getByRole("button", { name: "Al-Buruj" }).className).toContain("betul");
  expect(screen.getByText(/Belum tepat\. Jawapan: Surah Al-Buruj, ayat 2/)).toBeTruthy();
});

test("selepas soalan ke-10: Keputusan — jumlah/maks, Perlu murajaah, Simpan ke Catatan, sejarah sekali", async () => {
  const qs = Array.from({ length: 10 }, (_, i) => surahQ({ ...A2, a: i + 1 }));
  mountQuiz(qs, fakeEngine().engine);
  await flush();
  for (let i = 0; i < 10; i++) {
    fireEvent.click(screen.getByRole("button", { name: i < 2 ? "Al-Balad" : "Al-Buruj" }));
    fireEvent.click(screen.getByRole("button", { name: /Seterusnya|Lihat keputusan/ }));
  }
  expect(navigate).toHaveBeenCalledTimes(1);
  const route = navigate.mock.calls[0][0];
  expect(route.name).toBe("result");
  if (route.name !== "result") return;

  const addHistory = vi.spyOn(store, "addHistory");
  const addNotes = vi.spyOn(store, "addNotes");
  const view = render(
    <AppContext.Provider value={{ navigate, toast }}>
      <Result {...route} />
    </AppContext.Provider>,
  );
  expect(screen.getByText(/24 \/ 30 bintang/)).toBeTruthy();
  expect(screen.getByText("Perlu murajaah")).toBeTruthy();
  expect(screen.getByText("Al-Buruj : 1")).toBeTruthy();
  expect(screen.getByText("Al-Buruj : 2")).toBeTruthy();
  expect(screen.getAllByText("Surah salah")).toHaveLength(2);
  view.rerender(
    <AppContext.Provider value={{ navigate, toast }}>
      <Result {...route} />
    </AppContext.Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Simpan ke Catatan/ }));
  expect(addNotes).toHaveBeenCalledWith([{ s: 85, a: 1, kind: "surah" }, { s: 85, a: 2, kind: "surah" }]);
  expect(addHistory).toHaveBeenCalledTimes(1);
  expect(addHistory.mock.calls[0][0]).toMatchObject({ scope: "Juz 30", stars: 24, max: 30 });
  fireEvent.click(screen.getByRole("button", { name: /Sesi baharu/ }));
  expect(navigate).toHaveBeenLastCalledWith({ name: "home" });
});

test("ulangan catatan → applyRepeatResults dengan bintang setiap catatan", async () => {
  const apply = vi.spyOn(store, "applyRepeatResults");
  const n1 = { s: 85, a: 1, kind: "surah" as const };
  const n2 = { s: 85, a: 2, kind: "surah" as const };
  render(
    <AppContext.Provider value={{ navigate, toast }}>
      <Result
        name="result"
        scopeLabel="Ulang catatan"
        repeatOf={[n1, n2]}
        outcomes={[
          { q: surahQ({ ...A2, a: 1 }), stars: 3, tag: null },
          { q: surahQ({ ...A2, a: 2 }), stars: 0, tag: "Surah salah" },
        ]}
      />
    </AppContext.Provider>,
  );
  expect(apply).toHaveBeenCalledTimes(1);
  expect(apply).toHaveBeenCalledWith([{ note: n1, stars: 3 }, { note: n2, stars: 0 }]);
});

test("tersekat tetapi flush stop() menunjukkan ayat habis → bukan 'Bacaan tidak habis', bintang ikut kesilapan", async () => {
  const { engine, emit, stop } = fakeEngine({ stopEvents: (q) => [pos(q, 3), pos(q, 4), pos(q, 5)] });
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 2));
  await tick(9000);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Bacaan tidak habis")).toBeNull();
  expect(screen.getByLabelText("3 bintang")).toBeTruthy();
  expect(screen.getByText("Sempurna!")).toBeTruthy();
});

test("tersekat, flush habis dengan satu kesilapan → 2⭐, bukan 'Bacaan tidak habis'", async () => {
  const { engine, emit } = fakeEngine({ stopEvents: (q) => [pos(q, 3), chk(q, "e1", 3), pos(q, 4), pos(q, 5)] });
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 2));
  await tick(9000);
  expect(screen.queryByText("Bacaan tidak habis")).toBeNull();
  expect(screen.getByLabelText("2 bintang")).toBeTruthy();
});

test("Langkau terus ke soalan seterusnya walaupun mic.stop() belum selesai", async () => {
  const { engine, stop, release } = fakeEngine({ stopPending: true });
  mountQuiz([sambung, surahQ()], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  fireEvent.click(screen.getByRole("button", { name: /Langkau/ }));
  await flush();
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByText("2 / 2")).toBeTruthy();
  release();
  await flush();
  expect(screen.getByText("2 / 2")).toBeTruthy();
});

test("⏹ Berhenti → 'Menyemak…' sementara menunggu mic.stop()", async () => {
  const { engine, emit, release } = fakeEngine({ stopPending: true });
  mountQuiz([lengkapB], engine);
  await flush();
  fireEvent.click(micBtn());
  await flush();
  emit(pos(lengkapB, 2));
  fireEvent.click(screen.getByRole("button", { name: /Berhenti/ }));
  await flush();
  const b = screen.getByRole("button", { name: /Menyemak/ }) as HTMLButtonElement;
  expect(b.disabled).toBe(true);
  release();
  await flush();
  expect(screen.queryByRole("button", { name: /Menyemak/ })).toBeNull();
  expect(screen.getByText("Bacaan tidak habis")).toBeTruthy();
});

test("✕ Keluar: minta pengesahan; batal → kekal; setuju → Utama tanpa rekod sejarah", async () => {
  const addHistory = vi.spyOn(store, "addHistory");
  mountQuiz([surahQ(), surahQ()], fakeEngine().engine);
  await flush();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: /Keluar/ }));
  expect(confirm).toHaveBeenCalledWith("Keluar? Kemajuan sesi ini tidak disimpan.");
  expect(navigate).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: /Keluar/ }));
  expect(navigate).toHaveBeenCalledWith({ name: "home" });
  expect(addHistory).not.toHaveBeenCalled();
});
