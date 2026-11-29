import { BottomNav } from "../components/BottomNav";
import { Card } from "../components/Card";
import { Deco } from "../components/Deco";
import { Header } from "../components/Header";
import type { Route } from "../context";

export function Placeholder({ route, title }: { route: Route["name"]; title: string }) {
  return (
    <div class="fon">
      <Deco />
      <Header />
      <div class="isi">
        <div class="h">{title}</div>
        <Card><b>Akan datang</b></Card>
        <div class="pengisi" />
      </div>
      <BottomNav active={route} />
    </div>
  );
}
