# 06 哈尔滨 · 冰城游园

## 本机试玩

在本站目录双击 [试玩哈尔滨.command](../../../scripts/stations/harbin/试玩哈尔滨.command)，或在本站根目录执行 `node scripts/stations/harbin/preview.mjs`，打开 [哈尔滨站](http://127.0.0.1:5316/stations/harbin)。关闭对应终端或按 Control+C 结束试玩。预览只监听本机，复用 `工程/main/node_modules`，在内存里打包本站页面与项目基础样式。

- 点雪地走过去，拖动画面转身。电脑用 WASD、方向键和 Shift，触屏用左下摇杆。接近向导后点人物、点动作按钮或按 F。
- 用地图选地点。选「带我走」可以沿路看风景，选「直接到达」可以跳到机位。移动、转向键或「停一下」可取消带路。按 M 打开地图，P 拍照，Esc 返回。
- 点时间可看朝阳、白昼、黄昏和灯夜回放，「此刻」按设备时钟推算哈尔滨当地太阳高度。设置内可选中文或英文、音效和音乐音量、静音、减少动态、省电模式。
- 亲友同屏可同时触摸，电脑上用 A 和 L 分别控制两人。一个人玩可以选向导搭档。本站没有跨设备房间。
- 印记、灯色、曲谱和相片存于当前浏览器与站点地址。每个机位只保留最新一张，可在相册下载。清除站点数据或更换浏览器后不会自动迁移。

## 三条走法

| 走法 | 去哪儿 | 怎么玩 |
| --- | --- | --- |
| 第一次到冰城 | 冰帆启航 → 梦想之树 → 松江暖屋 | 选鱼灯或羊灯，旋转冰芯让蓝尖与金点重合，三座灯台依次点亮。点「做冰灯」挑剪纸、祝愿、灯色、摆放位置。进屋用凉水缓冻梨，敲开冰壳，选姜茶或山楂汁。 |
| 带朋友上冰 | 西区冰滑梯 → 冰舞场 → 冰尜场 → 钻石海舞台 | 两条相邻滑道一起过金线，三次手动合拍后记录到达时差。冰舞可长按连滑、点按滑一段，两人各滑三段写福。冰尜顺势连抽亮三环。最后听一段冰鼓，按顺序回一句。 |
| 找光和冰纹 | 迎春冰雕园 → 冰灯长廊 → 雪花摩天轮 → 松花江采冰台 | 左右拖动拼出冰鱼里的福，旁边有丁未冰羊。给七盏冰铃排曲子。坐进座舱拍主塔、长廊和滑道，保存三联照。采冰跟号子和金线拉绳，或选「泼水成冰」在游戏里划弧并拖动时间条抓拍。 |

可以任意选点。点亮主塔或完成两项入园以外的体验就能做灯。集齐十一枚印记后，在手账中开启「冰城亮灯礼」，用自己排的七音曲和灯上的剪纸点亮夜空。贺卡使用当前演出画面、祝愿和曲谱。没有做灯时用入园剪纸和默认祝愿。泼水成冰是虚拟摄影特效，不计入印记。

## 集成边界

- 页面为 `app/stations/harbin/page.jsx`，URL 为 `/stations/harbin`。公共入口要接入时可直接导航，或在公共客户端按需加载 `app/stations/harbin/index.jsx` 的默认导出，传入可选的 `onClose`、`still`、`low`、`mute`、`en`。设置初值用布尔值。组件卸载时停止声音、动画与事件。
- 主页、共用九站地图、`Roam` 旧玩法、旧美术、公共配置和发布工作区均未调整。待统一集成时再决定入口、回家与跨城同步。当前灯留在本站松江暖屋，用户可带走照片和贺卡。
- 本地进度键为 `nian.harbin.journal.2027.v1`，偏好为 `nian.harbin.preferences.v1`，照片前缀为 `nian.harbin.picture.`。读取灯礼可使用 `journal.mjs` 的 `loadBook().gift`。未制作时为空，制作后 `tone` 表示霜蓝、蜜金、朱红，`cut` 表示鱼、羊、福，`wish` 对应 `wishes`，`shelf` 表示左、中、右。索引均从 0 开始。只读这些灯礼字段即可，不需要复制照片。
- 运行时在 `public/places/harbin/` 读取 `park.json` 和 `ice-park.bin`。后者是手动 gzip 压缩的 GLB，按二进制原样发送。浏览器需要 WebGL 2 和 DecompressionStream。点位以园区局部东、北、上为正轴，和 Blender 源件一致。
- 可编辑源件为 `art/south/harbin/ice-park.blend`。在本站根目录执行 `blender -b --factory-startup -t 3 --python-exit-code 1 --python scripts/stations/harbin/park.py` 会从参数重生成本站同名源件、场景与地图数据，覆盖同名文件。若手工改过 Blender 源件，先把需保留的调整同步回生成脚本。
- 本站验证用 `node --test tests/stations/harbin/*.test.mjs` 与 `node_modules/.bin/eslint app/stations/harbin tests/stations/harbin scripts/stations/harbin/preview.mjs`。合入完整九站版本时再做全量检查及真机验收。

## 原型和创作范围

以项目「设计」中的九站 V6、交接和空间概念册为设计依据。[第 28 届导览图与游园攻略](https://www.hljnews.cn/ljxw/content/2026-12/20/content_921771.html)、[开园航拍](https://www.xinhuanet.com/photo/20261216/55b8c6ffb15a4e0084c11fccdb62d02b/c.html)和[黑龙江省文旅厅介绍](https://wlt.hlj.gov.cn/wlt/c114169/202612/c00_32000755.shtml)用于核对东门冰帆、主塔、雪花摩天轮和西区滑道的相对关系。日照计算使用[园区近似中心](https://mapcarta.com/W350536247)和 UTC+8，未使用玩家定位。

[采冰节](https://wlt.hlj.gov.cn/wlt/c114165/202612/c00_32003173.shtml)和[冻梨](https://www1.xinhuanet.com/ci/20250103/643385ed49304bf8b820f75612cc3b47/c.html)提供民俗背景。画面为独立创作的压缩空间，包含游戏化的采冰台、暖屋、冰雕、长廊、舞台和人物。活动节奏、曲子、灯光、冰雾效果为游戏设计。路线、距离、营业和演出安排不作为现实游览信息。
