import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { afterEach, beforeEach, vi } from "vitest";
import { encodeSet } from "../src/sets/codec";
import { store } from "../src/storage";
import { App } from "../src/ui/App";

vi.mock("../src/data/quran", async (orig) => {
  const m = await orig<typeof import("../src/data/quran")>();
  return { ...m, loadQuran: async () => new m.Quran((await import("../public/data/quran.json")).default.ayahs) };
});
// enjin suara palsu: model tidak pernah siap (tiada onnxruntime dalam ujian)
vi.mock("../src/voice/engine", async (orig) => {
  const m = await orig<typeof import("../src/voice/engine")>();
  return { ...m, realEngine: { load: () => new Promise<void>(() => {}), prepare: () => ({ release() {} }), start: () => new Promise(() => {}) } };
});

const popstate = () => act(() => { window.dispatchEvent(new PopStateEvent("popstate", { state: null })); });
const onHome = () => screen.queryByText("Pilih Juz");
const startQuiz = async () => {
  fireEvent.click(screen.getByRole("button", { name: "30" }));
  const mula = screen.getByRole("button", { name: /Mula Sesi/ }) as HTMLButtonElement;
  await waitFor(() => expect(mula.disabled).toBe(false));
  fireEvent.click(mula);
  await screen.findByText("1 / 10");
};

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", location.pathname);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("navigate menolak entri sejarah; popstate (butang Back) → Utama", async () => {
  const push = vi.spyOn(history, "pushState");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Catatan/ }));
  expect(screen.getByText("Catatan Murajaah")).toBeTruthy();
  expect(push).toHaveBeenCalled();
  await popstate();
  expect(onHome()).toBeTruthy();
});

test("Back semasa kuiz: minta pengesahan; batal → kekal dan tolak semula entri; setuju → Utama tanpa rekod sejarah", async () => {
  render(<App />);
  await startQuiz();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const push = vi.spyOn(history, "pushState");
  await popstate();
  expect(confirm).toHaveBeenCalledWith("Keluar? Kemajuan sesi ini tidak disimpan.");
  expect(screen.getByText("1 / 10")).toBeTruthy();
  expect(push).toHaveBeenCalledTimes(1);
  confirm.mockReturnValue(true);
  await popstate();
  expect(onHome()).toBeTruthy();
  expect(store.history()).toEqual([]);
  // selepas keluar, Back di Utama tidak minta pengesahan lagi
  confirm.mockClear();
  await popstate();
  expect(confirm).not.toHaveBeenCalled();
});

test("Back dengan perubahan Guru yang belum disimpan → minta buang", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Guru/ }));
  await waitFor(() => expect((screen.getByLabelText("Surah") as HTMLSelectElement).disabled).toBe(false));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  await popstate();
  expect(confirm).not.toHaveBeenCalled(); // belum ada perubahan
  expect(onHome()).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Guru/ }));
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "Draf" } });
  await popstate();
  expect(confirm).toHaveBeenCalledWith("Buang perubahan yang belum disimpan?");
  expect(screen.getByLabelText("Tajuk set")).toBeTruthy();
  // BottomNav juga dikawal
  fireEvent.click(screen.getByRole("button", { name: /Utama/ }));
  expect(screen.getByLabelText("Tajuk set")).toBeTruthy();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: /Utama/ }));
  expect(onHome()).toBeTruthy();
});

test("hash set semasa pelancaran → disimpan, kad guru muncul, toast, hash dibuang", async () => {
  const code = await encodeSet({ v: 1, title: "Ujian Minggu 3", items: [{ kind: "surah", s: 78, a: 1 }] });
  history.replaceState(null, "", `${location.pathname}#set=${code}`);
  render(<App />);
  await waitFor(() => expect(screen.getByText("Ujian Minggu 3")).toBeTruthy());
  expect(screen.getByText(/Set daripada guru/i)).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("Set diterima: Ujian Minggu 3");
  expect(location.hash).toBe("");
});

test("hash rosak semasa pelancaran → toast tidak sah", async () => {
  history.replaceState(null, "", `${location.pathname}#set=@@bukan-set`);
  render(<App />);
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Pautan set tidak sah"));
  expect(location.hash).toBe("");
});

test("pautan set dibuka semasa aplikasi berjalan (hashchange di skrin lain) → diterima, ke Utama", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Pencapaian/ }));
  expect(onHome()).toBeNull();
  const code = await encodeSet({ v: 1, title: "Set Baharu Guru", items: [{ kind: "surah", s: 78, a: 1 }] });
  history.replaceState(history.state, "", `${location.pathname}#set=${code}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await waitFor(() => expect(screen.getByText("Set Baharu Guru")).toBeTruthy());
  expect(onHome()).toBeTruthy();
  expect(store.sets().map((t) => t.title)).toEqual(["Set Baharu Guru"]);
  expect(screen.getByRole("status").textContent).toBe("Set diterima: Set Baharu Guru");
  expect(location.hash).toBe("");
});
