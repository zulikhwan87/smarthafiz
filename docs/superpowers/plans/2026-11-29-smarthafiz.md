# SmartHafiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bina SmartHafiz — PWA murajaah al-Quran untuk pelajar 14–18 tahun yang menjawab soalan hafazan dengan suara (disemak di peranti oleh Tilawa), dengan set soalan guru dikongsi melalui pautan/QR.

**Architecture:** App satu halaman Vite + TypeScript + Preact. Logik tulen (data, penjana soalan, pemarkahan, pengurang acara Tilawa, storan, kodek set) berada dalam modul kecil yang diuji dengan Vitest tanpa model; UI nipis di atasnya. Teks paparan Mushaf Madinah (QPC Hafs) dan `ref-v2.json` Tilawa digabung semasa *build* menjadi satu fail `quran.json` yang dipetakan perkataan-ke-perkataan. Model Tilawa lite, fail ORT dan semua aset dihos sendiri dan di-cache oleh service worker.

**Tech Stack:** Vite 5, TypeScript, Preact, Vitest + @testing-library/preact (jsdom), `@tilawa/core@1.0.0-rc.1` (versi tepat), `onnxruntime-web` (versi yang dipasang, fail dihos sendiri), `vite-plugin-pwa`, `qrcode`, fon KFGQPC Uthmanic Script HAFS + Baloo 2.

**Spec:** `hafazan-suara/docs/superpowers/specs/2026-11-29-hafazan-suara-design.md`. Rujukan rupa: `hafazan-suara/mockup/lakaran-v2.html`. Prototaip rujukan (cara kerja Tilawa, middleware ORT): `hafazan-suara-spike/main.js`, `hafazan-suara-spike/vite.config.js`.

## Global Constraints

- Root projek: `/Users/elhumawy/Desktop/Infografik Hafs/hafazan-suara/` (repo git sendiri, dicipta dalam Task 1). Semua laluan di bawah relatif kepada root ini.
- `@tilawa/core` dikunci pada `1.0.0-rc.1` (tiada `^`).
- Riwayat Hafs. Teks al-Quran tidak boleh diubah walau satu huruf; teks paparan datang dari sumber QPC Hafs, bukan ditaip tangan.
- Tiada pelayan, tiada log masuk, suara tidak keluar dari peranti. Semua data pengguna dalam `localStorage`.
- Mikrofon: `prepareMicrophone()` dipanggil segerak di dalam pengendali klik.
- Hanya acara `checker` berkeadaan `confirmed` dikira kesilapan; `resolved` tidak dikira; `uncertain` diabaikan. Kelas yang dikira: `wrong_word`, `omitted_word`, `added_word`, `skipped_passage`. Kelas sebutan tidak dipaparkan.
- Markah soalan suara: 3⭐ tiada kesilapan disahkan dan bacaan habis; 2⭐ 1–2 kesilapan; 1⭐ >2 kesilapan atau bacaan tidak habis; 0⭐ dilangkau; Bantuan −1⭐ (minimum 1 jika tidak dilangkau). Tentukan surah: betul 3⭐, salah 0⭐.
- Sesi rawak 10 soalan; set guru dimainkan penuh mengikut susunan; set guru maksimum 30 soalan.
- Soalan rawak bersuara: ayat ≤ 40 perkataan. Lengkapkan (a)/(b): ayat ≥ 5 perkataan. Lengkapkan (a) tunjuk ⅓ perkataan awal, minimum 2, maksimum 8. Lengkapkan (b) sorok 3 perkataan berturut di tengah jika ayat ≥ 8 perkataan, jika tidak 2; tidak menyorok perkataan pertama atau terakhir. Sambung ayat tidak memilih ayat terakhir surah.
- Tentukan surah: 4 pilihan; pilihan salah dari surah lain dalam skop juz; jika kurang, tambah dari surah paling hampir (nombor surah) di luar skop.
- Catatan Murajaah: entri = `{surah, ayah, kind}`; keluar automatik selepas 3⭐ dalam ulangan.
- Model: sentiasa `tier: "lite"` (`spliced-clean-lite@1-int8`), dihos sendiri — satu model untuk semua peranti supaya tingkah laku konsisten dan saiz kecil.
- Gaya: ikut `mockup/lakaran-v2.html` — latar gradien ungu→magenta→merah jambu, pengepala kuning neon `#FFF200`, jenama merah jambu `#FF2E9A`, betul `#22C55E`, salah `#F43F5E`, fon UI Baloo 2, teks al-Quran fon KFGQPC sentiasa di atas kad putih.
- Bahasa antara muka: Bahasa Melayu.
- Sasaran peranti: telefon & tablet Android (Chrome), susun atur responsif menegak/melintang.

## Review Focus

