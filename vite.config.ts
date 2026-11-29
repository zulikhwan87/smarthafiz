import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";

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
  // Tapak projek GitHub Pages: https://zulikhwan87.github.io/smarthafiz/
  base: "/smarthafiz/",
  // Tilawa mengimport "onnxruntime-web/all" (termasuk WebGPU/jsep, 29 MB, dan nama fail jsep dikodkan keras).
  // Kita guna backend wasm sahaja: alias ke binaan wasm tanpa bundel (.wasm dimuat dari public/ort melalui wasmPaths).
  resolve: {
    alias: [{ find: /^onnxruntime-web\/all$/, replacement: path.resolve("node_modules/onnxruntime-web/dist/ort.wasm.min.mjs") }],
  },
  plugins: [
    preact(),
    rawOrt(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "SmartHafiz",
        short_name: "SmartHafiz",
        description: "Murajaah hafazan dengan suara, semakan pada peranti.",
        lang: "ms",
        theme_color: "#FFF200",
        background_color: "#7B2FF7",
        display: "standalone",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: [
          "**/*.{js,css,html,woff2,png,json}",
          "ort/ort-wasm-simd-threaded.{wasm,mjs}",
          "tilawa/v1/**/*.{onnx,json}",
        ],
        // ORT wasm yang Vite pancarkan ke dist/assets (varian WebGPU) tidak digunakan.
        globIgnores: ["**/*jsep*", "**/*asyncify*", "**/*jspi*", "assets/*.wasm"],
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ],
});
