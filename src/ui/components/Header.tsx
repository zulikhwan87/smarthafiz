import { store } from "../../storage";

export function Header({ chip }: { chip?: string }) {
  return (
    <div class="atas">
      <div class="logo"><span class="ikon" />SmartHafiz</div>
      <div class="chip">{chip ?? `⭐ ${store.totalStars()}`}</div>
    </div>
  );
}
