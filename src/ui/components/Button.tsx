import type { ComponentChildren } from "preact";
type Props = { variant?: "hijau" | "garis" | "lembut"; full?: boolean; disabled?: boolean; onClick?: () => void; children?: ComponentChildren; style?: string };
/** hijau = butang utama kuning (nama kelas dari lakaran), garis = lut putih, lembut = pink. */
export function Button({ variant = "hijau", full, disabled, onClick, children, style }: Props) {
  return (
    <button class={`btn ${variant}${full ? " penuh" : ""}`} disabled={disabled} onClick={onClick} style={style}>
      {children}
    </button>
  );
}
