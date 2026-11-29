export function mergeWords(
  display: Record<string, string[]>,
  ref: { ayahs: { s: number; a: number; w: string[] }[] },
  overrides: Record<string, string[]>,
): { ayahs: { s: number; a: number; juz: number; w: string[] }[]; mismatches: string[] };