1. **Ayat berulang di banyak tempat** (cth. فَبِأَيِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ dalam Ar-Rahman) — pelajar baca betul tetapi Tilawa mengunci lokasi lain; jangkaan: hanya lokasi yang sepadan dengan soalan dikira, dan tiada kesilapan palsu. Ujian dalam Task 4.
2. **Pelajar diam atau berhenti separuh ayat** — jangkaan: tiada tergantung; selepas 8 s tanpa kemajuan sesi tamat sendiri dengan 1⭐ "bacaan tidak habis". Ujian dalam Task 4.
3. **Mikrofon ditolak / tiada** — jangkaan: mesej BM yang jelas dan pelajar boleh Langkau; app tidak rosak. Ujian dalam Task 8.
4. **Pautan set rosak / terpotong / versi lain** — jangkaan: mesej "Pautan set tidak sah", tiada crash, set lama tidak terpadam. Ujian dalam Task 6.
5. **Skop juz dengan < 4 surah** (cth. Juz 2) dan **ayat panjang dalam set guru** (cth. 2:282) — jangkaan: 4 pilihan tetap muncul; ayat panjang boleh dibaca (kad boleh skrol). Ujian dalam Task 3.

---

## File Structure

```
hafazan-suara/
  package.json, vite.config.ts, tsconfig.json, vitest.config.ts, index.html
  scripts/build-quran-data.mjs        # gabung teks QPC + ref-v2 → public/data/quran.json
  data/raw/qpc-hafs-words.json        # teks paparan mentah (dimuat turun, Task 2)
  data/word-map-overrides.json        # pembetulan ayat yang bilangan perkataan berbeza
  public/data/quran.json              # output build (dikomit)
  public/fonts/                       # KFGQPC + Baloo 2
  public/ort/                         # fail onnxruntime-web (disalin skrip postinstall)
  public/tilawa/v1/...                # cermin aset Tilawa (model lite, reference)
  src/data/juz.ts, surah.ts, quran.ts
  src/questions/types.ts, generate.ts
  src/scoring.ts
  src/voice/reducer.ts, session.ts
  src/storage.ts
  src/sets/codec.ts
  src/ui/theme.css, App.tsx, components/*.tsx, screens/*.tsx
  tests/*.test.ts(x)
```

---

### Task 1: Rangka projek, jadual juz dan nama surah

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `.gitignore`
- Create: `src/data/juz.ts`, `src/data/surah.ts`
- Test: `tests/juz.test.ts`, `tests/surah.test.ts`

**Interfaces:**
- Produces: `JUZ_START: ReadonlyArray<[surah: number, ayah: number]>` (30 entri), `juzOf(surah: number, ayah: number): number`, `SURAH: ReadonlyArray<{ no: number; rumi: string; arab: string; ayat: number }>` (114 entri, indeks 0 = surah 1), `surahName(no: number): string`.

- [ ] **Step 1: Rangka.** `git init` di root; `npm create vite` (template `preact-ts`); pasang `@tilawa/core@1.0.0-rc.1 onnxruntime-web vite-plugin-pwa qrcode` dan dev `vitest jsdom @testing-library/preact @types/qrcode`. Tambah skrip npm `postinstall` yang menyalin `node_modules/onnxruntime-web/dist/ort-wasm-*.{wasm,mjs}` ke `public/ort/`. Salin middleware `raw-ort` dari `hafazan-suara-spike/vite.config.js` ke `vite.config.ts` (laluan `/ort/` → `public/ort/` mentah; tanpanya Vite dev menukar import `.mjs` dan ORT gagal). `.gitignore`: `node_modules`, `dist`, `public/ort`.

- [ ] **Step 2: Tulis ujian gagal**

```ts
// tests/juz.test.ts
import { JUZ_START, juzOf } from "../src/data/juz";
test("30 permulaan juz", () => expect(JUZ_START.length).toBe(30));
test.each([[1,1,1],[2,141,1],[2,142,2],[2,253,3],[11,5,11],[11,6,12],[18,74,15],[18,75,16],[67,1,29],[77,50,29],[78,1,30],[114,6,30]])
  ("juzOf(%i,%i) = %i", (s,a,j) => expect(juzOf(s,a)).toBe(j));
// tests/surah.test.ts
import { SURAH, surahName } from "../src/data/surah";
test("114 surah, jumlah ayat 6236", () => {
  expect(SURAH.length).toBe(114);
  expect(SURAH.reduce((n,x)=>n+x.ayat,0)).toBe(6236);
});
test("nama rumi", () => { expect(surahName(1)).toBe("Al-Fatihah"); expect(surahName(112)).toBe("Al-Ikhlas"); expect(surahName(91)).toBe("Asy-Syams"); expect(surahName(114)).toBe("An-Nas"); });
```

