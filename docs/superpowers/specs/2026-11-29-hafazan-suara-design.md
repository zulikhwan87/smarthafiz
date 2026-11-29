# Reka Bentuk: SmartHafiz — Game Murajaah Al-Quran dengan Suara

Tarikh: 2026-11-29 · Status: draf untuk kelulusan

## 1. Niat dan sebab

Guru tahfiz mahu alat untuk pelajar (umur 14–18) **menguji hafazan sendiri (murajaah)**. Konsepnya seperti app Shafawi
(soalan ayat rawak dari Mushaf), tetapi **pelajar menjawab dengan membaca ayat menggunakan suara**, dan app menyemak
bacaan itu secara automatik. Guru juga mahu boleh **mencipta set soalan sendiri** (ayat pilihan, jenis soalan yang
ditetapkan) dan memberikannya kepada pelajar selepas set itu lengkap.

Ini murajaah (menguji hafalan lama), bukan tasmik (hafalan baharu).

## 2. Matlamat, bukan-matlamat, anti-matlamat

**Matlamat**
- Pelajar memilih juz (satu atau lebih daripada 30 juz) dan menjawab sesi soalan rawak.
- Empat jenis soalan bersuara + satu jenis klik (lihat §5).
- Bacaan disemak di peranti, perkataan demi perkataan, dengan maklum balas langsung (hijau/merah).
- Markah dilihat oleh pelajar sendiri; ayat yang tersilap disimpan ke Catatan Murajaah.
- Guru mencipta set soalan sendiri dan berkongsi melalui pautan/QR.
- Berfungsi tanpa internet selepas kali pertama dimuatkan.

**Bukan matlamat (versi ini)**
- Tiada log masuk, tiada pelayan, tiada papan markah guru.
- Tiada penilaian tajwid/makhraj (Tilawa belum menyokongnya untuk tujuan ini).
- Tiada App Store / Play Store (boleh dibungkus dengan Capacitor kemudian).
- Tiada soalan "cari kedudukan dalam halaman Mushaf" seperti Shafawi.

**Anti-matlamat (gagal walaupun "berfungsi")**
- Teks al-Quran yang salah atau tidak tepat walau satu huruf.
- App menanda bacaan betul sebagai salah dengan kerap sehingga pelajar hilang kepercayaan — lebih baik terlepas
  satu kesilapan daripada menuduh bacaan betul sebagai salah.
- Suara pelajar dihantar ke internet.

## 3. Kekangan

- **Enjin suara:** `@tilawa/core` 1.0.0-rc.1 (MIT), berjalan di browser dengan `onnxruntime-web`. API masih calon
  keluaran; kunci versi.
- **Data:** `@tilawa/core/assets/ref-v2.json` — 6,236 ayat, riwayat Hafs, teks Uthmani dipecah ikut perkataan
  (dari Tanzil). Tiada medan juz atau nama surah; perlu jadual tambahan.
- **Atribusi:** model dilatih atas data CC-BY (Tarteel, QUD); teks dari Tanzil. Halaman "Tentang" mesti memaparkan
  notis dari `NOTICE.md` pakej Tilawa.
- **Mikrofon perlukan HTTPS** (GitHub Pages memenuhi ini). Di iOS, `prepareMicrophone()` mesti dipanggil segerak dalam
  pengendali klik.
- **Saiz model:** penuh ~68 MB, lite ~25 MB (Tilawa pilih auto; iPhone/iPad dapat lite). Dimuat turun sekali, disimpan
  dalam Cache API.
- **Suara 14–18 tahun:** Tilawa tidak menyokong suara kanak-kanak secara rasmi. Prototaip diuji oleh guru dan berjaya;
  belum diuji secara meluas dengan pelajar perempuan/suara bernada tinggi. Lihat risiko §10.

- **Peranti sasaran** (diputuskan oleh guru): telefon Android (termasuk murah) dan tablet Android. Susun atur responsif
  untuk semua saiz skrin, menegak dan melintang. Model Tilawa **lite** dihoskan sendiri bersama app untuk luar talian
  sebenar. Ujian lapangan wajib: sekurang-kurangnya satu telefon Android murah dan satu tablet.

## 4. Pendekatan (yang dipertimbangkan)

| Pendekatan | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **A. Web app (PWA) di GitHub Pages** | Percuma, kongsi pautan, laluan paling stabil untuk Tilawa (demo rasminya web), boleh luar talian | Tiada di app store | **Dipilih oleh guru** |
| B. App asli (React Native) | Ada di app store | Sokongan RN Tilawa masih eksperimen, belum diuji di peranti; kos Apple USD 99/tahun | Ditolak |
| C. PWA kemudian dibungkus Capacitor | Kod sama masuk store | Hanya lanjutan A | Pilihan masa depan |

**Perkongsian set guru:**

