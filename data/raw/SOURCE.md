# Sumber teks paparan

- Teks: QPC Hafs (KFGQPC Uthmanic Script HAFS), medan `text_qpc_hafs` per perkataan, dari quran.com API v4
  `https://api.quran.com/api/v4/verses/by_chapter/{1..114}?words=true&word_fields=text_qpc_hafs&per_page=300`.
  Perkataan `char_type_name == "end"` (penanda nombor ayat) dibuang. Skrip: `scripts/fetch-qpc.mjs`.
  (QUL qul.tarteel.ai tidak digunakan; API quran.com memberi teks QPC Hafs yang sama.)
- Tarikh muat turun: 2026-11-29.
- Fon: `https://verses.quran.com/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2` -> `public/fonts/UthmanicHafs1Ver18.woff2` (KFGQPC Uthmanic Script HAFS v18).
- Lesen: teks dan fon KFGQPC hak King Fahd Glorious Quran Printing Complex (Madinah); diedarkan percuma untuk
  penggunaan Quran tanpa pengubahsuaian. Teks tidak diubah huruf demi huruf; `data/word-map-overrides.json`
  hanya memecahkan perkataan sumber pada ruang (sempadan perkataan) supaya bilangan sepadan ref-v2.
