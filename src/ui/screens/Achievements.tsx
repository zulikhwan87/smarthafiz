import { store } from "../../storage";
import { BottomNav } from "../components/BottomNav";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";

export function Achievements() {
  const items = store.history().slice().reverse();
  return (
    <div class="fon">
      <Deco />
      <Header />
      <div class="isi">
        <div class="h">Pencapaian</div>
        <Card>
          {items.length === 0 ? (
            <p class="sub">Belum ada sesi. Jom mula murajaah!</p>
          ) : (
            <div class="senarai">
              {items.map((r, i) => (
                <div class="item" key={i}>
                  <span>
                    <b>{r.scope}</b> · {new Date(r.at).toLocaleDateString("ms-MY")}
                  </span>
                  <span class="tag k">★ {r.stars} / {r.max}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <div class="pengisi" />
      </div>
      <BottomNav active="achievements" />
    </div>
  );
}
