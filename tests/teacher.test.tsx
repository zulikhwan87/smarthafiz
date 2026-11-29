import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/preact";
import { afterEach, beforeEach, vi } from "vitest";
import { store } from "../src/storage";
import { AppContext, type Route } from "../src/ui/context";
import { Teacher } from "../src/ui/screens/Teacher";

vi.mock("../src/data/quran", async (orig) => {
  const m = await orig<typeof import("../src/data/quran")>();
  return { ...m, loadQuran: async () => new m.Quran((await import("../public/data/quran.json")).default.ayahs) };
});
vi.mock("qrcode", () => ({ default: { toDataURL: vi.fn(async () => "data:image/png;base64,QR") } }));

const mount = () => {
  const navigate = vi.fn<(r: Route) => void>();
  const toast = vi.fn<(m: string) => void>();
  render(
    <AppContext.Provider value={{ navigate, toast }}>
      <Teacher />
    </AppContext.Provider>,
  );
  return { navigate, toast };
};

const pick = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const tambah = () => fireEvent.click(screen.getByRole("button", { name: /^Tambah/ }));
const ready = () => waitFor(() => expect((screen.getByLabelText("Surah") as HTMLSelectElement).disabled).toBe(false));

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("cipta set: tajuk + tambah soalan muncul dalam senarai dengan pratonton", async () => {
  mount();
  await ready();
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "  Ujian 1  " } });
  pick("Jenis", "surah");
  pick("Surah", "78");
  pick("Ayat", "1");
  expect(document.querySelector(".quran")).toBeTruthy();
  tambah();
  expect(screen.getByText(/1 · An-Naba' : 1/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  expect(store.mySets()).toEqual([{ v: 1, title: "Ujian 1", items: [{ kind: "surah", s: 78, a: 1 }] }]);
});

test("tajuk wajib; had 60 aksara", async () => {
  const { toast } = mount();
  await ready();
  expect((screen.getByLabelText("Tajuk set") as HTMLInputElement).maxLength).toBe(60);
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  expect(store.mySets()).toEqual([]);
  expect(toast).toHaveBeenCalledWith(expect.stringMatching(/tajuk/i));
});

test("sambung: ayat 1 tidak boleh dipilih", async () => {
  mount();
  await ready();
  pick("Jenis", "sambung");
  pick("Surah", "78");
  const opts = within(screen.getByLabelText("Ayat")).getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
  expect(opts).not.toContain("1");
  expect(opts[0]).toBe("2");
  expect(opts).toHaveLength(40 - 1);
});

test("lengkapkan: ayat pendek (<5 perkataan) dinotakan dan tidak boleh ditambah", async () => {
  mount();
  await ready();
  pick("Jenis", "lengkapA");
  pick("Surah", "112");
  pick("Ayat", "1");
  expect(screen.getByText(/terlalu pendek/i)).toBeTruthy();
  expect((screen.getByRole("button", { name: /^Tambah/ }) as HTMLButtonElement).disabled).toBe(true);
});

test("lengkapB: klik perkataan tukar sorok; minimum 1; hujung tidak boleh; disimpan pada item", async () => {
  mount();
  await ready();
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "B" } });
  pick("Jenis", "lengkapB");
  pick("Surah", "2");
  pick("Ayat", "255");
  const words = () => screen.getAllByRole("button", { name: /^Perkataan \d+/ });
  const n = words().length;
  expect(n).toBeGreaterThan(5);
  expect((words()[0] as HTMLButtonElement).disabled).toBe(true);
  expect((words()[n - 1] as HTMLButtonElement).disabled).toBe(true);
  const hid = () => words().filter((w) => w.getAttribute("aria-pressed") === "true").map((w) => words().indexOf(w) + 1);
  const def = hid();
  expect(def.length).toBeGreaterThanOrEqual(1);
  // semua tunjuk kecuali satu
  for (const i of def.slice(1)) fireEvent.click(words()[i - 1]);
  expect(hid()).toEqual([def[0]]);
  fireEvent.click(words()[def[0] - 1]); // cuba tunjuk yang terakhir -> ditolak
  expect(hid()).toEqual([def[0]]);
  const other = def[0] === 2 ? 3 : 2;
  fireEvent.click(words()[other - 1]);
  expect(hid()).toEqual([def[0], other].sort((a, b) => a - b));
  tambah();
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  const item = store.mySets()[0].items[0];
  expect(item.kind).toBe("lengkapB");
  expect(item.hidden).toEqual([def[0], other].sort((a, b) => a - b));
});

