# 年到万家 · A Thousand New Year Lights

[**免费试玩**](https://nian.iamzhahui.cn/) · [**Play in English**](https://nian.iamzhahui.cn/?lang=en) · [反馈体验 / Send feedback](https://github.com/iamzhahui/new-year-homecoming/issues/new)

[24 秒九城实机短片 / Watch the trailer](https://nian.iamzhahui.cn/nian-trailer.mp4) · [扫码海报 / Game poster](https://nian.iamzhahui.cn/nian-poster.jpg)

西湖的第一盏水灯，离船头只有几桨。你会先去划船，还是沿着雪地里的脚印，去禾木找一只走散的羊？

[![年到万家 · 宏村月沼鱼灯，点击开始游戏](public/places/hongcun/moon-letter.webp)](https://nian.iamzhahui.cn/)

《年到万家》是一款中英文 3D 新春网页游戏。九座城藏着 144 盏灯，任选一座，找到三盏就能收下这座城的印记。手机和电脑都能玩，无需下载或注册。

**第一趟怎么玩**

- **一个人**　点击地图上的城市，打开左上角的寻灯任务。想去别处，点右上圆地图看路线。
- **和朋友**　从首页「邀好友」进入「西湖双人同游」，把房间链接私发给朋友。想公开推荐游戏，用「分享九城试玩链接」，里面不含房间号。
- **怎么走**　首页按回车可直接去杭州。手机用左下圆摇杆移动，拖动画面环顾。电脑用 WASD 移动，左右方向键转身，E 互动，M 地图，J 手账，P 拍照。
- **保存进度**　寻灯进度保存在当前浏览器中。建议用支持 WebGL 2 的现代浏览器直接打开，尽量别用无痕模式。旧试玩域名的本地进度不会自动迁移，[原入口仍保留](https://new-year-homecoming.zhahui.workers.dev/)。

**A Thousand New Year Lights** is a free bilingual 3D browser game about Lunar New Year in China. Start anywhere on the map. Row across West Lake, follow tracks in the snow in Hemu, or solve a lantern mystery at Guangzhou’s flower market. Find three lanterns in a town to earn its seal. There are 144 to find across nine stops.

[Play in English](https://nian.iamzhahui.cn/?lang=en) on desktop or mobile. Press Enter on the main map to start in Hangzhou. Use WASD or the round joystick, drag to look around, and press E to interact. Open the round map for directions. For two-player co-op, choose **Invite → Start West Lake co-op** and send the private room link to a friend. Other stops are solo or local experiences.

如果愿意告诉我们第一盏灯是在哪找到的，或在哪一步迷了路，请在 [Issues](https://github.com/iamzhahui/new-year-homecoming/issues) 留下城市、设备和浏览器。请勿公开房间链接或个人资料。

## 九站与开发协作

- [当前九站集成版本与联机能力](public/integration-stations.json)
- [制作与开源致谢 / Credits and licenses](public/credits.txt)
- [开发协作指南](CONTRIBUTING.md)

九站： [杭州](docs/stations/hangzhou/integration.md) · [黄山宏村](docs/stations/hongcun/integration.md) · [北京什刹海](docs/stations/beijing/integration.md) · [阿勒泰禾木](docs/stations/hemu/integration.md) · [三亚](docs/stations/sanya/integration.md) · [哈尔滨](docs/stations/harbin/integration.md) · [汕头潮阳](docs/stations/chaoyang/integration.md) · [成都](docs/stations/chengdu/integration.md) · [广州](docs/stations/guangzhou/integration.md)。

## 本地开发

需要 Node.js >=22.13、Git 和支持 WebGL 2 的浏览器。编辑 Blender 原稿时另需 Blender；试玩已导出的模型不需要 Blender。

```sh
npm run install:ci
npm run dev
# 测试与生产构建
node --test --test-concurrency=1 tests/*.test.mjs tests/stations/*/*.test.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
npm start
```

在浏览器打开命令打印的本机地址。若需测试持久化房间，按下文 Local D1 migrations 在**本地**数据库应用仓库中的迁移。不要使用生产凭据。

技术栈：React 19 / Three.js / Vinext / Vite / TypeScript / Cloudflare Workers + D1。站点以独立组件按需加载；美术源为 Blender，发布为 GLB 或 gzip 压缩的二进制包。原始框架开发说明保留在下方。

## 原始框架运行说明（Vinext）

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git and `tar` (including Windows `tar.exe`) are required for publishing; portable publication does not require Bash

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

Publish archives outside the source checkout or under its ignored `outputs/` directory. Local `.env*`, `.dev.vars*`, TypeScript build state, and tool runtime directories are ignored; keep the hosting manifest, migrations, and authored scripts in source control.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For managed Linux browser QA, follow the Sites skill's managed preview reference. The daemon runs the project's Vite dev script with `--host 0.0.0.0 --port 4173 --strictPort`; use the CLI's returned URL. The ignored local profile survives the daemon's cleared environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `worker/index.ts` is the production Worker entrypoint and preserves request-scoped connector bindings
- `scripts/vite/` contains the maintained Vite integrations and the vendored Sites plugin license
- `scripts/connector-preview/` contains the local connector preview Worker and session helpers
- the remaining `scripts/` files select execution profiles and run installation, development, and builds; the plugin's helpers orchestrate the Sites lifecycle
- `dist/` contains generated deployment output; `.vinext/`, `.wrangler/`, and `.sites-runtime/` contain ignored local tool state
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
