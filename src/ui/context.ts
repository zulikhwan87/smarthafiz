import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { Question } from "../questions/types";
import type { Note } from "../storage";

/** Keputusan satu soalan. tag = sebab ringkas untuk senarai "Perlu murajaah" (null bila 3⭐). */
export type Outcome = { q: Question; stars: number; tag: string | null };

export type Route =
  | { name: "home" }
  | { name: "quiz"; questions: Question[]; scopeLabel: string; repeatOf?: Note[] }
  | { name: "result"; outcomes: Outcome[]; scopeLabel: string; repeatOf?: Note[] }
  | { name: "notes" }
  | { name: "achievements" }
  | { name: "teacher" }
  | { name: "about" };

export type AppCtx = {
  /** Tukar skrin. Jika skrin semasa memasang pengawal (setGuard), pengguna diminta mengesahkan dahulu. */
  navigate: (r: Route) => void;
  toast: (msg: string) => void;
  /** Mesej pengesahan sebelum meninggalkan skrin ini (Back / navigasi), atau null untuk tiada. */
  setGuard?: (msg: string | null) => void;
};
const defaults: Required<AppCtx> = { navigate: () => {}, toast: () => {}, setGuard: () => {} };
export const AppContext = createContext<AppCtx>(defaults);
export const useApp = (): Required<AppCtx> => ({ ...defaults, ...useContext(AppContext) });
