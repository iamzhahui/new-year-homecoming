# 杭州 · 春游西湖

## 从断桥逛到小瀛洲

本轮杭州分支单独在 [5311 端口](http://127.0.0.1:5311/) 试玩。根目录的九站入口跟随集成分支，版本可能不同。启动命令见下方「本机验证」。

从断桥出发，走到桥脊点「回望残雪」。在白堤绢灯铺选灯面、穗色和祝字。小地图可以带你换船上岛，到小瀛洲再点「泛舟看三塔」，小船会绕岛到南侧。到位后点「船头挂灯」，可以拍自己的三塔倒影。途中拖动画面或按方向键就能自己开船。

- 在手机上拖动画面转头，轻点方向键迈一步，按住连续走。电脑可用 WASD 移动，左右方向键转身，上下方向键前进后退，步行时按 Shift 加速。到码头点「登船」「靠岸」或按空格。
- 点小地图选地点，沿路自动走或换船。手动移动或转动视角随时接管。地图有十景、湖畔茶寮、西湖绢灯，以及西里湖、郭庄水榭、杨公堤、茅家埠茶径、芦苇湾五处西岸停留点。十景手账只记十景。
- 试试点曲院荷花、花港水面或南屏的钟。走上雷峰塔室外台阶，到回廊看湖。来到亭子旁点「坐下休息」，点「起身」或直接移动即可离席。朝阳、晴昼、晚霞、夜晚按系统时刻换算杭州日出日落，随时间变化，入夜有烟花。右上角可静音。音乐和音效需要浏览器允许互动后播放。
- 三潭印月可单人游玩、两人分工或 2 至 4 人划龙舟。两人可换位划桨与挂灯。房间同步的是玩法进度和取景状态，照片在各自浏览器生成。试玩地址使用本机回环网络，可在同一台电脑的两个独立浏览器会话中测试，外地朋友无法直接打开本机地址。
- 在柳浪闻莺草坪，从古筝旁沿台前走向扇舞、鞭炮和春联摊。找猫可以留意桥头、白堤铺面、柳岸、花港、塔前和湖心。集齐十景，或找齐六只猫并体验四项游园活动，会出现「放烟花」。开启减少动态效果时隐藏烟花。
- 手账、寻猫游园进度与茶点、绢灯选择保留在当前浏览器。切换端口或使用隐私窗口会看到独立的存档。

## 地理与创作

湖面、堤岸、岛屿和西侧群山采用压缩比例，方便一趟走完。十景以[西湖十景资料](https://z.hangzhou.com.cn/2022/syjy/content/content_8420812.html)为线索。[断桥雪后](https://hznews.hangzhou.com.cn/chengshi/content/2013-01/06/content_4549187_0.htm)的桥坡、[小瀛洲与三潭](https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773112.htm)的内湖和岛南石塔、[双峰插云](https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773122.htm)的远眺视角各自独立。南岸的轮廓参考[雷峰塔](https://z.hangzhou.com.cn/2022/syjy/content/content_8421276.html)和[南屏晚钟](https://hznews.hangzhou.com.cn/chengshi/content/2017-01/05/content_6436088.htm)。

西岸参考[郭庄赏梅](https://hznews.hangzhou.com.cn/wghz/content/2025-02/24/content_8867213.htm)和[茅家埠水岸](https://ywhz.hangzhou.com.cn/hssj/content/content_6218769.htm)。绢灯铺、茶寮、芦苇湾、春节龙舟、烟花与互动路线均为游戏创作。光照按时间估算，雪景、梅花、月相和晴空为美术设定。实际游览请以景区指引为准。

本轮改动、画面复盘与验收范围见[杭州接入与复盘](integration.md)。

## 复用 Blender 模型

在 Blender 的资产浏览器中选取标记为 `West Lake` 的集合，或通过「文件 → 追加 → Collection」取出单件。主库按米建模，Z 轴向上，集合偏移对齐地面或水线。人物在源文件中朝向 −Y，导出后朝向 +Z。修改人物时保留腿、手臂和道具的旋转中心。布景方法参考 [Blender Studio 的场景细节示例](https://studio.blender.org/blog/sprite-fright-set-dressing-tips/)。

| 源文件 | 内容 | 网页资源 |
|---|---|---|
| [湖畔主库](../../../art/hangzhou/library/lake-kit.blend) | 52 个集合，含近远景植被、建筑、行人和道具 | `public/hangzhou/lake-kit.bin`，gzip 压缩的 GLB |
| [龙舟](../../../art/hangzhou/three-pools/dragon-boat.blend) | 1 个集合，含四个船员席位、桨、鼓槌 | `public/hangzhou/three-pools/dragon-boat.glb`，进龙舟时才加载 |

在杭州工程根目录按需运行下面的命令。重新生成会覆盖相应的源文件和网页资源，手工改动要先保留在生成脚本中。主库调用 `lake_details.py` 和共用的 `art/south/studio.py`。资源内容变化时，分别检查 `app/lake-library.mjs`、`app/lake-shots.js` 的缓存版本和模型节点名称。发布目录单文件上限 25 MiB。

```sh
blender -b --factory-startup -t 3 --python-exit-code 1 -P art/hangzhou/lake-kit.py
blender -b --factory-startup -t 3 --python-exit-code 1 -P art/hangzhou/dragon-boat.py
```

## 本机验证

在 `工程/hangzhou` 使用共享依赖。现有本地同游表已经初始化，若在全新的本地环境中测试房间，需要先将 `drizzle/0001_hangzhou_rooms.sql` 应用到本地 D1 的同一份 `.wrangler/state`。本地测试无需访问生产数据库。

```sh
node --test tests/*.test.mjs
npm run build
npm run start -- --port 5311
```

服务启动后在杭州目录的另一终端运行 `node scripts/check-hangzhou-preview.mjs http://127.0.0.1:5311`。完成后在运行服务的终端按 Control+C。
