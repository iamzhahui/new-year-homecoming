import { createServer } from "vite";
import { mkdtemp } from "node:fs/promises";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const cacheDir = await mkdtemp(join(tmpdir(), "chengdu-vite-"));
// The dev server can handle SIGTERM itself. Also clean up the temporary
// cache on that exit path and on a strict-port startup failure.
process.once("exit", () => rmSync(cacheDir, { recursive: true, force: true }));
const server = await createServer({
  configFile: false, root: process.cwd(), cacheDir,
  optimizeDeps: {include: [
    "react","react-dom/client","react/jsx-dev-runtime","lucide-react","three",
    "three/examples/jsm/objects/Reflector.js","three/examples/jsm/loaders/GLTFLoader.js",
    "three/examples/jsm/utils/BufferGeometryUtils.js", "three/examples/jsm/libs/fflate.module.js",
  ]},
  server: { host: "127.0.0.1", port: 5318, strictPort: true, open: process.argv.includes("--open") },
  plugins: [{
    name: "chengdu-preview",
    configureServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (req.url?.split("?")[0] !== "/") return next();
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>年到万家 · 成都</title><body style="margin:0;background:#0c1b2b"><div id="root"><div style="height:100dvh;background:url(/places/chengdu/arrival.svg) center bottom/cover no-repeat"></div></div><script type="module" src="/app/stations/chengdu/preview.jsx"></script></body></html>');
      });
    }
  }]
});
async function stop() { await server.close(); process.exit(0); }
process.on("SIGINT", stop); process.on("SIGTERM", stop);
await server.listen(); server.printUrls();
