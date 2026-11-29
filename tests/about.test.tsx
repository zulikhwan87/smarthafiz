import { render } from "@testing-library/preact";
import { About } from "../src/ui/screens/About";

test("Tentang: atribusi penuh dan pautan lesen", () => {
  const { container } = render(<About />);
  const text = container.textContent ?? "";
  for (const w of ["Tarteel", "QUD", "Tanzil", "icefall", "MIT", "Suara anda tidak dihantar ke internet."]) expect(text).toContain(w);
  const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
  expect(hrefs).toContain("https://tanzil.net");
  expect(hrefs).toContain("https://creativecommons.org/licenses/by/4.0/");
});
