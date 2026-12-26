// Loopback-only station preview. Don't run the nine-city worker or write to
// the shared module cache. Exercise the same React tree, CSS and public assets.
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { handleDuet } from "../../../app/stations/chaoyang/duet/store.mjs";
import { localRooms } from "./local-rooms.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const station = "/stations/chaoyang";
const rooms = localRooms();
const scratch = await mkdtemp(join(tmpdir(), "chaoyang-vite-"));
const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>汕头潮阳 · 一篮好彩头｜年到万家</title><link rel="icon" href="/favicon.svg"></head>
<body><div id="root"></div><script type="module">
import React from 'react';
import {createRoot} from 'react-dom/client';
import '/app/globals.css';
import Page from '/app/stations/chaoyang/page.jsx';
createRoot(document.getElementById('root')).render(React.createElement(Page));
</script></body></html>`;

const server = await createServer({
  root, appType: "custom", configFile: false, cacheDir: scratch,
  css: { postcss: { plugins: [] } },
  plugins: [react(), {
    name: "chaoyang-preview",
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        const path = req.url.split("?")[0];
        if (path === station + "/duet") {
          const url = "http://127.0.0.1:5317" + path;
          const options = { headers: req.headers, method: req.method };
          if (req.method === "POST") {
            let body = "";
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 1024) {
                res.writeHead(413).end();
                return;
              }
            }
            options.body = body;
          }
          const response = await handleDuet(new Request(url, options), rooms);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
          return;
        }
        if (path !== station && path !== station + "/") return next();
        res.setHeader("Content-Type", "text/html;charset=utf-8");
        res.end(await vite.transformIndexHtml(station, html));
      });
    },
  }],
  optimizeDeps: { entries: ["app/stations/chaoyang/page.jsx"],
    include: ["react", "react-dom/client", "three", "lucide-react"] },
  server: {
    host: "127.0.0.1", port: 5317, strictPort: true,
    open: process.argv.includes("--open") ? station : false,
  },
});
let stopped = false;
const cleanup = async () => {
  if (stopped) return;
  stopped = true;
  await server.close();
  rooms.close();
  await rm(scratch, { recursive: true, force: true });
};
process.once("SIGINT", cleanup);
process.once("SIGTERM", cleanup);
try {
  await server.listen();
} catch (error) {
  await cleanup();
  throw error;
}
console.log("汕头潮阳  http://127.0.0.1:5317" + station);