- [ ] **Step 3: Jalankan — gagal.** `npx vitest run tests/juz.test.ts tests/surah.test.ts` → FAIL (modul tiada).

- [ ] **Step 4: Laksana.** `JUZ_START` (metadata Tanzil): `1:1, 2:142, 2:253, 3:93, 4:24, 4:148, 5:82, 6:111, 7:88, 8:41, 9:93, 11:6, 12:53, 15:1, 17:1, 18:75, 21:1, 23:1, 25:21, 27:56, 29:46, 33:31, 36:28, 39:32, 41:47, 46:1, 51:31, 58:1, 67:1, 78:1`. `juzOf` = indeks terakhir yang permulaannya ≤ (surah, ayat), +1. `SURAH`: ejaan rumi lazim Malaysia (gaya "Al-Baqarah", "Ali 'Imran", "Asy-Syu'ara'", juz 30 ikut `NAMA_SURAH` dalam `hafazan-suara-spike/main.js`), nama Arab dan bilangan ayat dari metadata Tanzil.

- [ ] **Step 5: Jalankan — lulus.** Arahan sama → PASS. `npm run dev` membuka halaman kosong tanpa ralat.

- [ ] **Step 6: Commit** — `git add -A && git commit -m "chore: scaffold SmartHafiz with juz and surah tables"`

---

### Task 2: Data al-Quran — teks paparan QPC dipetakan ke ref-v2

**Files:**
- Create: `scripts/build-quran-data.mjs`, `data/raw/qpc-hafs-words.json`, `data/word-map-overrides.json`, `public/data/quran.json`, `public/fonts/` (fon KFGQPC)
- Create: `src/data/quran.ts`
- Test: `tests/build-quran-data.test.ts`, `tests/quran.test.ts`

**Interfaces:**
- Consumes: `juzOf` (Task 1).
- Produces: fail `public/data/quran.json` = `{ v: 1, ayahs: Array<{ s: number; a: number; juz: number; w: string[] }> }` dengan `w.length` == bilangan perkataan `ref-v2` bagi ayat itu. `type Ayah = { s: number; a: number; juz: number; w: string[] }`; `class Quran { ayahs: Ayah[]; get(s: number, a: number): Ayah | undefined; next(x: Ayah): Ayah | undefined /* dalam surah sama sahaja */; inJuz(juz: number[]): Ayah[] }`; `loadQuran(url?: string): Promise<Quran>`; dari skrip: `export function mergeWords(display: Record<string,string[]>, ref: {ayahs:{s:number;a:number;w:string[]}[]}, overrides: Record<string,string[]>): { ayahs: ...; mismatches: string[] }`.

- [ ] **Step 1: Dapatkan teks paparan.** Muat turun teks perkataan-demi-perkataan **QPC Hafs** (Quranic Universal Library, qul.tarteel.ai — set yang dipasangkan dengan fon "KFGQPC Uthmanic Script HAFS") dan fon itu; simpan sebagai `data/raw/qpc-hafs-words.json` dalam bentuk `{"1:1": ["بِسۡمِ","ٱللَّهِ",...], ...}` (buang penanda nombor ayat jika sumber menyertakannya sebagai "perkataan"). Rekod sumber, tarikh dan lesen dalam `data/raw/SOURCE.md`. Salin fail fon ke `public/fonts/`.

- [ ] **Step 2: Tulis ujian gagal**

```ts
// tests/build-quran-data.test.ts
import { mergeWords } from "../scripts/build-quran-data.mjs";
const ref = { ayahs: [{ s:1,a:1,w:["a","b","c","d"] }, { s:1,a:2,w:["e","f"] }] };
test("bilangan sama → guna teks paparan", () => {
  const r = mergeWords({"1:1":["A","B","C","D"],"1:2":["E","F"]}, ref, {});
  expect(r.mismatches).toEqual([]); expect(r.ayahs[0].w).toEqual(["A","B","C","D"]); expect(r.ayahs[0].juz).toBe(1);
});
test("bilangan berbeza tanpa override → dilaporkan", () => {
  expect(mergeWords({"1:1":["A","B","C"],"1:2":["E","F"]}, ref, {}).mismatches).toEqual(["1:1"]);
});
test("override membetulkan", () => {
  const r = mergeWords({"1:1":["A","B","C"],"1:2":["E","F"]}, ref, {"1:1":["A","B","C","D"]});
  expect(r.mismatches).toEqual([]);
});
// tests/quran.test.ts — guna public/data/quran.json sebenar
import data from "../public/data/quran.json";
import { Quran } from "../src/data/quran";
const q = new Quran(data.ayahs);
test("6236 ayat", () => expect(q.ayahs.length).toBe(6236));
test("next tidak melintas surah", () => { expect(q.next(q.get(1,7)!)).toBeUndefined(); expect(q.next(q.get(85,1)!)!.a).toBe(2); });
test("inJuz([30]) bermula 78:1 berakhir 114:6", () => { const j = q.inJuz([30]); expect([j[0].s,j[0].a]).toEqual([78,1]); expect(j.at(-1)!.s).toBe(114); });
test("tanda waqaf wujud dalam teks paparan (2:2)", () => expect(q.get(2,2)!.w.join(" ")).toMatch(/[ۖۗۚۛۙۘ]/));
```

