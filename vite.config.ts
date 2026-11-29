import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import preact from "@preact/preset-vite";

// Hidang fail onnxruntime-web (.mjs/.wasm) mentah dari public/ort/
// (Vite sebaliknya mengubah import .mjs dalam /public dan ORT gagal dimuat).
function rawOrt(): Plugin {
  const dir = path.resolve("public/ort");
  return {
    name: "raw-ort",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = (req.url ?? "").match(/^\/ort\/([\w.-]+?)(\?.*)?$/);
        if (!m) return next();
        const f = path.join(dir, m[1]);
        if (!fs.existsSync(f)) return next();
        res.setHeader("Content-Type", f.endsWith(".wasm") ? "application/wasm" : "text/javascript");
        fs.createReadStream(f).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [preact(), rawOrt()],
});
