# 共同开发《年到万家》

欢迎从一座城、一段玩法或公共能力开始。先试玩再提出体验目标和验收方式；让每站拥有独立的地方特色，而不是重复换皮。

## 贡献范围

- 先从最新 main 创建自己的开发分支，避免直接修改 main；通过 PR 提交可审阅的小增量。不同城市并行开发，公共入口或跨城变更先与集成方协调。
- 城市实现通常位于 `app/stations/<city>/`、`art/south/<city>/`、`public/places/<city>/`、`docs/stations/<city>/`、`scripts/stations/<city>/` 和 `tests/stations/<city>/`。杭州使用 `app/Hangzhou*`、`app/Lake*`、`art/hangzhou/`、`public/hangzhou/` 等专用路径；先看各站接入文档与实际源码。
- 公共地图、语言、音乐、跨城年礼和房间协议由统一集成维护。不要替换其他城市未完成的内容。资源使用可编辑 Blender 对象/Collection、稳定命名，保留来源与许可；每个发布静态文件不得超过 25 MiB。
- 不提交凭据、私人信息、设备数据、数据库文件、构建产物、未授权的第三方素材、`.sites-runtime/` 或 `.wrangler/`。不修改生产数据库、不自行部署 Cloudflare。

## 本地验证

```sh
npm run install:ci        # 新 checkout 只安装一次
npm run dev              # 打开输出的本机 URL
node --test --test-concurrency=1 tests/*.test.mjs tests/stations/*/*.test.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
```

单站开发先运行站点 `integration.md` 中列出的检查。新玩法需要至少验证：可从地图进入、能真实抵达地点并互动、完成结果保存、退出后无残留监听；更换语言、触屏布局和低动态设置正常。多人路径需要单独验证跨客户端状态同步、断线和离开；未完成正式联调的入口保持关闭。实际手机帧率和体验不以模拟测试代替。

## PR 说明

1. 本次范围（城市 / 公共能力）。
2. 玩家变化、截图或短视频（实机和概念图注明）。
3. 测试、构建与未验证项；改动资产的原创/授权来源与静态体积。
4. 对公共接口、数据库、存档及旧版本兼容的影响。

集成方在确认范围后统一合并，隔离构建并检查全量测试、类型、模型以及线上真实房间；通过后发布原有公开 Worker。仓库已建立站点交付 PR 监听机制以配合内部九站流程，协作者也可以正常创建 PR，由集成方核验；不需要使用生产凭据，也不要绕过集成门禁。

## Blender 手工编辑与导出

- `.blend` 是可编辑原稿，请先建独立分支并保存版本。在原稿的独立对象、Collection、材质与稳定命名基础上修订。不要使用模型生成器直接重跑并覆盖手工成果；各站的导出流程有差异。
- 三亚：`art/south/sanya/bay-kit.blend` 包含 12 组可编辑模型。保存手工修改后，按 [三亚集成说明](docs/stations/sanya/integration.md) 中的 `kit.py -- --export-only` 仅重新导出 `bay-kit.bin`；不带该选项会重新生成并写回 .blend。
- 杭州：`art/hangzhou/library/lake-kit.blend` 是布局后的可编辑资产库。现有 `lake-kit.py` 先导出运行资源，再移动根对象形成展览布局并保存 .blend，所以不能直接把这个新布局的整体场景导成 web 资源。请与杭州站一起明确要编辑的 Collection、原始坐标、pivot 和变换；在独立副本验证导出一致性，不盲重跑生成器覆盖源文件。
- 新模型 PR 同时包含可编辑 .blend、对应导出资源、需要的脚本/文档、原创资产来源，并核验对象命名、路径/碰撞、加载、坐标与模型尺寸。若要更换资源字节，应同时更新版本化加载键或缓存策略；实际运行画面与 Blender 原稿需分别验收。

## 九站界面统一标准

所有新站点迭代必须先阅读 [九站统一 UI/交互规范](docs/design/nine-station-ui-framework.md)。公共 HUD、北京时间、首页语言、任务入口、地图视觉与入城封面统一维护在 `app/station-ui/`；各站只适配真实地点、进度、导航、照片和玩法回调，保持自己的地图数据、模型及任务，不重新发明一套公共操作栏。集成时必须保留用户已发布的统一组件，尤其不能因切换语言重置场景、房间或存档。公共样式或接口变更先与集成方协调。
