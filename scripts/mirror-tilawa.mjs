// Cermin aset Tilawa (model lite + rujukan) ke public/tilawa/v1/ supaya app berfungsi luar talian.
// Sha256 disahkan dengan registry dalam @tilawa/core. Boleh dijalankan semula (fail sah dilangkau).
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.TILAWA_BASE ?? "https://tilawa.dev/v1/";
const OUT = path.resolve("public/tilawa/v1");
const core = path.resolve("node_modules/@tilawa/core/dist");
const registry = JSON.parse(fs.readFileSync(path.join(core, "runtime/models-v1.json"), "utf8"));
const { REFERENCE } = await import(path.join(core, "defaults.js").replace(/^/, "file://"));

const lite = registry.tiers.find((t) => t.tier === "lite");
const files = [
  { rel: `${lite.base}model.onnx`, bytes: lite.bytes, sha256: lite.sha256 },
  { rel: REFERENCE.path, bytes: REFERENCE.bytes, sha256: REFERENCE.sha256 },
];

const sha = (b) => createHash("sha256").update(b).digest("hex");
for (const f of files) {
  const dest = path.join(OUT, f.rel);
  if (fs.existsSync(dest) && sha(fs.readFileSync(dest)) === f.sha256) {
    console.log(`ok (sedia ada)  ${f.rel}`);
    continue;
  }
  console.log(`muat turun      ${f.rel}`);
  const res = await fetch(BASE + f.rel);
  if (!res.ok) throw new Error(`${res.status} ${BASE + f.rel}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length !== f.bytes || sha(buf) !== f.sha256) throw new Error(`sha256/saiz tidak sepadan: ${f.rel}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  console.log(`disahkan        ${f.rel} (${buf.length} bait)`);
}
