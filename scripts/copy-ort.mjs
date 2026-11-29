// Salin hanya backend wasm biasa onnxruntime-web (simd-threaded .wasm + .mjs) ke public/ort/.
// Varian jsep/asyncify/jspi (WebGPU) tidak digunakan kerana Tilawa dijalankan dengan providers: ["wasm"].
import fs from "node:fs";
import path from "node:path";
const src = path.resolve("node_modules/onnxruntime-web/dist");
const dst = path.resolve("public/ort");
const KEEP = ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"];
if (fs.existsSync(src)) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(dst)) if (/^ort-wasm-/.test(f) && !KEEP.includes(f)) fs.rmSync(path.join(dst, f));
  for (const f of KEEP) fs.copyFileSync(path.join(src, f), path.join(dst, f));
}
