# 05 三亚 · 风从海上来

本站在本地分支 `station/sanya` 上单独开发。地图用游戏尺度压缩，航道、巴士、海风邮局、椰影海岸和所有角色都是游戏创作。游客不应按图找路或据此安排真实行程。

## 怎样试玩

在 `工程/sanya` 内双击 [启动三亚试玩.command](../../../scripts/stations/sanya/启动三亚试玩.command)。也可以在本站根目录用 `node scripts/stations/sanya/preview.mjs`，打开 [三亚站](http://127.0.0.1:5315/stations/sanya/)。用 Control + C 关闭服务。脚本使用项目已有依赖，仅监听本机 5315。编译产物留在内存，修改本站源文件后刷新页面即可。

| 操作 | 桌面 | 手机或触屏 |
| --- | --- | --- |
| 走路、观察 | WASD，Shift 加快，拖动镜头，滚轮调远近 | 左下摇杆，拖动场景 |
| 对话和操作 | E 或画面上的按钮 | 点靠近人物时出现的按钮 |
| 地图 | M 或地图图标 | 点地图图标 |
| 双人 | 左侧 F，右侧 J，两边分别准备 | 在同一屏幕上分别点左右按钮 |
| 休息和离开 | 暂停按钮，Esc 取消当前活动 | 暂停、退出或靠岸 |

从图上点地名进入分区图。红色虚线会沿着当前角色可走的路线避开建筑与护栏。「带路」可随时用摇杆或方向输入打断。「直达」会放到目的地附近。海棠湾和蜈支洲岛共用一个海面，可以坐直航或观光船，途中切换跟船、船头、远景，随时靠岸。水世界、天涯海角、崖州古城各有独立场景。总图上的行程随时可取消，选择路线不会锁住其他地点。

## 五条可选路线

| 路线 | 怎么玩 |
| --- | --- |
| 把日出寄回家 | 在观日岩把初一早晨的太阳框起来，潜入海中寻找四种景象，最后把任选一张照片印成羊纹年笺。只生成本地纪念图，不向外寄送。 |
| 跟浪花赛一程 | 驾摩托艇过浮标，遇红浪先减速保住年信。用水柱升降分三段写福。动力冲浪板分内外两线，分别留下最佳航迹。 |
| 从鲨鱼身边漂过 | 从玻璃隧道仰拍鲨鱼，沿漂流河追三道金色灯影，在嬉水区分别踩亮两个水阀。 |
| 去西边过个年 | 在天涯石旁取景，去崖州古城剪出八折团花，再把三碗清补凉送到想吃对应口味的熟人面前。 |
| 椰林慢悠悠 | 按客人的要求配清补凉，去情人桥敲四到八个音，回窗边听自己的旋律变成花火。 |

地图也可以直接进放手一搏、章鱼竞速、旋风大喇叭和造浪池。速降需要主动开舱，竞速可以跟阿健比一场，也能在同一台设备上实操双人滑道。双人漂筏两侧轮流压弯。双人入口需要两个人各按一次准备，计时和同屏按键各自独立。本版本没有跨设备房间和在线匹配。

用易操作的辅助体验、稳镜头或安静玩法同样能获得三亚章。图鉴只记录实际拍摄的目标。一项活动成功即可得章，单纯转场和漫游拍照不会得章。没抓住鲨鱼的时机可以重漂，已有图鉴不会丢失。

## 可以带走什么

- 手账保留最近八张留影、已发现的五个图鉴条目及各自照片、最佳航迹、风铃旋律、清补凉配方、团花和最近一张年笺。年笺可选择照片、印色、祝语和已解锁的椰影框。手账里的照片、年笺可下载为 JPEG。
- 椰影海岸是可随时回访的游戏窗景。桌上显示上次印的年笺，挂着自己的剪纸。没做过手工时用默认花纹和花盆。长椅和窗台可以换坐，选择喝椰子或听风铃。每个音决定一次花火的色彩和形状，演奏结束后恢复之前的光线。
- 进站使用三亚当地时刻和近似太阳位置。光影面板可切换朝阳、晴昼、落日、灯夜。观日岩默认回放 V6 指定的 2027 年 2 月 6 日清晨。天空、声音、NPC、航行、海底和比赛都由页面本地生成。
- 存档在当前浏览器和来源下，键名为 `nian:sanya:journal:v1` 和 `nian:sanya:settings:v1`。切换端口、域名或浏览器不会同步。行程引导和玩法途中进度只保留在当前页。禁用存储或超出限额时当页仍可玩，离开前先下载要保留的图片。

## 单站开发与主入口接入

- 独立入口是 [page.jsx](../../../app/stations/sanya/page.jsx)，[index.jsx](../../../app/stations/sanya/index.jsx) 导出 `Sanya`。集成方在选择三亚站时按需引入组件，并传入 `en`、`still`、`low`、`mute` 初值以及 `onMute(boolean)`、`close()` 回调。离开时卸载组件会终止渲染、事件监听和声音。样式限定在 `.sy-root` 下，资源为 `/places/sanya/bay-kit.bin`。
- 分区数据和可走范围在 [atlas.mjs](../../../app/stations/sanya/atlas.mjs)，主题路线在 [journeys.mjs](../../../app/stations/sanya/journeys.mjs)。同一份路径用于地图和自动带路。建筑与环境按分区生成，水世界、西行两站、海上项目和窗景按需加载。预览需要支持 WebGL 2、原生 dialog 和 DecompressionStream 的现代浏览器。
- 复用 [bay-kit.blend](../../../art/south/sanya/bay-kit.blend) 里的八组可编辑模型。若已经在 Blender 修改并保存源件，在本站根目录运行 `"/Applications/Blender.app/Contents/MacOS/Blender" --background --factory-startup --python scripts/stations/sanya/kit.py -- --export-only`，只重新导出资源。去掉 `--export-only` 会从脚本重新生成并覆盖源件。地形、木屋、滑道、海底和角色由本站的 Three.js 模块生成。
- 本次保留旧版漫游的 `main.bin`、`main.blend`、`walk.json`，未修改九站公共入口、共享场景、部署配置或其他站。根目录 8796 试玩仍展示原集成版本。公共入口切换、统一背包、回家客厅和跨设备联机需要统一集成方处理。需要打通客厅时，可读取本站 [journal.mjs](../../../app/stations/sanya/journal.mjs) 的 `readJournal` 返回值，复用 `stamp`、`card`、`cut`、`tune`、`dessert` 和图鉴数据。跨来源时需另行约定导入机制。
- 开发时用 `node --test tests/stations/sanya/experience.test.mjs` 做本站检查，用 `node scripts/stations/sanya/preview.mjs --check` 验证单站编译。测试直接解析美术模型，组装 Three.js 场景，走路径并运行玩法。测试中的二维文字绘图表面是替身，不能替代浏览器画面验收。完成本地分支检查后，集成方仍需在完整版本运行项目根说明要求的全部测试和构建。

## 参考与创作边界

整体依据项目 [九站设计 V6](../../../../../设计/年到万家-九站丁未羊年场景与玩法设计-V6.html)、[空间概念册](../../../../../设计/年到万家-九站空间概念册/index.html) 和 [完整游戏交接](../../../../../设计/年到万家-九站完整游戏交接与验收-V6.md)。地貌、设施和地方风味的取材如下。画面、人物、模型、音符和图标式地图均在游戏内单独设计。

- 海岛东西方位与礁石景观参考[蜈支洲岛介绍](https://www.wuzhizhou.com/islandStyle/detail_10070.html)及[观日岩介绍](https://www.wuzhizhou.com/islandStyle/detail_9954.html)。摩托艇、海天飞舞与动力冲浪板给了项目灵感。赛道、计分和玩家任务为原创。
- 园内项目参考[亚特兰蒂斯滑道与设施](https://www.atlantissanya.cn/marine-and-waterpark/slides-and-rides)及[水世界介绍](https://www.atlantissanya.cn/marine-and-waterpark/aquaventure-waterpark)。游戏独立安排设施位置和坡度，未复现实地平面图或运营规则。
- 图鉴参考三亚市政府的[船型鱼礁资料](https://www.sanya.gov.cn/sanyasite/syyw/202508/3b6012fd3eb048cba97a685e47ee38b6.shtml)、三亚旅文部门的[鱼群景观资料](https://lwj.sanya.gov.cn/wljsite/gqdt/202604/1aacb93efeb84b79b5483232a0cc3e0b.shtml)、[海南日报的小丑鱼资料](https://news.hndaily.cn/h5/html5/2026-08/02/content_58464_19754682.htm)及[海南林业部门的珊瑚资料](https://lyj.hainan.gov.cn/lyjs/slzygl/202606/t20260608_4089274.html)。
- 海湾摊位取材于[三亚清补凉](https://www.visitsanya.com/zh/24282.html?language=chinese_traditional)。天涯海角和崖州的节日布景取材于[天涯海角往年新春活动](https://www.visitsanya.com/zh/event/24640.html)、[崖州往年年市](https://www.visitsanya.com/zh/event/24267.html)和[三亚历史沿革](https://www.sanya.gov.cn/sanyasite/lsyg/202605/d04d26b08ca944e985fab74f1d289e62.shtml)。节日安排不代表现实景区未来日程。
