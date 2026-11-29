import { describe, expect, it } from "vitest";
import { buildReport } from "../src/report";
import type { Question } from "../src/questions/types";
import { initVoiceState } from "../src/voice/reducer";

const q: Question = { kind: "lengkapA", shown: 1, target: { s: 85, a: 5, juz: 30, w: ["أ", "ب", "ج", "د"] } };
const model = { id: "spliced-clean-lite", version: "1-int8", sha256: null, tier: "lite" as const, backend: "wasm", fallbacks: [] };

describe("buildReport", () => {
  it("memuat surah:ayat, jenis, perkataan salah, model dan peranti", () => {
    const s = { ...initVoiceState(q, 0), mistakes: [{ word: 3, errorClass: "wrong_word" }] };
    const r = buildReport(q, s, model, "UA-Test/1.0");
    expect(r).toContain("Al-Buruj : 5");
    expect(r).toContain("Lengkapkan ayat (a)");
    expect(r).toContain("Perkataan salah — perkataan ke-3");
    expect(r).toContain("spliced-clean-lite");
    expect(r).toContain("lite");
    expect(r).toContain("UA-Test/1.0");
  });
  it("tiada kesilapan dilaporkan dengan jelas; model tidak diketahui", () => {
    const r = buildReport(q, initVoiceState(q, 0), null, "UA");
    expect(r).toContain("Tiada kesilapan dikesan");
    expect(r).toContain("tidak diketahui");
  });
});
