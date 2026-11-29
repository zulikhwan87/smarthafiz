export function scoreVoice(r: { mistakes: number; completed: boolean; helpUsed: boolean; skipped: boolean }): 0 | 1 | 2 | 3 {
  if (r.skipped) return 0;
  if (!r.completed) return 1;
  let stars = r.mistakes === 0 ? 3 : r.mistakes <= 2 ? 2 : 1;
  if (r.helpUsed) stars -= 1;
  return Math.max(1, stars) as 1 | 2 | 3;
}

export function scoreSurah(correct: boolean): 0 | 3 {
  return correct ? 3 : 0;
}
