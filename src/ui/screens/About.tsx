import pkg from "../../../package.json";
import { BottomNav } from "../components/BottomNav";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";

export function About() {
  return (
    <div class="fon">
      <Deco />
      <Header />
      <div class="isi">
        <div class="h">Tentang</div>
        <Card>
          <b>SmartHafiz</b> <span class="sub-gelap">versi {pkg.version}</span>
          <p>Aplikasi murajaah hafazan: baca jawapan dengan suara dan semakan dibuat terus pada peranti anda.</p>
          <p><b>Suara anda tidak dihantar ke internet.</b></p>
        </Card>
        <Card>
          <div class="label-kecil">ATRIBUSI</div>
          <p class="sub-gelap">
            Semakan bacaan menggunakan <b>Tilawa</b> (@tilawa/core, lesen MIT). Model pendengar (spliced-clean-lite)
            dikeluarkan di bawah lesen <b>CC BY 4.0</b> dan dibina daripada: tlog oleh Tarteel (CC-BY), Quranic Universal
            Ayahs oleh QUD Technologies (CC-BY), muaalem dan quran-transcript oleh obadx (MIT), k2-fsa icefall
            (Apache-2.0). Teks rujukan daripada <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil (tanzil.net)</a>.
            Inferens menggunakan ONNX Runtime (MIT).
          </p>
          <p class="sub-gelap">
            Lesen data latihan model: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.
          </p>
          <p class="sub-gelap">
            Teks al-Quran dan fon: KFGQPC Uthmanic Script HAFS (King Fahd Glorious Quran Printing Complex, Madinah),
            teks QPC Hafs melalui API quran.com. Diedarkan percuma tanpa pengubahsuaian.
          </p>
        </Card>
        <div class="pengisi" />
      </div>
      <BottomNav active="about" />
    </div>
  );
}
