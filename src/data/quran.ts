export type Ayah = { s: number; a: number; juz: number; w: string[] };

export class Quran {
  private index = new Map<string, Ayah>();
  constructor(public ayahs: Ayah[]) {
    for (const x of ayahs) this.index.set(`${x.s}:${x.a}`, x);
  }
  get(s: number, a: number): Ayah | undefined {
    return this.index.get(`${s}:${a}`);
  }
  /** Ayat seterusnya dalam surah yang sama sahaja. */
  next(x: Ayah): Ayah | undefined {
    return this.get(x.s, x.a + 1);
  }
  inJuz(juz: number[]): Ayah[] {
    return this.ayahs.filter((x) => juz.includes(x.juz));
  }
}

export async function loadQuran(url = import.meta.env.BASE_URL + "data/quran.json"): Promise<Quran> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`gagal memuat ${url}`);
  const d = (await r.json()) as { v: number; ayahs: Ayah[] };
  return new Quran(d.ayahs);
}
