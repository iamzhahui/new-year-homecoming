// Run only this station, without writing to the shared Vite cache.
import { build } from "esbuild";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root=fileURLToPath(new URL("../../../",import.meta.url));
const origin="http://127.0.0.1:5316";
const page="/stations/harbin";
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#142d48"><title>哈尔滨 · 年到万家</title>
<link rel="stylesheet" href="/harbin.css"><link rel="icon" href="data:,">
</head><body style="margin:0;background:#142d48"><div id="harbin"></div>
<script type="module" src="/harbin.js"></script></body></html>`;
let files;
async function bundle() {
  const result=await build({
    absWorkingDir:root, write:false, bundle:true, minify:true, legalComments:"none",
    jsx:"automatic", format:"esm", outdir:"dist", entryNames:"harbin", target:"es2022",
    external:["/atlas.png","/mobile.png","/places/harbin/arrival.jpg"],
    define:{"process.env.NODE_ENV":'"production"'},
    stdin:{loader:"jsx",resolveDir:root,contents:`
      import { createRoot } from "react-dom/client";
      import "./app/globals.css";
      import Page from "./app/stations/harbin/page.jsx";
      createRoot(document.getElementById("harbin")).render(<Page/>);
    `},
  });
  files=Object.fromEntries(result.outputFiles.map(f=>[f.path.slice(f.path.lastIndexOf("/")),f.contents]));
}
const server=createServer(async (req,res)=>{
  const send=(type,data,status=200)=>{
    res.writeHead(status,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(data);
  };
  try {
    const path=new URL(req.url,origin).pathname;
    if (path==="/" || path===page || path===page+"/") {
      await bundle();
      return send("text/html; charset=utf-8",html);
    }
    if (files?.[path]) return send(path.endsWith(".js")?"text/javascript":"text/css",files[path]);
    if (/^\/places\/harbin\/(ice-park\.bin|park\.json|arrival\.jpg)$/.test(path)) {
      return send(path.endsWith(".jpg")?"image/jpeg":path.endsWith(".bin")?"application/octet-stream":"application/json",await readFile(join(root,"public",path)));
    }
    send("text/plain","Not found",404);
  } catch (err) {
    console.error(err);
    send("text/plain","Unable to build the Harbin preview.",500);
  }
});
const launch=process.argv.includes("--open");
function openPreview() {
  console.log(origin+page);
  if (launch) execFile("/usr/bin/open",[origin+page],err=>{
    if(err)console.log("请在浏览器中打开上面的本机地址。");
  });
}
server.on("error",async err=>{
  if (launch && err.code==="EADDRINUSE") {
    try {
      const res=await fetch(origin+page,{redirect:"error",signal:AbortSignal.timeout(4000)});
      if (res.ok && (await res.text()).includes("<title>哈尔滨 · 年到万家</title>")) {
        openPreview();
        return;
      }
    } catch { /* another app owns the port */ }
  }
  console.error(err.code==="EADDRINUSE"?"哈尔滨预览端口 5316 已占用。":err.message);
  process.exitCode=1;
});
server.listen(5316,"127.0.0.1",()=>{
  console.log("哈尔滨站已启动，关闭此终端或按 Control+C 即可结束试玩。");
  openPreview();
});
