import { useApp, type Route } from "../context";

const ITEMS: { name: Route["name"]; ico: string; label: string }[] = [
  { name: "home", ico: "🏠", label: "Utama" },
  { name: "notes", ico: "📝", label: "Catatan" },
  { name: "achievements", ico: "🏆", label: "Pencapaian" },
  { name: "teacher", ico: "👩‍🏫", label: "Guru" },
];
export function BottomNav({ active }: { active: Route["name"] }) {
  const { navigate } = useApp();
  return (
    <nav class="nav">
      {ITEMS.map((i) => (
        <button class={i.name === active ? "aktif" : ""} onClick={() => navigate({ name: i.name } as Route)}>
          <b>{i.ico}</b>{i.label}
        </button>
      ))}
    </nav>
  );
}
