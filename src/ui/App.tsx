import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { AppContext, type Route } from "./context";
import { About } from "./screens/About";
import { Home } from "./screens/Home";
import { Achievements } from "./screens/Achievements";
import { Notes } from "./screens/Notes";
import { Quiz } from "./screens/Quiz";
import { Result } from "./screens/Result";
import { Teacher } from "./screens/Teacher";

function Screen({ route }: { route: Route }) {
  if (route.name === "home") return <Home />;
  if (route.name === "quiz") return <Quiz questions={route.questions} scopeLabel={route.scopeLabel} repeatOf={route.repeatOf} />;
  if (route.name === "result") return <Result {...route} />;
  if (route.name === "notes") return <Notes />;
  if (route.name === "achievements") return <Achievements />;
  if (route.name === "teacher") return <Teacher />;
  return <About />;
}

export function App() {
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 3500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <AppContext.Provider value={{ navigate: setRoute, toast }}>
      <Screen route={route} />
      {msg && <div class="toast" role="status">{msg}</div>}
    </AppContext.Provider>
  );
}
