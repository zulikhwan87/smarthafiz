import { fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { beforeEach, vi } from "vitest";
import { AppContext, type Route } from "../src/ui/context";
import { Home } from "../src/ui/screens/Home";

vi.mock("../src/data/quran", async (orig) => {
  const m = await orig<typeof import("../src/data/quran")>();
  return { ...m, loadQuran: async () => new m.Quran((await import("../public/data/quran.json")).default.ayahs) };
});

const mount = () => {
  const navigate = vi.fn<(r: Route) => void>();
  const toast = vi.fn<(m: string) => void>();
  render(
    <AppContext.Provider value={{ navigate, toast }}>
      <Home />
    </AppContext.Provider>,
  );
  return { navigate, toast };
};

beforeEach(() => {
  localStorage.clear();
});

test("30 butang juz; Mula dilumpuhkan tanpa pilihan", async () => {
  mount();
  expect(screen.getAllByRole("button", { name: /^\d+$/ })).toHaveLength(30);
  expect((screen.getByRole("button", { name: /Mula Sesi/ }) as HTMLButtonElement).disabled).toBe(true);
});

test("juz 29 + 30 → navigate quiz 10 soalan skop [29,30]", async () => {
  const { navigate } = mount();
  fireEvent.click(screen.getByRole("button", { name: "29" }));
  fireEvent.click(screen.getByRole("button", { name: "30" }));
  const mula = screen.getByRole("button", { name: /Mula Sesi · 10 soalan/ }) as HTMLButtonElement;
  await waitFor(() => expect(mula.disabled).toBe(false));
  fireEvent.click(mula);
  await waitFor(() => expect(navigate).toHaveBeenCalled());
  const r = navigate.mock.calls[0][0];
  expect(r.name).toBe("quiz");
  if (r.name !== "quiz") return;
  expect(r.questions).toHaveLength(10);
  expect(r.questions.every((x) => [29, 30].includes(x.target.juz))).toBe(true);
});
// Penerimaan pautan set (#set=…) diuji dalam app.test.tsx (App mengendalikannya semasa mula dan pada hashchange).
