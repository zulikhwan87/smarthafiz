import { store } from "../../storage";

export function Header({ chip, onExit }: { chip?: string; onExit?: () => void }) {
  return (
    <div class="atas">
      <div class="logo"><span class="ikon" />SmartHafiz</div>
      <div class="alat">
        {onExit && <button class="chip keluar" onClick={onExit}>✕ Keluar</button>}
        <div class="chip">{chip ?? `⭐ ${store.totalStars()}`}</div>
      </div>
    </div>
  );
}
