// Salin fail ORT (wasm + mjs) dari onnxruntime-web ke public/ort/.
import fs from "node:fs";
import path from "node:path";
const src = path.resolve("node_modules/onnxruntime-web/dist");
const dst = path.resolve("public/ort");
if (fs.existsSync(src)) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    if (/^ort-wasm-.*\.(wasm|mjs)$/.test(f)) fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
}
