import type { Ayah } from "../data/quran";

export type Kind = "sambung" | "lengkapA" | "lengkapB" | "surah";
export type Question =
  | { kind: "sambung"; prompt: Ayah; target: Ayah }
  | { kind: "lengkapA"; target: Ayah; shown: number }
  | { kind: "lengkapB"; target: Ayah; hidden: number[] }
  | { kind: "surah"; target: Ayah; options: number[] };
export type Rng = () => number;
