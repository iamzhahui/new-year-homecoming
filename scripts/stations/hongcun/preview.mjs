// Standalone, loopback-only preview of the same React page used by the host.
// Build in memory. Never write into the shared Vite cache or node_modules.
import { build } from "esbuild";
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { Readable } from "node:stream";
import { roomPath,roomResponse } from "../../../app/stations/hongcun/room-store.mjs";

const root=fileURLToPath(new URL("../../../",import.meta.url));
const url="http://127.0.0.1:5312";
const page="/stations/hongcun";
const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#173733">
<title>年到万家 · 黄山宏村</title>
<link rel="preload" as="image" href="/places/hongcun/moon-letter.webp" fetchpriority="high">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/hongcun.css">
</head><body style="margin:0;background:#183832"><div id="root"><div class="hc"><section class="hc-opening" aria-busy="true">
<img src="/places/hongcun/moon-letter.webp" alt="" fetchpriority="high">
<div class="hc-inscription"><div class="hc-place">年到万家<i></i>安徽 · 黄山</div>
<h1>宏村<i>黄山</i></h1><h2>鱼灯寻月</h2><p>画桥下漂来一封信，红梅印里藏着鱼灯的秘密。</p>
<div class="hc-gate-foot" role="status"><i></i>正在铺开宏村画卷…</div></div></section></div></div>
<script type="module" src="/hongcun.js"></script></body></html>`;
async function bundle() {
  const out=await build({
    absWorkingDir:root,
    stdin:{contents:`import { createRoot } from "react-dom/client";
      import Hongcun from "./app/stations/hongcun/page.jsx";
      createRoot(document.getElementById("root")).render(<Hongcun/>);`,
      sourcefile:"hongcun.jsx",loader:"jsx",resolveDir:root},
    format:"esm",bundle:true,jsx:"automatic",target:"es2022",
    define:{"process.env.NODE_ENV":'"production"'},
    write:false,outfile:"hongcun.js",minify:true,logLevel:"silent",
  });
  return new Map(out.outputFiles.map(f=>["/"+f.path.split("/").at(-1),f.contents]));
}
const scene="/places/hongcun/waterside.bin";
let files=await bundle();
const server=createServer(async(req,res)=>{
  let pathname;
  try{pathname=new URL(req.url,url).pathname;}
  catch{res.writeHead(400);res.end();return;}
  res.setHeader("Cache-Control","no-store");
  if(pathname===roomPath&&req.method==="POST"){
    try{
      const response=await roomResponse(new Request(url+pathname,{
        method:"POST",headers:req.headers,body:Readable.toWeb(req),duplex:"half",
      }));
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(await response.text());
    }catch{res.writeHead(400);res.end();}
    return;
  }
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);res.end();return;}
  if(pathname==="/"||pathname===page||pathname===page+"/"){
    if(process.argv.includes("--dev")){
      try{files=await bundle();}
      catch(e){res.writeHead(500,{"Content-Type":"text/plain; charset=utf-8"});res.end(e.message);return;}
    }
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
    res.end(html);
  }else if(files.has(pathname)){
    res.writeHead(200,{"Content-Type":pathname.endsWith(".css")?"text/css":"text/javascript"});
    res.end(files.get(pathname));
  }else if(pathname===scene||pathname==="/places/hongcun/moon-letter.webp"){
    const path=join(root,"public",pathname);
    try{
      res.writeHead(200,{"Content-Type":pathname===scene?"application/octet-stream":"image/webp","Content-Length":statSync(path).size});
      const source=createReadStream(path);
      source.on("error",()=>res.destroy());
      source.pipe(res);
    }catch{res.writeHead(404);res.end();}
  }else{
    res.writeHead(404);res.end();
  }
});
server.on("error",e=>{console.error(e.code==="EADDRINUSE"?"宏村端口 5312 已占用":e.message);process.exitCode=1;});
server.listen(5312,"127.0.0.1",()=>{
  console.log("黄山宏村 · "+url+page+"  (Ctrl+C 结束)");
  if(process.argv.includes("--open")&&process.platform==="darwin"){
    const browser=spawn("/usr/bin/open",[url+page],{stdio:"ignore"});
    browser.on("error",()=>console.log("可在浏览器中打开上方地址。"));
    browser.unref();
  }
});
