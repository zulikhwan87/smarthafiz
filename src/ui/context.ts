import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { Question } from "../questions/types";
import type { Note } from "../storage";

export type Route =
  | { name: "home" }
  | { name: "quiz"; questions: Question[]; scopeLabel: string; repeatOf?: Note[] }
  | { name: "result"; [k: string]: unknown }
  | { name: "notes" }
  | { name: "achievements" }
  | { name: "teacher" }
  | { name: "about" };

export type AppCtx = { navigate: (r: Route) => void; toast: (msg: string) => void };
export const AppContext = createContext<AppCtx>({ navigate: () => {}, toast: () => {} });
export const useApp = () => useContext(AppContext);