- [ ] **Step 3: Jalankan — gagal.** `npx vitest run tests/build-quran-data.test.ts tests/quran.test.ts` → FAIL.

- [ ] **Step 4: Laksana `mergeWords` dan skrip.** Skrip CLI (`node scripts/build-quran-data.mjs`) membaca `data/raw/qpc-hafs-words.json`, `node_modules/@tilawa/core/assets/ref-v2.json`, `data/word-map-overrides.json`; menulis `public/data/quran.json`; keluar dengan kod 1 dan senarai `s:a` jika `mismatches` tidak kosong. Untuk setiap mismatch, tambah override (kumpulan perkataan paparan yang sepadan satu-satu dengan perkataan ref) sehingga skrip lulus. Laksana `Quran`/`loadQuran` (`fetch` ke `import.meta.env.BASE_URL + "data/quran.json"`).

- [ ] **Step 5: Jalankan — lulus.** `node scripts/build-quran-data.mjs` → "6236 ayat, 0 mismatch"; vitest → PASS.

- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: Mushaf display text mapped word-for-word to Tilawa reference"`

---

### Task 3: Penjana soalan

**Files:**
- Create: `src/questions/types.ts`, `src/questions/generate.ts`
- Test: `tests/generate.test.ts`

**Interfaces:**
- Consumes: `Quran`, `Ayah` (Task 2), `SURAH` (Task 1).
- Produces:
  ```ts
  type Kind = "sambung" | "lengkapA" | "lengkapB" | "surah";
  type Question =
    | { kind: "sambung"; prompt: Ayah; target: Ayah }
    | { kind: "lengkapA"; target: Ayah; shown: number }          // perkataan 1..shown ditunjuk
    | { kind: "lengkapB"; target: Ayah; hidden: number[] }       // indeks 1-based
    | { kind: "surah"; target: Ayah; options: number[] };        // 4 nombor surah, satu = target.s
  type Rng = () => number;
  function makeQuestion(q: Quran, kind: Kind, target: Ayah, scope: number[], rng: Rng): Question; // set guru: ayat dipilih guru, tiada had 40 perkataan
  function randomQuestion(q: Quran, kind: Kind, scope: number[], rng: Rng): Question;
  function randomSession(q: Quran, scope: number[], rng: Rng, count?: number /* 10 */): Question[];
  ```
  Untuk `sambung` dalam `makeQuestion`, `target` ialah ayat yang mesti dibaca dan `prompt` = ayat sebelumnya.

- [ ] **Step 1: Tulis ujian gagal** (guna `Quran` sebenar dan `rng` berbenih, cth. mulberry32)

```ts
test("sambung: target = ayat selepas prompt, bukan ayat terakhir surah", ...)       // 500 lelaran, skop [30]
test("ayat rawak bersuara ≤ 40 perkataan; lengkap ≥ 5", ...)                         // 500 lelaran, skop [1..30]
test("lengkapA: shown = clamp(round(n/3), 2, 8)", () => { /* target 2:282 via makeQuestion → shown 8 */ })
test("lengkapB: 3 berturut jika n≥8 selain 2; bukan pertama/terakhir", ...)
test("surah: 4 pilihan unik, mengandungi target.s", ...)
test("surah skop [2] (hanya Al-Baqarah) masih 4 pilihan, yang lain ialah surah 1,3,4", () => {
  const qn = randomQuestion(q, "surah", [2], rng); expect(qn.options.sort((a,b)=>a-b)).toEqual([1,2,3,4]);
})
test("randomSession: 10 soalan, semua dalam skop, campuran jenis", ...)
test("makeQuestion menerima 2:282 (128 perkataan) untuk set guru", ...)
```

- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/generate.test.ts` → FAIL.

- [ ] **Step 3: Laksana** mengikut nilai dalam Global Constraints. Pengisian pilihan surah: surah lain dalam skop dahulu (rawak), kemudian surah di luar skop disusun mengikut `|no − target.s|` menaik. `randomSession`: jenis dipilih rawak sama rata; tiada ayat sasaran berulang dalam satu sesi.

- [ ] **Step 4: Jalankan — lulus.** → PASS.

- [ ] **Step 5: Commit** — `git commit -am "feat: question generator for four question kinds"` (tambah fail baharu dengan `git add`).

---

### Task 4: Pemarkahan dan pengurang acara Tilawa

**Files:**
- Create: `src/scoring.ts`, `src/voice/reducer.ts`
- Test: `tests/scoring.test.ts`, `tests/reducer.test.ts`

**Interfaces:**
- Consumes: `Question` (Task 3); jenis `EngineEvent`, `CheckerEvent`, `PositionEvent` dari `@tilawa/core`.
- Produces:
  ```ts
  // scoring.ts
  function scoreVoice(r: { mistakes: number; completed: boolean; helpUsed: boolean; skipped: boolean }): 0|1|2|3;
  function scoreSurah(correct: boolean): 0|3;
  // voice/reducer.ts
  type WordState = "pending" | "ok" | "wrong";
  type Mistake = { word: number; errorClass: string; expected?: string };
  type VoiceState = { words: WordState[] /* indeks 1..n, [0] tidak digunakan */; current: number | null;
                      mistakes: Mistake[]; lastProgressMs: number; done: boolean };
  function initVoiceState(q: Question, nowMs: number): VoiceState;
  function reduce(s: VoiceState, e: EngineEvent, q: Question, nowMs: number): VoiceState;
  function isStalled(s: VoiceState, nowMs: number): boolean;   // tiada kemajuan 8000 ms selepas mula bercakap
  ```
  `passageOf(q: Question): { surah: number; fromAyah: number; toAyah: number }` turut dieksport (sasaran sentiasa satu ayat: `target`).

- [ ] **Step 1: Tulis ujian gagal**

```ts
// scoring
test.each([[0,true,false,false,3],[1,true,false,false,2],[2,true,false,false,2],[3,true,false,false,1],
           [0,false,false,false,1],[0,true,true,false,2],[3,true,true,false,1],[0,true,false,true,0]])
  ("mistakes=%i completed=%s help=%s skipped=%s → %i", (m,c,h,sk,exp)=> expect(scoreVoice({mistakes:m,completed:c,helpUsed:h,skipped:sk})).toBe(exp));
// reducer — acara dibina tangan
test("position locked pada sasaran menanda 1..word sebagai ok", ...)
test("position pada lokasi lain (ayat berulang, cth. 55:16 bila sasaran 55:13) diabaikan", ...)
test("checker confirmed → wrong + dikira; resolved → kembali ok + dibuang; suspected/uncertain → tiada kesan", ...)
test("lengkapA: kesilapan pada perkataan ≤ shown diabaikan dan perkataan itu tidak ditanda", ...)
test("done = true bila perkataan terakhir ok", ...)
test("isStalled selepas 8000 ms tanpa kemajuan, bukan sebelum", ...)
test("kelas sebutan (short_vowel) tidak dikira", ...)
```

- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/scoring.test.ts tests/reducer.test.ts` → FAIL.

- [ ] **Step 3: Laksana.** Logik `reduce` mengikut `onEvent` dalam `hafazan-suara-spike/main.js` (yang telah diuji guru), ditambah penapis lokasi, penapis kelas, dan `lastProgressMs` dikemas kini bila `current` bertambah.

- [ ] **Step 4: Jalankan — lulus.** → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat: scoring and Tilawa event reducer"`

---

### Task 5: Storan (sejarah, catatan, set diterima)

**Files:**
- Create: `src/storage.ts`
- Test: `tests/storage.test.ts`

**Interfaces:**
- Consumes: `Kind` (Task 3), `TeacherSet` (ditakrif di sini, diguna Task 6).
- Produces:
  ```ts
  type TeacherSet = { v: 1; title: string; items: { kind: Kind; s: number; a: number; hidden?: number[] }[] };
  type SessionRecord = { at: string; scope: string; stars: number; max: number };
  type Note = { s: number; a: number; kind: Kind };
  const store: {
    history(): SessionRecord[]; addHistory(r: SessionRecord): void;
    notes(): Note[]; addNotes(n: Note[]): void /* tiada pendua */; removeNote(n: Note): void;
    applyRepeatResults(results: { note: Note; stars: number }[]): void /* 3⭐ → buang */;
    sets(): TeacherSet[]; saveSet(t: TeacherSet): void /* ganti jika tajuk sama */; deleteSet(title: string): void;
    mySets(): TeacherSet[]; saveMySet(t: TeacherSet): void; deleteMySet(title: string): void;  // set ciptaan guru
    totalStars(): number;
  };
  ```
  Kunci `localStorage`: `sh.history`, `sh.notes`, `sh.sets`, `sh.mySets`. Data rosak (JSON tidak sah) → dianggap kosong, tidak membaling ralat.

