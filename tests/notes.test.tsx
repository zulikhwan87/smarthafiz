import { fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { beforeEach, vi } from "vitest";
import { surahName } from "../src/data/surah";
import { store } from "../src/storage";
import { AppContext, type Route } from "../src/ui/context";
import { Achievements } from "../src/ui/screens/Achievements";
import { Notes } from "../src/ui/screens/Notes";

vi.mock("../src/data/quran", async (orig) => {
  const m = await orig<typeof import("../src/data/quran")>();
  return { ...m, loadQuran: async () => new m.Quran((await import("../public/data/quran.json")).default.ayahs) };
});

const mount = (ui: preact.VNode) => {
  const navigate = vi.fn<(r: Route) => void>();
  const toast = vi.fn<(m: string) => void>();
  render(<AppContext.Provider value={{ navigate, toast }}>{ui}</AppContext.Provider>);
  return { navigate, toast };
};

beforeEach(() => localStorage.clear());

test("Catatan: kosong → mesej dan Ulang semua dilumpuhkan", () => {
  mount(<Notes />);
  expect(screen.getByText("Tiada catatan lagi. Ayat yang tersilap akan muncul di sini.")).toBeTruthy();
  expect((screen.getByRole("button", { name: /Ulang semua/ }) as HTMLButtonElement).disabled).toBe(true);
});

test("Catatan: senarai entri dengan nama surah:ayat dan jenis; padam memanggil removeNote", () => {
  store.addNotes([{ s: 112, a: 2, kind: "sambung" }, { s: 1, a: 3, kind: "lengkapA" }]);
  mount(<Notes />);
  expect(screen.getByText(`${surahName(112)} : 2`)).toBeTruthy();
  expect(screen.getByText("Sambung")).toBeTruthy();
  expect(screen.getByText("Lengkap (a)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: `Padam ${surahName(112)} : 2` }));
  expect(store.notes()).toEqual([{ s: 1, a: 3, kind: "lengkapA" }]);
  expect(screen.queryByText("Sambung")).toBeNull();
});

test("Ulang semua → navigate quiz dengan soalan berjenis sama dan repeatOf", async () => {
  const notes = [{ s: 112, a: 2, kind: "sambung" as const }, { s: 1, a: 3, kind: "lengkapA" as const }];
  store.addNotes(notes);
  const { navigate } = mount(<Notes />);
  const btn = screen.getByRole("button", { name: /Ulang semua/ }) as HTMLButtonElement;
  fireEvent.click(btn);
  await waitFor(() => expect(navigate).toHaveBeenCalled());
  const r = navigate.mock.calls[0][0] as Extract<Route, { name: "quiz" }>;
  expect(r.name).toBe("quiz");
  expect(r.scopeLabel).toBe("Ulang Catatan");
  expect(r.repeatOf).toEqual(notes);
  expect(r.questions.map((q) => [q.kind, q.target.s, q.target.a])).toEqual([["sambung", 112, 2], ["lengkapA", 1, 3]]);
});

test("Ulang semua melangkau catatan yang gagal dijana (sambung ayat 1)", async () => {
  store.addNotes([{ s: 112, a: 1, kind: "sambung" }, { s: 112, a: 2, kind: "sambung" }]);
  const { navigate } = mount(<Notes />);
  fireEvent.click(screen.getByRole("button", { name: /Ulang semua/ }));
  await waitFor(() => expect(navigate).toHaveBeenCalled());
  const r = navigate.mock.calls[0][0] as Extract<Route, { name: "quiz" }>;
  expect(r.questions).toHaveLength(1);
  expect(r.repeatOf).toEqual([{ s: 112, a: 2, kind: "sambung" }]);
});

test("selepas ulangan 3 bintang, entri hilang", () => {
  store.addNotes([{ s: 112, a: 2, kind: "sambung" }]);
  store.applyRepeatResults([{ note: { s: 112, a: 2, kind: "sambung" }, stars: 3 }]);
  mount(<Notes />);
  expect(screen.getByText("Tiada catatan lagi. Ayat yang tersilap akan muncul di sini.")).toBeTruthy();
});

test("Pencapaian: kosong", () => {
  mount(<Achievements />);
  expect(screen.getByText("Belum ada sesi. Jom mula murajaah!")).toBeTruthy();
});

test("Pencapaian: terbaru dahulu, tarikh, skop, bintang; jumlah di pengepala", () => {
  store.addHistory({ at: "2026-11-01T10:00:00.000Z", scope: "Juz 30", stars: 20, max: 30 });
  store.addHistory({ at: "2026-11-20T10:00:00.000Z", scope: "Ulang Catatan", stars: 5, max: 6 });
  mount(<Achievements />);
  const items = Array.from(document.querySelectorAll(".senarai .item")).map((e) => e.textContent ?? "");
  expect(items).toHaveLength(2);
  expect(items[0]).toContain("Ulang Catatan");
  expect(items[0]).toContain(new Date("2026-11-20T10:00:00.000Z").toLocaleDateString("ms-MY"));
  expect(items[0]).toContain("★ 5 / 6");
  expect(items[1]).toContain("Juz 30");
  expect(items[1]).toContain("★ 20 / 30");
  expect(document.querySelector(".chip")?.textContent).toContain("25");
});

test("lebih 10 catatan → butang 'Ulang 10 catatan', ambil 10 tertua dahulu", async () => {
  const notes = Array.from({ length: 12 }, (_, i) => ({ s: 2, a: 10 + i, kind: "surah" as const }));
  store.addNotes(notes);
  const { navigate } = mount(<Notes />);
  expect(screen.queryByRole("button", { name: /Ulang semua/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Ulang 10 catatan" }));
  await waitFor(() => expect(navigate).toHaveBeenCalled());
  const r = navigate.mock.calls[0][0] as Extract<Route, { name: "quiz" }>;
  expect(r.questions).toHaveLength(10);
  expect(r.repeatOf).toEqual(notes.slice(0, 10));
  expect(r.questions.map((x) => x.target.a)).toEqual(notes.slice(0, 10).map((n) => n.a));
});