| Pendekatan | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **A. Set dikodkan dalam pautan / QR** | Tiada pelayan, tiada log masuk, percuma | Ubah set = hantar pautan baharu; guru tak nampak markah | **Dipilih** — guru siapkan set lengkap dahulu sebelum diberi |
| B. Set dalam pangkalan data dengan kod pendek | Boleh ubah tanpa hantar semula; asas papan markah | Perlu pelayan, akaun guru, internet | Ditolak untuk versi ini |

## 5. Jenis soalan (ditetapkan oleh guru)

Semua soalan dijana automatik dari data al-Quran, atau dipilih ayatnya oleh guru (§7).

1. **Sambung ayat** *(suara)* — tunjuk ayat N; pelajar baca ayat N+1. Ayat terakhir surah tidak dipilih sebagai soalan.
2. **Lengkapkan ayat (a)** *(suara)* — tunjuk ~⅓ perkataan awal ayat; pelajar baca baki ayat. Kesilapan pada perkataan
   yang ditunjuk diabaikan.
3. **Lengkapkan ayat (b)** *(suara)* — ayat dengan 2–3 perkataan di tengah disorok; pelajar baca ayat penuh.
   Hanya ayat ≥ 5 perkataan untuk (a) dan (b).
4. **Tentukan surah** *(klik, bukan suara)* — tunjuk satu ayat tanpa nombor/nama; 4 pilihan nama surah. Pilihan salah
   diambil dari surah lain dalam skop juz yang sama; jika skop ada kurang daripada 4 surah (cth. Juz 2), tambah dari
   surah yang paling hampir di luar skop. *(keputusan pembina)*

**Ayat panjang** *(keputusan pembina)*: soalan rawak bersuara hanya memilih ayat ≤ 40 perkataan. Guru boleh memilih
mana-mana ayat dalam set sendiri. Lengkapkan (a) menunjukkan ⅓ perkataan awal, maksimum 8 perkataan.

*Prototaip telah mengesahkan jenis 1–4 berfungsi di Mac.*

## 6. Aliran pelajar

1. **Utama:** pilih juz (boleh pilih beberapa), atau buka set guru (dari pautan).
2. **Sesi:** 10 soalan (soalan rawak bercampur jenis 1–4; set guru dimainkan penuh ikut susunan guru).
3. **Soalan bersuara:** tekan 🎤 → baca → perkataan bertukar hijau/merah secara langsung → berhenti auto 1.5 s selepas
   perkataan terakhir, atau tekan ⏹. Butang **Bantuan** dedahkan perkataan pertama yang tersorok (−1 bintang).
   Butang **Langkau**.
4. **Markah setiap soalan:** 3⭐ tiada kesilapan disahkan; 2⭐ 1–2 kesilapan; 1⭐ lebih, atau bacaan tidak habis;
   0⭐ dilangkau. Tentukan surah: betul 3⭐, salah 0⭐.
5. **Akhir sesi:** jumlah bintang, senarai soalan dengan kesilapan, butang "Simpan ke Catatan".
6. **Catatan Murajaah:** setiap entri = ayat + jenis soalan yang tersilap. Sesi ulangan guna jenis yang sama. Entri
   keluar automatik selepas 3⭐ dalam ulangan, atau dipadam sendiri oleh pelajar. *(keputusan pembina)*
7. **Pencapaian:** sejarah sesi (tarikh, skop, markah).

Pemetaan kesilapan Tilawa: hanya `checker` berkeadaan `confirmed` dikira; `resolved` (pelajar membetulkan sendiri)
tidak dikira; `uncertain` diabaikan. Kelas: `wrong_word` (salah), `omitted_word` (tertinggal), `added_word` (tambahan),
`skipped_passage` (terlangkau). Kelas sebutan (`short_vowel`, dll.) tidak dipaparkan.

## 7. Aliran guru (cipta set)

Akses melalui tab **Guru** dalam app yang sama (tiada kata laluan — set hanya disimpan dalam peranti guru sehingga
dikongsi).

1. Cipta set: nama set + senarai soalan.
2. Tambah soalan: pilih **jenis** (1–4) → pilih **surah** → pilih **ayat** → pratonton. Untuk jenis (b), guru boleh
   terima perkataan tersorok yang dijana atau pilih sendiri perkataan yang disorok.
3. Susun semula / padam / ubah soalan.
4. **Kongsi:** jana pautan (set dikodkan dalam URL fragment `#set=…`, dimampatkan) dan kod QR.
5. Pelajar buka pautan → set disimpan dalam app mereka dan muncul di senarai "Set daripada guru".
6. Set boleh diubah dalam peranti guru; perubahan memerlukan pautan baharu.
7. Had 30 soalan setiap set supaya muat dalam satu kod QR yang mudah diimbas. *(keputusan pembina)*

## 8. Simpanan dan luar talian