- [ ] **Step 1: Tulis ujian gagal** — `addNotes` tidak menduakan; `applyRepeatResults` membuang hanya yang 3⭐; `saveSet` mengganti tajuk sama; `totalStars` menjumlah sejarah; `localStorage` berisi `"{rosak"` → `notes()` = `[]`.
- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/storage.test.ts`
- [ ] **Step 3: Laksana.**
- [ ] **Step 4: Jalankan — lulus.**
- [ ] **Step 5: Commit** — `git commit -m "feat: local storage for history, notes and sets"`

---

### Task 6: Kodek set guru (pautan + QR)

**Files:**
- Create: `src/sets/codec.ts`
- Test: `tests/codec.test.ts`

**Interfaces:**
- Consumes: `TeacherSet` (Task 5).
- Produces: `encodeSet(t: TeacherSet): Promise<string>` (base64url), `decodeSet(code: string): Promise<TeacherSet>` (membaling `InvalidSetError`), `setLink(t: TeacherSet, base: string): Promise<string>` → `${base}#set=${code}`, `readSetFromHash(hash: string): Promise<TeacherSet | null>`, `MAX_SET_ITEMS = 30`.

- [ ] **Step 1: Tulis ujian gagal**

```ts
test("round-trip set 30 soalan", ...)
test("encodeSet menolak > 30 soalan", ...)
test("pautan untuk 30 soalan ≤ 1200 aksara (muat satu QR)", ...)
test.each(["", "abc", "%%%", "<separuh kod sah>"])("decodeSet(%s) → InvalidSetError", ...)
test("item dengan surah/ayat tidak wujud (115:1, 1:8) → InvalidSetError", ...)
test("readSetFromHash tanpa #set= → null", ...)
```

- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/codec.test.ts`
- [ ] **Step 3: Laksana.** Format padat sebelum mampatan: `{v:1,t:title,i:[[kindCode,s,a,hiddenStr?],...]}` → `CompressionStream("deflate-raw")` → base64url. Pengesahan surah/ayat guna `SURAH[s-1].ayat`.
- [ ] **Step 4: Jalankan — lulus.**
- [ ] **Step 5: Commit** — `git commit -m "feat: teacher set link codec"`

---

### Task 7: Kerangka UI, tema v2 dan skrin Utama

**Files:**
- Create: `src/ui/theme.css`, `src/ui/App.tsx`, `src/ui/components/{Header,BottomNav,Card,Button,SpeechBubble,Deco,QuranText}.tsx`, `src/ui/screens/Home.tsx`
- Modify: `src/main.tsx`, `index.html`
- Test: `tests/home.test.tsx`

**Interfaces:**
- Consumes: `store` (Task 5), `readSetFromHash` (Task 6), `randomSession` (Task 3), `loadQuran` (Task 2).
- Produces: penghala ringkas `type Route = { name: "home" } | { name: "quiz"; questions: Question[]; scopeLabel: string; repeatOf?: Note[] } | { name: "result"; ... } | { name: "notes" } | { name: "achievements" } | { name: "teacher" } | { name: "about" }`; `navigate(r: Route)` melalui konteks Preact. `<QuranText words={string[]} states?={WordState[]} hidden?={number[]} />` — satu-satunya komponen yang memaparkan teks al-Quran (fon KFGQPC, latar putih, RTL, penanda nombor ayat).

- [ ] **Step 1: Tulis ujian gagal** — Home memaparkan 30 butang juz; klik juz 29 dan 30 lalu "Mula Sesi · 10 soalan" → `navigate` dipanggil dengan 10 soalan dalam skop [29,30]; butang Mula dilumpuhkan bila tiada juz dipilih; bila `location.hash` mengandungi set sah, set disimpan dan kad "Set daripada guru" muncul; hash rosak → toast "Pautan set tidak sah".
- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/home.test.tsx`
- [ ] **Step 3: Laksana** tema dan komponen mengikut `mockup/lakaran-v2.html` (salin pemboleh ubah CSS dan kelas; fon dari `public/fonts/`, bukan Google Fonts, supaya luar talian). Susun atur responsif: lebar > 720px melintang → dua lajur seperti skrin 7 lakaran.
- [ ] **Step 4: Jalankan — lulus.** Semak `npm run dev` pada saiz 375×812 dan 1024×768: rupa sepadan lakaran v2 skrin 1.
- [ ] **Step 5: Commit** — `git commit -m "feat: app shell, v2 theme and home screen"`

---

### Task 8: Skrin kuiz (suara + tentukan surah) dan keputusan

**Files:**
- Create: `src/voice/session.ts`, `src/ui/screens/{Quiz,VoiceQuestion,SurahQuestion,Result}.tsx`
- Test: `tests/quiz.test.tsx`

