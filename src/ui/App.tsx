import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { receiveSetFromHash } from "../sets/receive";
import { AppContext, type Route } from "./context";
import { About } from "./screens/About";
import { Home } from "./screens/Home";
import { Achievements } from "./screens/Achievements";
import { Notes } from "./screens/Notes";
import { Quiz } from "./screens/Quiz";
import { Result } from "./screens/Result";
import { Teacher } from "./screens/Teacher";

function Screen({ route, homeKey }: { route: Route; homeKey: number }) {
  if (route.name === "home") return <Home key={homeKey} />;
  if (route.name === "quiz") return <Quiz questions={route.questions} scopeLabel={route.scopeLabel} repeatOf={route.repeatOf} />;
  if (route.name === "result") return <Result {...route} />;
  if (route.name === "notes") return <Notes />;
  if (route.name === "achievements") return <Achievements />;
  if (route.name === "teacher") return <Teacher />;
  return <About />;
}

export function App() {
  const [route, setRoute] = useState<Route>({ name: "home" });
  // dinaikkan bila set diterima supaya Utama dimuat semula dengan senarai set terkini
  const [homeKey, setHomeKey] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const guard = useRef<string | null>(null);

  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 3500);
  }, []);
  const setGuard = useCallback((m: string | null) => {
    guard.current = m;
  }, []);
  /** true jika boleh meninggalkan skrin semasa (tiada pengawal, atau pengguna mengesahkan). */
  const mayLeave = () => {
    if (guard.current && !window.confirm(guard.current)) return false;
    guard.current = null;
    return true;
  };
  const navigate = useCallback((r: Route) => {
    if (!mayLeave()) return;
    setRoute(r);
    history.pushState({ sh: r.name }, "");
  }, []);

  useEffect(() => {
    // Back Android/pelayar → Utama (dengan pengesahan jika perlu)
    const onPop = () => {
      if (!mayLeave()) {
        history.pushState({ sh: "stay" }, ""); // kekal di skrin ini
        return;
      }
      setRoute({ name: "home" });
    };
    const receive = async () => {
      const r = await receiveSetFromHash();
      if (!r) return;
      toast(r.ok ? `Set diterima: ${r.title}` : "Pautan set tidak sah");
      if (r.ok) setHomeKey((k) => k + 1);
      navigate({ name: "home" });
    };
    const onHash = () => void receive();
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    void receive();
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <AppContext.Provider value={{ navigate, toast, setGuard }}>
      <Screen route={route} homeKey={homeKey} />
      {msg && <div class="toast" role="status">{msg}</div>}
    </AppContext.Provider>
  );
}