- Semua data pelajar (sejarah, catatan, set diterima) dalam `localStorage`/IndexedDB peranti.
- PWA dengan service worker: cache app shell, `ref-v2.json`, fail ORT `.wasm/.mjs` dihos sendiri, dan model Tilawa
  (cache Tilawa sendiri).
- Fail runtime ORT **mesti dihos sendiri** (`wasmPaths`) — prototaip mendapati versi di tilawa.dev tidak sepadan
  dengan `onnxruntime-web` yang dipasang.
- Model: buat masa ini dimuat dari `tilawa.dev`; dihos sendiri di GitHub Pages jika saiz membenarkan (lihat
  `docs/self-hosting.md` Tilawa).

## 9. Data tambahan yang perlu dibina

- **Teks paparan Mushaf Madinah** (cadangan, disahkan bersama kelulusan dokumen ini): teks Uthmani Hafs dengan tanda waqaf, dipaparkan dengan fon
  KFGQPC Uthmanic Hafs, dipecah ikut perkataan. `ref-v2.json` Tilawa kekal digunakan **hanya untuk semakan suara**.
  Kedua-duanya dihubungkan melalui `surah:ayat:nombor perkataan`. Skrip semakan automatik mesti mengesahkan
  bilangan perkataan setiap ayat sama untuk semua 6,236 ayat; ayat yang tidak sepadan dipetakan secara manual.
  Sumber teks dan lesennya dipilih pembina (cth. QUL / Tanzil), dan teks disemak oleh guru sebelum pelancaran.
- **Jadual 30 juz** (ayat permulaan setiap juz) — dari metadata Tanzil (`quran-data`).
- **Nama surah 114** dalam rumi Malaysia (cth. "Al-Ikhlas", "Asy-Syams") dan Arab.
- Disemak sekali dengan Mushaf oleh guru.

## 10. Risiko

1. **Ketepatan suara pelajar perempuan / bernada tinggi** — belum diuji. Mitigasi: ujian lapangan dengan pelajar
   sebelum pelancaran; butang "Laporkan: saya baca betul" yang menyediakan teks ringkas (ayat, kesilapan dikesan,
   peranti/model) untuk dikongsi melalui WhatsApp kepada guru. Tiada rakaman suara. *(keputusan pembina)*
2. **Lengkapkan (a)** bermula di tengah ayat — berfungsi dalam ujian guru; dibina seperti dispesifikasikan
   (kesilapan pada perkataan yang ditunjuk diabaikan). Jalan keluar jika gagal di lapangan: minta pelajar baca dari
   awal ayat.
3. **API Tilawa rc** mungkin berubah — kunci versi tepat.
4. **Telefon lama / RAM rendah** — Tilawa auto guna model lite; perlu diuji pada telefon Android murah.

## 11. Identiti visual (diluluskan oleh guru — lakaran v2)

Nama app: **SmartHafiz**. Rujukan muktamad: `mockup/lakaran-v2.html` (gaya pop ceria, mesra remaja). Lakaran v1
(gaya biru "Education") telah digantikan.

- **Latar:** gradien ungu → magenta → merah jambu (~#8B3FF0 → #C13FD9 → #E2489F) dengan cahaya lembut merah jambu/cyan.
- **Pengepala:** jalur kuning neon (~#FFF200) dengan logo "SmartHafiz" merah jambu tebal (~#FF2E9A) + ikon 🎤.
- **Butang utama:** kuning neon, tulisan merah jambu, kesan timbul 3D (bayang bawah). Butang sekunder: garis putih.
  Butang mikrofon: bulat merah jambu dengan cahaya berlapis.
- **Kad:** putih, sudut sangat bulat, bayang ungu di bawah. Label kecil dalam merah jambu.
- **Belon cakap** putih untuk mesej ceria ("Jom murajaah! 🔥", "Mendengar…", "MasyaAllah! 🎉").
- **Hiasan:** bintang ⭐, api 🔥, kilauan ✨ bercahaya di tepi skrin — tidak menutup kandungan.
- **Fon antara muka:** Baloo 2 (tebal, bulat). **Teks al-Quran** kekal fon KFGQPC di atas kad putih — tiada teks
  al-Quran terus di atas latar berwarna.
- **Warna fungsi:** hijau (~#22C55E) = betul, merah (~#F43F5E) = salah, kuning = bintang/kemajuan. Merah jambu ialah
  warna jenama, bukan tanda salah.
- Tiada watak kartun manusia (maskot boleh ditambah kemudian atas permintaan guru).
- Tablet melintang: ayat di kiri, mikrofon dan kawalan di kanan.

## 12. Diserahkan kepada pembina

- Framework UI (cadangan: Vite + JS/TS ringkas atau Preact), struktur fail; butiran visual ikut §11.
- Format pengekodan set dalam URL dan perpustakaan QR.
- Ujian automatik untuk penjana soalan, pemarkahan dan pengekodan set.
