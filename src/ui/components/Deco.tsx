const SPOTS: Record<string, [string, string, string][]> = {
  home: [["⭐", "top:110px;left:4px", ""], ["🔥", "top:140px;right:4px", ""], ["✨", "top:420px;right:4px", ""]],
  other: [["⭐", "top:96px;left:4px", ""], ["🔥", "bottom:150px;right:4px", ""]],
};
/** Hiasan bercahaya di tepi skrin; z-index 0 dan pointer-events:none supaya tidak menutup kandungan. */
export function Deco({ variant = "other" }: { variant?: "home" | "other" }) {
  return (
    <>
      {SPOTS[variant].map(([ch, pos]) => (
        <span class="deko" style={pos} aria-hidden="true">{ch}</span>
      ))}
    </>
  );
}
