// Jana ikon PWA (mikrofon putih dalam bulatan merah jambu atas kuning) tanpa fon emoji: lukisan vektor ringkas
// yang disampel 3x3. Guna pngjs (sudah ada sebagai kebergantungan qrcode). Output: public/icons/icon-{192,512}.png
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";

const YELLOW = [0xff, 0xf2, 0x00], PINK = [0xff, 0x2e, 0x9a], WHITE = [255, 255, 255];
const dSeg = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - ax - t * vx, py - ay - t * vy);
};
function colorAt(x, y) {
  let c = YELLOW;
  if (Math.hypot(x - 0.5, y - 0.5) <= 0.34) c = PINK;
  if (dSeg(x, y, 0.5, 0.36, 0.5, 0.48) <= 0.075) c = WHITE; // badan mikrofon
  const r = Math.hypot(x - 0.5, y - 0.48);
  if (y >= 0.48 && Math.abs(r - 0.125) <= 0.014) c = WHITE; // lengkung
  if (dSeg(x, y, 0.5, 0.605, 0.5, 0.68) <= 0.014) c = WHITE; // tiang
  if (dSeg(x, y, 0.43, 0.68, 0.57, 0.68) <= 0.014) c = WHITE; // tapak
  return c;
}
fs.mkdirSync("public/icons", { recursive: true });
for (const N of [192, 512]) {
  const png = new PNG({ width: N, height: N });
  const S = 3;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const acc = [0, 0, 0];
    for (let sj = 0; sj < S; sj++) for (let si = 0; si < S; si++) {
      const c = colorAt((i + (si + 0.5) / S) / N, (j + (sj + 0.5) / S) / N);
      acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
    }
    const o = (j * N + i) * 4;
    png.data[o] = acc[0] / (S * S); png.data[o + 1] = acc[1] / (S * S); png.data[o + 2] = acc[2] / (S * S); png.data[o + 3] = 255;
  }
  fs.writeFileSync(path.join("public/icons", `icon-${N}.png`), PNG.sync.write(png));
}
