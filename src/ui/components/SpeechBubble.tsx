import type { ComponentChildren } from "preact";
export function SpeechBubble({ right, children }: { right?: boolean; children?: ComponentChildren }) {
  return <div class={`belon${right ? " kanan" : ""}`}>{children}</div>;
}
