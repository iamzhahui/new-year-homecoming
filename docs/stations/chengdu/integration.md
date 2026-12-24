# 成都站 · 锦官城十六印

![锦里灯街、川剧、双桥与竹林的游戏实机画面](./preview.jpg)

## 单站试玩

在工程的成都工作区双击 [preview.command](../../../scripts/stations/chengdu/preview.command)，或执行 `node scripts/stations/chengdu/preview.mjs` 后打开 [本机 5318](http://127.0.0.1:5318/)。试玩只监听本机。按 Ctrl+C 结束服务。独立预览支持 [英文、低画质、减动和静音](http://127.0.0.1:5318/?en=1&low=1&still=1&mute=1)，各参数可以单独使用。

初次体验建议从街心的戏台开始。按 **G** 跟随灯点走过去，按 **F** 打开体验。金圈碰到白圈时打板，四次变脸后选择「跟师傅接招」。看清展扇、拂袖、亮相的顺序，用 **1、2、3** 或点按钮回应。三轮后戴着双翎戏冠合影，回街上再按 **P** 留一张。喜欢慢慢玩的可以选「自由打板」，接招也可以重看。

- **WASD** 或虚拟摇杆移动，**Shift** 快走。点地面也能走，拖动或方向键环视，滚轮或双指缩放，**V** 切换跟随和第一人称。
- **M** 查看游览图。选地点后角色沿可走路线前往，自己移动就能接管。地区间乘虚拟接驳。走到地点仍要按 **F** 或点互动按钮，抵达不会自动盖章。
- **J** 查看手记、年礼、最近六张随拍和独立的竹林图鉴。相片、作品和集齐后的十六印画册可保存为 PNG。**Esc** 收起面板、离开体验、停止引路或返回上层。
- 右上角「光景」可选成都此刻、晨雾、晴昼、落霞、灯夜和春夜喜雨。雨天从街心走进店铺会收伞。基地夜间回放晨景，油纸伞与节庆灯光留在城区。

## 三个地区

| 地区 | 游玩内容 | 地图与收集 |
| --- | --- | --- |
| 武侯庙会外场、锦里灯街 | 川剧变脸、倒糖饼儿、喜神年笺、小院火锅、年早点心、西院投壶、蜀锦拼花、锦鲤巡灯 | 戏台两侧可绕到后院，西侧红墙竹径接投壶院。三处花印要分别拓下。蜀锦配色会用到鱼灯、白鹭和雨伞。投壶支持单人五投或本机两人轮流各投三次。 |
| 望江楼、锦江两岸 | 长嘴壶茶席、梅下飞花令、竹下川麻、夜游锦江、白鹭飞双桥 | 西岸茶社和东岸白鹭灯坊由南北两座石桥连接。可登阶绕行、驾船穿四个桥洞，或用蜀锦白鹭飞过两桥。慢游等操舵，乘风等高度。竞速和竞飞各需命中至少六处。 |
| 成华熊猫基地 | 太阳产房、熊猫塔、星星产房 | 从南门经栈道观察进食和午睡。登塔须向两个方向分别取景，合成一页图鉴。可以手动转镜或点对焦，仍需按快门。全程无投喂、接触、追逐、换装或闪光。 |

年饭或年笺可得羊年窗花，拍到熊猫可得竹林相片。集齐主线十六印后，结算面板可直接进入手记领画册。另有两条不计入十六印的支线。戏台师徒接招可加演六招，地图中的「寻芙蓉」要根据线索自己找五个花饰、对齐镜头、按住确认。每朵解锁一件新衣，找齐解锁花簪，花簪和戏冠可换戴。

## 接入契约

入口是 [ChengduStation](../../../app/stations/chengdu/index.jsx) 的默认导出。请在公共路由选中成都时加载，离开时卸载。本站负责单机和同屏，未接入跨设备房间，也不会向公共系统写入年礼。通用地图、首页、公共音乐、跨站归家展示、主分支和发布归统一集成维护。

| 属性 | 约定 |
| --- | --- |
| `onClose` 或 `close` | 无参数回调，优先使用 `onClose`。 |
| `en` | 布尔值。默认中文，英文切换操作文本。场内匾额和中国文化题面保留中文。 |
| `mute`、`onMute` | 配套使用时受控，回调参数为目标静音布尔值。没有回调时由本站管理。首次操作解锁音效，切到后台暂停。 |
| `low`、`still` | 进入时读取。低画质降低绘制分辨率、远景精度和反射更新频率，目标 30 帧。减动减少摇摆、粒子和升塔过渡，保留答题必要动作。 |
| `clockOffset` | 进入时读取，单位毫秒，默认 0。按成都时间和太阳高度估算光照。「春夜喜雨」是手选天气。 |

同源提供 `/places/chengdu/walk.json`、`main.bin`、`garden.bin`、`grove.bin`、`players.bin` 和九段 WAV。角色及首区压缩模型合计约 8.10 MiB，其余区域在接驳时按需读取。模型为 gzip 包装的 glTF 二进制，加载器识别 gzip 或已解包的 GLB。支持浏览器流式解压及现有 Three.js 的 fflate 回退，静态网格使用 `KHR_mesh_quantization`。渲染器要求 WebGL 2。切区失败可重试或留在原区，图形上下文恢复时重建 GPU 资源。无需新增运行依赖。

本站仅在当前浏览器来源的 localStorage 保存进度。`chengdu-festival-experience-v1` 延续旧版 0 至 5 的完成记录，`chengdu-lantern-journal-v2` 记录最佳分、花印、花饰、服装、师徒成绩和偏好。`chengdu-keepsakes-v1` 保留最近六张随拍，`chengdu-panda-observations-v1` 独立保留三个观察点的照片。存储受限时提示本次更新可能只保留到离开。不同端口的浏览器存档互不相通。

## 复建与验收

四个可编辑 Blender 文件位于 `art/south/chengdu`。用 Blender 5.3.1 从本站根目录执行下面命令，末尾只传要重建的区域名即可。脚本会原地更新对应的源件和发布模型。坐标单位为米，Blender 使用 X 向东、Y 向北、Z 向上，Three.js 中北向为 −Z。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/stations/chengdu/build.py -- main garden grove players
```

单站测试命令如下。最后一条在 5318 预览已启动时执行，使用现有 Python Playwright 和临时浏览器档案。可用 `CHENGDU_BROWSER` 指定 Chromium 可执行文件，脚本无须登录。

```sh
node --test tests/stations/chengdu/experience.test.mjs
node --test --test-name-pattern='^chengdu' tests/roam.test.mjs
node_modules/.bin/eslint app/stations/chengdu scripts/stations/chengdu/preview.mjs tests/stations/chengdu/experience.test.mjs
python3 tests/stations/chengdu/playthrough.py
```

本机验收使用 Node 24.14.0、Blender 5.3.1、Python Playwright 1.61.0 和隔离 Chromium 浏览器档案。预览图由本站五张游戏窗口截图排版生成，不含效果图。

- 已通过 41 项本站测试和一项公共漫游成都用例。覆盖所有站点互达、碰撞、滑步、镜头遮挡、全部 96 级石阶的模型实测高度、双桥引路、雨棚、飞行投影、接招、投壶、茶水与食物、存档、音效、资源及解压。ESLint、Python 语法、启动脚本语法、文件体积和本站入口 Vite 生产构建均通过。
- 从空存档经实际控件完成十六项，另过师徒接招与同台合影、同屏双人投壶、十灯慢游、十环乘风及十六印结算。验证了 PNG 文件头、七次随拍后的相册滚动、刷新后十六印与三页观察记录。另测了接招加演、五朵隐藏芙蓉和换装、竞飞未过后重试，及英文、低画质、减动、静音、触控和横竖屏。用临时的 503 响应验证基地接驳重试。在戏台、船上、熊猫相机分别模拟 WebGL 上下文丢失后恢复了当局操作。
- 在本地以生产构建的 JS、CSS 运行，首屏同时请求地图、主街和人物，未提前请求另外两区。生产产物中已走通川剧打板与合影、步行过桥与白鹭起飞、星星产房拍照。独立预览压缩前入口 JS 约 274 kB，单独的 Three.js 约 578 kB（gzip 约 147 kB），后者超过 Vite 默认的 500 kB 提示线。
- 1280 × 800 的十个短时采样中，灯街、雨夜、戏台、后院、江面、桥面、白鹭、栈道、塔上和熊猫近景均约 60 帧/秒。该结果仅代表此次本机采样。低画质实测灯街、雨夜约 30 帧/秒。未做实体手机、微信 WebView、低内存设备和线上弱网验收。
- 九站入口、全量构建、线上资产缓存、公共背景音混音、跨站年礼摆放及发布状态由统一集成核验，交付通知不代表上线。

## 取材与边界

- [锦里街区介绍](https://www.cdjinli.com/about/intro)、[成都武侯祠大庙会报道](https://www.mct.gov.cn/whzx/qgwhxxlb/sc/202602/t20260226_964822.htm)和[红墙竹影](https://www.xinhuanet.com/local/2023-07/22/c_1129763139.htm)提供街巷和春节氛围参考。[武侯祠春假游园体验](https://sichuan.scol.com.cn/ggxw/202604/83231863.html)启发西院投壶。店铺、人物、剧情、庙会外场和动线均为游戏设计，不代表未来活动安排。
- [成都糖画](https://www.ihchina.cn/project_details/14207/)和[蜀锦织造技艺](https://www.ihchina.cn/project_details/14280/)用于工艺取材。描线、翻格和[川麻牌型](https://mahjongo.com/zh/sichuan)采用简化游戏规则。川剧采用原创脸谱和舞台表演，打板、接招是玩家互动。上述内容不提供工艺或表演技法教学。
- [望江楼茶园与梅花活动](https://www.forestry.gov.cn/lyj/1/dfdt/20260302/661136.html)、[崇丽阁](https://m.thepaper.cn/newsDetail_forward_24721306)、[锦江游览](https://sc.news.cn/20240502/d8171b5b746348f6aeacb72c392e1f39/c.html)和[四川广播电视塔](https://www.cntv.cn/dengta/20101025/103858.shtml)为景观参考。江面环线、双桥、东岸灯坊与取意杜甫《绝句》的蜀锦白鹭都是游戏创作，方位和尺度经过调整，不能用于实地导航。
- 熊猫基地为独立缩景，依据[基地观光车路线](https://m.panda.org.cn/cn/service/sightseeingbus/)选取部分站点，参考[游园须知](https://m.panda.org.cn/cn/service/notice/)和[基地场馆及熊猫塔开放说明](https://www.panda.org.cn/cn/service/opentime/)安排栈道静观、无闪光相机和登塔取景。

## 资产来源

发布资产授权：本项目自制，按项目公开仓库交付授权发布。本站四个 .blend 源件、对应 .bin、人物、脸谱、纸艺、织纹、其他程序美术与实机预览图均由本次项目原创建模、绘制或渲染，可由同一提交的 Blender 脚本及本站代码复核。九段 WAV 由本项目使用 OpenAI Sound 依原创描述生成非音乐音效后剪辑、重采样和配平，依据 [OpenAI 使用条款的 Content 条款](https://openai.com/policies/terms-of-use/)在适用法律允许范围内由使用者持有输出权利，按本项目授权公开分发。

`clapper`、`gong`、`silk` 对应打板、锣和衣料，`china`、`pour` 对应杯盏和注水，`fair`、`leaves`、`river`、`rain` 对应市集、竹林、江面和雨声。音效未使用第三方曲目、录音、真人声音仿制或语音对话输出，遵循 [OpenAI 服务条款](https://openai.com/policies/service-terms/)。未打包参考文档、网页图片、外部模型或字体。界面沿用工程现有 React、Three.js 和 Lucide 依赖及其许可证。
