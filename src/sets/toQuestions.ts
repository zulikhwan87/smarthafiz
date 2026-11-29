import type { Quran } from "../data/quran";
import { makeQuestion, MIN_LENGKAP_WORDS } from "../questions/generate";
import type { Question, Rng } from "../questions/types";
import type { TeacherSet } from "../storage";

/** Tukar set guru kepada soalan. Item yang ayatnya tiada / terlalu pendek untuk Lengkapkan / gagal dijana dilangkau. */
export function setToQuestions(q: Quran, t: TeacherSet, rng: Rng): Question[] {
  const scope = [...new Set(t.items.map((it) => q.get(it.s, it.a)?.juz).filter((j): j is number => j !== undefined))];
  const out: Question[] = [];
  for (const item of t.items) {
    const target = q.get(item.s, item.a);
    if (!target) continue;
    // pautan boleh diubah: Lengkapkan pada ayat pendek menjadi soalan merosot (editor guru juga menolaknya)
    if ((item.kind === "lengkapA" || item.kind === "lengkapB") && target.w.length < MIN_LENGKAP_WORDS) continue;
    try {
      const question = makeQuestion(q, item.kind, target, scope, rng);
      if (question.kind === "lengkapB" && item.hidden) {
        const n = target.w.length;
        const h = [...new Set(item.hidden.filter((i) => Number.isInteger(i) && i >= 2 && i <= n - 1))].sort((a, b) => a - b);
        if (h.length) question.hidden = h;
      }
      out.push(question);
    } catch {
      /* langkau */
    }
  }
  return out;
}