test("naik/turun/padam soalan", async () => {
  store.saveMySet({ v: 1, title: "S", items: [{ kind: "surah", s: 1, a: 1 }, { kind: "surah", s: 2, a: 1 }, { kind: "surah", s: 3, a: 1 }] });
  mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit S/ }));
  await ready();
  const rows = () => Array.from(document.querySelectorAll(".senarai .item")).map((r) => r.textContent ?? "");
  fireEvent.click(screen.getByRole("button", { name: "Naikkan soalan 2" }));
  expect(rows()[0]).toMatch(/Al-Baqarah/);
  fireEvent.click(screen.getByRole("button", { name: "Turunkan soalan 2" }));
  expect(rows()[2]).toMatch(/Al-Fatihah/);
  fireEvent.click(screen.getByRole("button", { name: "Padam soalan 1" }));
  expect(rows()).toHaveLength(2);
  expect((screen.getByRole("button", { name: "Naikkan soalan 1" }) as HTMLButtonElement).disabled).toBe(true);
});

test("30 soalan: Tambah dilumpuhkan dengan nota", async () => {
  store.saveMySet({ v: 1, title: "Penuh", items: Array.from({ length: 30 }, () => ({ kind: "surah" as const, s: 1, a: 1 })) });
  mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit Penuh/ }));
  await ready();
  expect((screen.getByRole("button", { name: /^Tambah/ }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText("Maksimum 30 soalan")).toBeTruthy();
});

test("kongsi: pautan, salin, WhatsApp, QR", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  store.saveMySet({ v: 1, title: "Kongsi Ini", items: [{ kind: "surah", s: 78, a: 1 }] });
  const { toast } = mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit Kongsi Ini/ }));
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Kongsi set/ }));
  const input = (await screen.findByLabelText("Pautan set")) as HTMLInputElement;
  await waitFor(() => expect(input.value).not.toBe(""));
  expect(input.value.startsWith(`${location.origin}${location.pathname}#set=`)).toBe(true);
  const wa = screen.getByRole("link", { name: /WhatsApp/ }) as HTMLAnchorElement;
  expect(wa.href).toBe("https://wa.me/?text=" + encodeURIComponent(`Kongsi Ini\n${input.value}`));
  const qr = await screen.findByAltText("Kod QR set");
  expect(qr.getAttribute("src")).toContain("data:image/png");
  fireEvent.click(screen.getByRole("button", { name: "Salin" }));
  await waitFor(() => expect(toast).toHaveBeenCalledWith("Pautan disalin"));
  expect(writeText).toHaveBeenCalledWith(input.value);
});

test("Cuba set ini membuka kuiz dengan tajuk sebagai label", async () => {
  store.saveMySet({ v: 1, title: "Cuba", items: [{ kind: "surah", s: 78, a: 1 }, { kind: "sambung", s: 78, a: 2 }] });
  const { navigate } = mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit Cuba/ }));
  await ready();
  fireEvent.click(screen.getByRole("button", { name: "Cuba set ini" }));
  await waitFor(() => expect(navigate).toHaveBeenCalled());
  const r = navigate.mock.calls[0][0];
  expect(r.name).toBe("quiz");
  if (r.name === "quiz") {
    expect(r.scopeLabel).toBe("Cuba");
    expect(r.questions).toHaveLength(2);
  }
});

test("senarai set: Padam (dengan pengesahan), Set baharu", async () => {
  store.saveMySet({ v: 1, title: "A", items: [] });
  mount();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: /Padam set A/ }));
  expect(confirm).toHaveBeenCalledWith('Padam set "A"?');
  expect(store.mySets()).toHaveLength(1);
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: /Padam set A/ }));
  expect(store.mySets()).toEqual([]);
  expect(screen.getByLabelText("Tajuk set")).toBeTruthy();
});

