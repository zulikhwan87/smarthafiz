import QRCode from "qrcode";
import { useEffect, useRef, useState } from "preact/hooks";
import { setLink } from "../../sets/codec";
import type { TeacherSet } from "../../storage";
import { useApp } from "../context";
import { Button } from "./Button";
import { Card } from "./Card";

export function ShareSheet({ set, onClose }: { set: TeacherSet; onClose: () => void }) {
  const { toast } = useApp();
  const [link, setLinkText] = useState("");
  const [qr, setQr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const key = JSON.stringify(set);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const l = await setLink(set, location.origin + location.pathname);
        if (!alive) return;
        setLinkText(l);
        const url = await QRCode.toDataURL(l, { margin: 1, width: 240 });
        if (alive) setQr(url);
      } catch {
        if (alive) toast("Gagal menjana pautan");
      }
    })();
    return () => {
      alive = false;
    };
  }, [key]);

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("tiada clipboard");
      await navigator.clipboard.writeText(link);
      toast("Pautan disalin");
    } catch {
      input.current?.focus();
      input.current?.select();
      toast("Salin pautan yang dipilih");
    }
  };

  return (
    <Card title={`Kongsi: ${set.title}`}>
      <input ref={input} class="medan-teks" aria-label="Pautan set" readOnly value={link} onFocus={(e) => (e.currentTarget as HTMLInputElement).select()} />
      <div class="baris" style="margin-top:8px">
        <Button variant="lembut" disabled={!link} onClick={copy}>Salin</Button>
        {link && (
          <a class="btn hijau" style="text-decoration:none" target="_blank" rel="noopener"
            href={"https://wa.me/?text=" + encodeURIComponent(`${set.title}\n${link}`)}>Kongsi ke WhatsApp</a>
        )}
      </div>
      <div class="tengah" style="margin-top:10px">
        {qr ? <img src={qr} alt="Kod QR set" width={240} height={240} /> : <span class="sub-gelap">Menjana QR…</span>}
      </div>
      <Button variant="lembut" full style="margin-top:10px" onClick={onClose}>Tutup</Button>
    </Card>
  );
}
