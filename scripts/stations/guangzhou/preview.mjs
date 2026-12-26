// Station-only, in-memory build. No writes to the shared package directory.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile,stat } from "node:fs/promises";
import {createRooms,serveRoom} from "./rooms.mjs";
import { fileURLToPath } from "node:url";
import { context } from "esbuild";
import { renderToStaticMarkup } from "react-dom/server";
import Arrival,{ illustration, portrait } from "../../../app/stations/guangzhou/arrival.mjs";
import { spawn } from "node:child_process";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const port = 5319, url = "http://127.0.0.1:" + port;
const bundle = await context({
  absWorkingDir: root, write: false, bundle: true, format: "esm",
  target: "es2022", external: ["/*.png"], jsx: "automatic", splitting: true, minify: true,
  outdir: "dist/guangzhou", define: { "process.env.NODE_ENV": '"production"' },
  stdin: {
    loader: "jsx", resolveDir: root,
    contents: `import {createRoot} from "react-dom/client";
import "./app/globals.css";
import Guangzhou from "./app/stations/guangzhou/index.jsx";
const visit=new URLSearchParams(location.search).get("visit");
const visitor=visit!=null;
createRoot(document.getElementById("station")).render(<Guangzhou roomEndpoint="/stations/guangzhou/room" visitor={visitor} invitation={visit}/>);`,
  },
});
const files = new Map();
async function compile() {
  const {outputFiles} = await bundle.rebuild();
  files.clear();
  for (const file of outputFiles) files.set("/" + file.path.split("/").pop(), file.contents);
}
await compile();
if (process.argv.includes("--check")) {
  for (const [name, data] of files) console.log(name, data.length, "bytes");
  await bundle.dispose();
} else {
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#18352e"><title>年到万家 · 广州越秀迎春花市</title>
<link rel="preload" href="${illustration}" as="image" media="(aspect-ratio > 4/5)" fetchpriority="high">
<link rel="preload" href="${portrait}" as="image" media="(max-aspect-ratio:4/5)" fetchpriority="high">
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/stdin.css"></head>
<body style="margin:0;background:#102f37"><div id="station">${renderToStaticMarkup(Arrival())}</div><script type="module" src="/stdin.js"></script></body></html>`;
  const streets=JSON.parse(await readFile(root+"public/places/guangzhou/walk.json","utf8"));
  const rooms=createRooms(streets.zones[0]);
  const cleanup=setInterval(rooms.sweep,60_000);
  cleanup.unref();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control","no-store");
    res.setHeader("X-Content-Type-Options","nosniff");
    if (!["localhost:5319", "127.0.0.1:5319"].includes(req.headers.host)) return res.writeHead(403).end();
    try {
      const path = new URL(req.url, url).pathname;
      if (path==="/stations/guangzhou/room")return await serveRoom(req,res,rooms);
      if (!["GET","HEAD"].includes(req.method)) return res.writeHead(405).end();
      // Inspect the exact first frame even when the model is already cached.
      if (process.argv.includes("--dev") && path==="/stations/guangzhou/arrival")
        return res.writeHead(200, {"Content-Type":"text/html;charset=utf-8"}).end(html.slice(0,html.indexOf("<script"))+"</body></html>");
      if (["/","/stations/guangzhou","/stations/guangzhou/"].includes(path)) {
        if (process.argv.includes("--dev")) await compile();
        return res.writeHead(200, {"Content-Type":"text/html;charset=utf-8"}).end(html);
      }
      if (files.has(path)) {
        return res.writeHead(200, {"Content-Type":path.endsWith(".css")?"text/css":"text/javascript"}).end(files.get(path));
      }
      if (path === "/favicon.svg" || /^\/places\/guangzhou\/[\w-]+\.(json|bin|webp|mp3|glb)$/.test(path)) {
        const file = root + "public" + path;
        const {size} = await stat(file);
        const type = {json:"application/json", svg:"image/svg+xml", webp:"image/webp", mp3:"audio/mpeg"};
        res.writeHead(200, {"Content-Type": type[path.split(".").pop()] || "application/octet-stream", "Content-Length":size});
        return createReadStream(file).on("error", () => res.destroy()).pipe(res);
      }
      res.writeHead(404).end();
    } catch (error) {
      console.error(error.message);
      res.writeHead(500).end();
    }
  });
  server.on("error", async error => {
    console.error(error.message);
    await bundle.dispose();
    process.exitCode = 1;
  });
  server.listen(port,"127.0.0.1", () => {
    console.log("广州 · 越秀迎春花市", url);
    if (process.argv.includes("--open")) spawn("open",[url],{stdio:"ignore"});
  });
  for (const event of ["SIGINT","SIGTERM"]) process.once(event, async () => {
    clearInterval(cleanup);
    server.close();
    await bundle.dispose();
  });
}