test("tajuk bertembung dengan set lain ditolak (baharu dan namakan semula)", async () => {
  store.saveMySet({ v: 1, title: "A", items: [{ kind: "surah", s: 1, a: 1 }] });
  store.saveMySet({ v: 1, title: "B", items: [] });
  const { toast } = mount();
  fireEvent.click(screen.getByRole("button", { name: "+ Set baharu" }));
  await ready();
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: " A " } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  expect(toast).toHaveBeenCalledWith("Tajuk ini sudah digunakan untuk set lain");
  expect(store.mySets().find((x) => x.title === "A")!.items).toHaveLength(1);
  expect(screen.getByLabelText("Tajuk set")).toBeTruthy();
  // namakan semula B -> A
  vi.spyOn(window, "confirm").mockReturnValue(true); // buang draf yang gagal disimpan
  fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
  fireEvent.click(screen.getByRole("button", { name: /Edit B/ }));
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "A" } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  expect(store.mySets().map((x) => x.title).sort()).toEqual(["A", "B"]);
  // simpan semula dengan tajuk sendiri tidak ditolak
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "B" } });
  fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
  expect(toast).toHaveBeenCalledWith("Set disimpan");
});

test("ShareSheet: render semula induk tidak menjana pautan/QR lagi", async () => {
  const QRCode = (await import("qrcode")).default;
  const spy = QRCode.toDataURL as unknown as ReturnType<typeof vi.fn>;
  spy.mockClear();
  store.saveMySet({ v: 1, title: "Sekali", items: [{ kind: "surah", s: 78, a: 1 }] });
  mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit Sekali/ }));
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Kongsi set/ }));
  await screen.findByAltText("Kod QR set");
  expect(spy).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Simpan" })); // induk render semula, kandungan sama
  await new Promise((r) => setTimeout(r, 20));
  expect(spy).toHaveBeenCalledTimes(1);
});

test("Kembali dengan perubahan belum disimpan → minta buang; tanpa perubahan → terus", async () => {
  store.saveMySet({ v: 1, title: "K", items: [{ kind: "surah", s: 78, a: 1 }] });
  mount();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: /Edit K/ }));
  await ready();
  fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.getByText("Set saya")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Edit K/ }));
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "K2" } });
  fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
  expect(confirm).toHaveBeenCalledWith("Buang perubahan yang belum disimpan?");
  expect(screen.getByLabelText("Tajuk set")).toBeTruthy();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
  expect(screen.getByText("Set saya")).toBeTruthy();
  expect(store.mySets().map((x) => x.title)).toEqual(["K"]);
});

test("butang senarai: teks kelihatan 'Edit'/'Padam', aria-label mengandungi tajuk", () => {
  store.saveMySet({ v: 1, title: "Tajuk Panjang Sekali", items: [] });
  mount();
  const edit = screen.getByRole("button", { name: "Edit Tajuk Panjang Sekali" });
  const padam = screen.getByRole("button", { name: "Padam set Tajuk Panjang Sekali" });
  expect(edit.textContent).toBe("Edit");
  expect(padam.textContent).toBe("Padam");
});

test("lengkapB: sorokan lalai di tengah ayat", async () => {
  mount();
  await ready();
  pick("Jenis", "lengkapB");
  pick("Surah", "2");
  pick("Ayat", "255");
  const words = screen.getAllByRole("button", { name: /^Perkataan \d+/ });
  const n = words.length;
  const hid = words.filter((w) => w.getAttribute("aria-pressed") === "true").map((w) => words.indexOf(w) + 1);
  const len = n >= 8 ? 3 : 2;
  const start = Math.floor((n - len) / 2) + 1;
  expect(hid).toEqual(Array.from({ length: len }, (_, i) => start + i));
});

test("ShareSheet ditutup bila set disunting selepas dikongsi (tidak berkongsi keadaan belum disimpan)", async () => {
  store.saveMySet({ v: 1, title: "Kongsi", items: [{ kind: "surah", s: 78, a: 1 }] });
  mount();
  fireEvent.click(screen.getByRole("button", { name: /Edit Kongsi/ }));
  await ready();
  fireEvent.click(screen.getByRole("button", { name: /Kongsi set/ }));
  await screen.findByLabelText("Pautan set");
  fireEvent.input(screen.getByLabelText("Tajuk set"), { target: { value: "Kongsi Berubah" } });
  expect(screen.queryByLabelText("Pautan set")).toBeNull();
  expect(screen.queryByText(/Kongsi: Kongsi Berubah/)).toBeNull();
});
