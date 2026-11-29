import type { ComponentChildren } from "preact";
export function Card({ title, class: cls, children }: { title?: string; class?: string; children?: ComponentChildren }) {
  return (
    <div class={`kad ${cls ?? ""}`}>
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}
