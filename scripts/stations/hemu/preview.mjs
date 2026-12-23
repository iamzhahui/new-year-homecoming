// Standalone station shell. Does not load the shared Vinext worker or its cache.
import { build, createServer } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const dir = fileURLToPath(new URL("../../../", import.meta.url));
const model = "places/hemu/valley.bin";
const config = {
  configFile: false,
  root: resolve(dir, "app/stations/hemu"),
  cacheDir: resolve(dir, ".sites-runtime/vite-hemu"),
  publicDir: false,
  plugins: [
    react(),
    {
      name: "hemu-assets",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split("?")[0] !== "/" + model) return next();
          res.setHeader("Content-Type", "application/octet-stream");
          res.end(readFileSync(resolve(dir, "public", model)));
        });
      },
      generateBundle() {
        this.emitFile({ type: "asset", fileName: model, source: readFileSync(resolve(dir, "public", model)) });
      },
    },
  ],
  build: {
    outDir: resolve(dir, "dist/hemu"),
    emptyOutDir: true,
    // Keep the engine cacheable when the village or the journal changes.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "three-core", test: /\/three\/build\/three\.core\.js/ },
            { name: "three-webgl", test: /\/three\/build\/three\.module\.js/ },
            { name: "react", test: /\/node_modules\/(?:react|react-dom|scheduler)\// },
          ],
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5314,
    strictPort: true,
    open: process.argv.includes("--open"),
    fs: { allow: [resolve(dir, "app/stations/hemu"), resolve(dir, "node_modules")] },
  },
};

if (process.argv.includes("--build")) {
  await build(config);
} else {
  const server = await createServer(config);
  await server.listen();
  server.printUrls();
  server.bindCLIShortcuts({ print: true });
}
