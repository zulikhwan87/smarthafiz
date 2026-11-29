import { beforeEach, describe, expect, it } from "vitest";
import { store } from "../src/storage";
import type { Note, TeacherSet } from "../src/storage";

beforeEach(() => localStorage.clear());

const n = (s: number, a: number, kind: Note["kind"] = "sambung"): Note => ({ s, a, kind });
const set = (title: string, a = 1): TeacherSet => ({ v: 1, title, items: [{ kind: "surah", s: 1, a }] });

describe("storage", () => {
  it("addNotes tidak menduakan", () => {
    store.addNotes([n(1, 1), n(1, 2)]);
    store.addNotes([n(1, 1), n(1, 3)]);
    expect(store.notes()).toHaveLength(3);
    store.addNotes([n(1, 1, "surah")]);
    expect(store.notes()).toHaveLength(4);
  });
  it("removeNote", () => {
    store.addNotes([n(1, 1), n(1, 2)]);
    store.removeNote(n(1, 1));
    expect(store.notes()).toEqual([n(1, 2)]);
  });
  it("applyRepeatResults membuang hanya 3 bintang", () => {
    store.addNotes([n(1, 1), n(1, 2), n(1, 3)]);
    store.applyRepeatResults([{ note: n(1, 1), stars: 3 }, { note: n(1, 2), stars: 2 }]);
    expect(store.notes()).toEqual([n(1, 2), n(1, 3)]);
  });
  it("saveSet mengganti tajuk sama; deleteSet", () => {
    store.saveSet(set("A", 1));
    store.saveSet(set("B"));
    store.saveSet(set("A", 5));
    expect(store.sets()).toHaveLength(2);
    expect(store.sets().find((x) => x.title === "A")!.items[0].a).toBe(5);
    store.deleteSet("A");
    expect(store.sets().map((x) => x.title)).toEqual(["B"]);
  });
  it("mySets berasingan", () => {
    store.saveMySet(set("M"));
    expect(store.sets()).toEqual([]);
    expect(store.mySets()).toHaveLength(1);
    store.deleteMySet("M");
    expect(store.mySets()).toEqual([]);
  });
  it("history dan totalStars", () => {
    store.addHistory({ at: "1", scope: "x", stars: 2, max: 3 });
    store.addHistory({ at: "2", scope: "y", stars: 3, max: 3 });
    expect(store.history()).toHaveLength(2);
    expect(store.totalStars()).toBe(5);
  });
  it("data rosak dianggap kosong", () => {
    localStorage.setItem("sh.notes", "{rosak");
    expect(store.notes()).toEqual([]);
    localStorage.setItem("sh.history", '{"a":1}');
    expect(store.history()).toEqual([]);
  });
});
