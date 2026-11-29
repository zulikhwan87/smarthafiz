import type { Kind } from "./questions/types";

export type TeacherSet = { v: 1; title: string; items: { kind: Kind; s: number; a: number; hidden?: number[] }[] };
export type SessionRecord = { at: string; scope: string; stars: number; max: number };
export type Note = { s: number; a: number; kind: Kind };

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
function write(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* penuh / tidak tersedia */
  }
}

const same = (x: Note, y: Note) => x.s === y.s && x.a === y.a && x.kind === y.kind;

function setsApi(key: string) {
  return {
    list: () => read<TeacherSet>(key),
    save(t: TeacherSet) {
      const rest = read<TeacherSet>(key).filter((x) => x.title !== t.title);
      write(key, [...rest, t]);
    },
    del(title: string) {
      write(key, read<TeacherSet>(key).filter((x) => x.title !== title));
    },
  };
}
const received = setsApi("sh.sets");
const mine = setsApi("sh.mySets");

export const store = {
  history: () => read<SessionRecord>("sh.history"),
  addHistory(r: SessionRecord) {
    write("sh.history", [...read<SessionRecord>("sh.history"), r]);
  },
  notes: () => read<Note>("sh.notes"),
  addNotes(add: Note[]) {
    const cur = read<Note>("sh.notes");
    for (const n of add) if (!cur.some((c) => same(c, n))) cur.push({ s: n.s, a: n.a, kind: n.kind });
    write("sh.notes", cur);
  },
  removeNote(n: Note) {
    write("sh.notes", read<Note>("sh.notes").filter((c) => !same(c, n)));
  },
  applyRepeatResults(results: { note: Note; stars: number }[]) {
    const done = results.filter((r) => r.stars === 3).map((r) => r.note);
    write("sh.notes", read<Note>("sh.notes").filter((c) => !done.some((d) => same(c, d))));
  },
  sets: received.list,
  saveSet: received.save,
  deleteSet: received.del,
  mySets: mine.list,
  saveMySet: mine.save,
  deleteMySet: mine.del,
  totalStars: () => read<SessionRecord>("sh.history").reduce((a, r) => a + r.stars, 0),
};