**Interfaces:**
- Consumes: `reduce`, `initVoiceState`, `isStalled`, `passageOf` (Task 4); `scoreVoice`, `scoreSurah`; `store.addHistory`, `store.addNotes`, `store.applyRepeatResults`; `QuranText`.
- Produces: `voice/session.ts`: `getTilawa(onProgress): Promise<Tilawa>` (tunggal; `createTilawa({ tier: "lite", assetBase: BASE_URL + "tilawa/v1/", wasmPaths: BASE_URL + "ort/", reference })` — `reference` dari `node_modules/@tilawa/core/assets/ref-v2.json` yang diimport), `startListening(q: Question, prepared: PreparedMicrophone, onState: (s: VoiceState) => void): Promise<{ stop(): Promise<VoiceState> }>`. Antara muka `VoiceEngine` disuntik ke `VoiceQuestion` supaya ujian boleh guna enjin palsu.

- [ ] **Step 1: Tulis ujian gagal** (enjin palsu yang memancarkan acara)
  - Sambung ayat: prompt dipapar penuh; sasaran tersorok; acara position menukar perkataan ke hijau; perkataan terakhir → tamat auto 1.5 s → kad bintang.
  - Lengkapkan (a): hanya `shown` perkataan pertama kelihatan; (b): perkataan `hidden` tersorok.
  - Bantuan mendedahkan perkataan tersorok pertama dan markah −1.
  - Langkau menghentikan mikrofon, memberi 0⭐ dan terus ke soalan seterusnya.
  - Enjin palsu membaling `MicrophoneError("denied")` → mesej "Mikrofon tidak dibenarkan. Benarkan mikrofon dalam tetapan browser, atau tekan Langkau." dan butang Langkau aktif.
  - Tentukan surah: 4 butang; klik salah → merah + jawapan betul hijau + "Belum tepat. Jawapan: Surah X, ayat N".
  - Selepas soalan ke-10: skrin Keputusan dengan jumlah bintang/maks, senarai "Perlu murajaah" (soalan < 3⭐), "Simpan ke Catatan" memanggil `store.addNotes`; `store.addHistory` dipanggil sekali.
- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/quiz.test.tsx`
- [ ] **Step 3: Laksana.** `prepareMicrophone()` dipanggil segerak dalam `onClick` butang 🎤 sebelum sebarang `await`. Pemasa: semak `isStalled` setiap 1 s. Model belum siap → butang 🎤 tunjuk "Memuatkan model… N%".
- [ ] **Step 4: Jalankan — lulus.**
- [ ] **Step 5: Ujian manual dengan suara sebenar** (Chrome desktop, `npm run dev`): satu soalan setiap jenis suara dibaca betul → 3⭐; satu perkataan ditukar dengan sengaja → ditanda merah. Rekod keputusan dalam mesej commit.
- [ ] **Step 6: Commit** — `git commit -m "feat: voice and surah quiz screens with results"`

---

### Task 9: Catatan Murajaah dan Pencapaian

**Files:**
- Create: `src/ui/screens/{Notes,Achievements}.tsx`
- Test: `tests/notes.test.tsx`

**Interfaces:**
- Consumes: `store`, `makeQuestion` (Task 3), `navigate`.

- [ ] **Step 1: Tulis ujian gagal** — Catatan menyenaraikan entri (nama surah : ayat, jenis); butang padam memanggil `removeNote`; "Ulang semua" membuka kuiz dengan `makeQuestion` untuk setiap entri (jenis sama) dan `repeatOf`; selepas ulangan, entri 3⭐ hilang. Pencapaian menyenaraikan sejarah terbaru dahulu dengan tarikh, skop dan bintang; jumlah bintang di pengepala = `store.totalStars()`.
- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/notes.test.tsx`
- [ ] **Step 3: Laksana.**
- [ ] **Step 4: Jalankan — lulus.**
- [ ] **Step 5: Commit** — `git commit -m "feat: review notes and achievements screens"`

---

### Task 10: Skrin Guru — cipta, susun dan kongsi set

**Files:**
- Create: `src/ui/screens/Teacher.tsx`, `src/ui/components/SetEditor.tsx`, `src/ui/components/ShareSheet.tsx`
- Test: `tests/teacher.test.tsx`

**Interfaces:**
- Consumes: `store.mySets/saveMySet/deleteMySet`, `makeQuestion`, `setLink`, `MAX_SET_ITEMS`, `QuranText`, pustaka `qrcode` (`QRCode.toDataURL`).

- [ ] **Step 1: Tulis ujian gagal**
  - Cipta set baharu dengan tajuk; tambah soalan: pilih jenis → surah → ayat (senarai ayat ikut `SURAH[s-1].ayat`) → pratonton `QuranText`.
  - Sambung ayat tidak membenarkan ayat 1 surah (perlukan ayat sebelum sebagai prompt).
  - Lengkapkan (b): guru boleh klik perkataan pada pratonton untuk tukar sorok/tunjuk (minimum 1 disorok, bukan semua).
  - Naik/turun/padam soalan; butang Tambah dilumpuhkan pada 30 soalan dengan nota "Maksimum 30 soalan".
  - "Kongsi set" memaparkan pautan, butang Salin, butang "Kongsi ke WhatsApp" (`https://wa.me/?text=` + pautan dikodkan) dan imej QR.
  - "Cuba set ini" membuka kuiz dengan set itu.
