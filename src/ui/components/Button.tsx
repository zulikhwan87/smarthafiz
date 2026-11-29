import type { ComponentChildren } from "preact";
type Props = { variant?: "hijau" | "garis" | "lembut"; full?: boolean; disabled?: boolean; onClick?: () => void; children?: ComponentChildren; style?: string; "aria-label"?: string };
/** hijau = butang utama kuning (nama kelas dari lakaran), garis = lut putih, lembut = pink. */
export function Button({ variant = "hijau", full, disabled, onClick, children, style, "aria-label": ariaLabel }: Props) {
  return (
    <button class={`btn ${variant}${full ? " penuh" : ""}`} disabled={disabled} onClick={onClick} style={style} aria-label={ariaLabel}>
      {children}
    </button>
  );
}
