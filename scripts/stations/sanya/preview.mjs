// The station worktree shares dependencies, but never writes to their cache.
// Serve only this entry point and this station's public files, on loopback.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const prefix = '/stations/sanya/';
const output = path.join(root, 'dist/sanya');
const files = new Map();
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>年到万家 · 三亚</title><link rel="icon" href="data:,">
<link rel="stylesheet" href="/sanya.css"></head>
<body style="margin:0"><div id="root"></div><script type="module" src="/sanya.js"></script></body></html>`;
let version = 0,
  building;
async function bundle() {
  const source = path.join(root, 'app/stations/sanya');
  const stamps = await Promise.all(
    (await readdir(source)).map(async (f) => (await stat(path.join(source, f))).mtimeMs)
  );
  const stamp = Math.max(...stamps);
  if (stamp === version) return;
  const result = await build({
    absWorkingDir: root,
    write: false,
    bundle: true,
    splitting: true,
    format: 'esm',
    jsx: 'automatic',
    target: 'es2022',
    outdir: output,
    entryNames: 'sanya',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    stdin: {
      resolveDir: root,
      loader: 'jsx',
      contents: `
      import {createRoot} from 'react-dom/client';
      import Page from './app/stations/sanya/page.jsx';
      createRoot(document.getElementById('root')).render(<Page/>);`,
    },
  });
  for (const file of result.outputFiles) {
    if (file.contents.length > 25 * 1024 ** 2) throw Error('Oversize chunk ' + file.path);
    files.set('/' + path.basename(file.path), file.contents);
  }
  version = stamp;
  console.log(
    '三亚页面已构建',
    result.outputFiles
      .map((f) => path.basename(f.path) + ' ' + Math.round(f.contents.length / 1024) + ' KiB')
      .join(', ')
  );
}
await bundle();
if (!process.argv.includes('--check')) {
  const url = 'http://127.0.0.1:5315' + prefix;
  const server = createServer(async (req, res) => {
    const route = new URL(req.url, url).pathname;
    function send(body, mime = 'text/html; charset=utf-8', status = 200) {
      res.writeHead(status, {
        'Content-Type': mime,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(body);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send('Method not allowed', 'text/plain', 405);
    if (route === prefix || route === prefix.slice(0, -1) || route === '/') {
      try {
        building ??= bundle().finally(() => {
          building = null;
        });
        await building;
        return send(html);
      } catch (error) {
        console.error(error.message);
        return send('Scene could not compile', 'text/plain', 500);
      }
    }
    if (files.has(route))
      return send(files.get(route), route.endsWith('.js') ? 'text/javascript' : 'text/css');
    if (/^\/places\/sanya\/[a-z0-9-]+\.bin$/.test(route)) {
      try {
        return send(await readFile(path.join(root, 'public', route)), 'application/octet-stream');
      } catch {
        return send('Missing prop', 'text/plain', 404);
      }
    }
    return send('Not found', 'text/plain', 404);
  });
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE' ? '端口 5315 已使用，请确认原有三亚试玩是否仍在运行。' : e.message
    );
    process.exitCode = 1;
  });
  server.listen(5315, '127.0.0.1', () => {
    console.log(url, '\n按 Control + C 结束三亚试玩。');
    if (process.argv.includes('--open')) spawn('open', [url]);
  });
}
