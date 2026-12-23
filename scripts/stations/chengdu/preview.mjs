import { createServer } from "vite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const cacheDir = await mkdtemp(join(tmpdir(), "chengdu-vite-"));
const server = await createServer({
  configFile: false, root: process.cwd(), cacheDir,
  server: { host: "127.0.0.1", port: 5318, strictPort: true },
  plugins: [{
    name: "chengdu-preview",
    configureServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (req.url !== "/") return next();
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>成都站预览</title><body style="margin:0"><div id="root"></div><script type="module" src="/app/stations/chengdu/preview.jsx"></script></body></html>');
      });
    }
  }]
});
async function stop() { await server.close(); await rm(cacheDir, { recursive: true, force: true }); process.exit(0); }
process.on("SIGINT", stop); process.on("SIGTERM", stop);
await server.listen(); server.printUrls();
