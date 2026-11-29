import type { Question } from "../../questions/types";
import { buildReport } from "../../report";
import type { VoiceEngine } from "../../voice/engine";
import type { VoiceState } from "../../voice/reducer";
import { Button } from "./Button";

/** Bina laporan ringkas dan buka WhatsApp (tiada data dihantar secara automatik). */
export function ReportButton({ q, state, engine }: { q: Question; state: VoiceState; engine: VoiceEngine }) {
  const onClick = () => {
    const text = buildReport(q, state, engine.modelInfo?.() ?? null, navigator.userAgent);
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  };
  return <Button variant="garis" full onClick={onClick}>Laporkan: saya baca betul</Button>;
}