- [ ] **Step 2: Jalankan — gagal.** `npx vitest run tests/teacher.test.tsx`
- [ ] **Step 3: Laksana** mengikut skrin 6 lakaran v2.
- [ ] **Step 4: Jalankan — lulus.**
- [ ] **Step 5: Commit** — `git commit -m "feat: teacher set builder and sharing"`

---

### Task 11: Luar talian (PWA), aset dihos sendiri, Tentang dan Laporan

**Files:**
- Create: `scripts/mirror-tilawa.mjs`, `public/tilawa/v1/...`, `src/ui/screens/About.tsx`, `src/ui/components/ReportButton.tsx`, `public/icons/*`
- Modify: `vite.config.ts` (vite-plugin-pwa), `package.json`
- Test: `tests/report.test.ts`

**Interfaces:**
- Consumes: `getTilawa` (Task 8), `VoiceState`.
- Produces: `buildReport(q: Question, s: VoiceState, model: TilawaModelInfo, ua: string): string` (teks BM ringkas: surah:ayat, jenis, kesilapan dikesan dengan perkataan, model+tier, peranti).

- [ ] **Step 1: Cermin aset Tilawa.** `scripts/mirror-tilawa.mjs` memuat turun dari `https://tilawa.dev/v1/` ke `public/tilawa/v1/` dengan susun atur sama: `models/spliced-clean-lite/1-int8/model.onnx` dan `reference/ref-v2.json`; sahkan sha256 dengan registry dalam pakej (baca `node_modules/@tilawa/core/dist/runtime/registry.js`). Ikut `docs/self-hosting.md` repo Tilawa jika susun atur berbeza. Fail dikomit (≈25 MB, < had 100 MB GitHub).
- [ ] **Step 2: Tulis ujian gagal** untuk `buildReport` (mengandungi "Al-Buruj : 5", "Perkataan salah — perkataan ke-3", "spliced-clean-lite").
- [ ] **Step 3: Jalankan — gagal.** `npx vitest run tests/report.test.ts`
- [ ] **Step 4: Laksana.** PWA: `registerType: "autoUpdate"`, manifest (nama "SmartHafiz", `theme_color` `#FFF200`, `background_color` `#7B2FF7`, ikon 192/512 logo 🎤 merah jambu atas kuning), precache app shell + `data/quran.json` + fon + `ort/*` + `tilawa/v1/**` (naikkan `maximumFileSizeToCacheInBytes` ke 40 MB). Tentang: versi, notis atribusi dari `node_modules/@tilawa/core/NOTICE.md` dan `data/raw/SOURCE.md`. Butang "Laporkan: saya baca betul" pada kad keputusan soalan suara → `buildReport` → kongsi ke WhatsApp.
- [ ] **Step 5: Jalankan — lulus**, kemudian `npm run build && npx vite preview`: buka, tunggu "model sedia", DevTools → Network **Offline**, muat semula → app dan satu soalan suara masih berfungsi.
- [ ] **Step 6: Commit** — `git commit -m "feat: offline PWA with self-hosted Tilawa assets, about and report"`

---

### Task 12: Terbit ke GitHub Pages dan senarai semak ujian lapangan

**Files:**
- Create: `.github/workflows/deploy.yml`, `docs/ujian-lapangan.md`
- Modify: `vite.config.ts` (`base: "/<nama-repo>/"`)

- [ ] **Step 1: Repo GitHub.** *(Perlukan keizinan guru: akaun GitHub dan nama repo.)* Cipta repo, tetapkan `base`, workflow `actions/deploy-pages` yang menjalankan `npm ci && npx vitest run && npm run build`.
- [ ] **Step 2: Sahkan** pautan `https://<akaun>.github.io/<repo>/` dibuka di telefon Android: Tambah ke Skrin Utama, mikrofon dibenarkan, mod kapal terbang selepas model dimuat → masih berfungsi.
- [ ] **Step 3: Tulis `docs/ujian-lapangan.md`** — senarai semak untuk guru: ≥1 telefon Android murah + ≥1 tablet; pelajar lelaki & perempuan; setiap jenis soalan; satu kesilapan sengaja setiap jenis; jadual rekod (peranti, jantina, jenis, keputusan dijangka vs sebenar).
- [ ] **Step 4: Commit dan push** — `git commit -m "chore: GitHub Pages deploy and field test checklist" && git push`
