# 年到万家九站统一 UI/交互审查及接入契约

基线：integration aa13c55（宏村 ce398c1 已集成）；审查真实运行源码。统一组件由集成分支维护，各站交付后按契约复验，不覆盖未提交的站点改动。保留现有画面、玩法、动线、单独游戏控件、存档键及多人权限。

## 统一设计（禾木为视觉/结构样板，而非复制雪村内容）

1. 左上固定返回箭头、城市印章/地域 icon、"城市 · 当前地点"（动态从 near/id/zone 解析，不能只写城市名）、第二行统一北京时间 HH:mm + 图标与晨/昼/暮/夜。点击时间仅打开共用光影选择，实时为默认；回放明确标记，不改真实时钟。小任务卡紧接此栏下方，显示主线/支线、当前目标、已得/总数或阶段（真实数据），主操作带路/查看任务簿，完成显示回顾或下一项，允许自由漫游。不要伪造全局奖励或跨城联机状态。
2. 右上一组相同尺寸、颜色、边框的圆形图标：BookOpen 手账，Camera 拍照，Eye/PersonStanding 视角（支持时），Volume2/VolumeX 声音。地点和时间共用左上设置入口，统一打开观景与声音，右上不重复设置。EN/中 为仅有短文字控制，放常驻右上，与首页同一状态。图标用 lucide-react、统一 20px/1.9 stroke、title/aria-label/焦点提示。地图唯一常驻入口为右上第二行 128px 圆形小图，手机 91px，矮屏 72px。已存在双人、第一人称、室内体验控件视需要在专属玩法内保留，未实现的功能不显示假按钮。照片用原本 capture/shot/下载/本地相册，统一入口，不修改原存储。
3. 地图：以禾木 TrailMap + Atlas 的纸色、山水示意底图、编号圆图钉、已完成绿、选中朱红、其余墨蓝、当前位置红箭头（随 yaw）、足迹蓝灰线、选定路线红虚线、北箭头及图例为标准；桌面地图左/右列表详情与动作，窄屏上下排列地图/可滚动地点列表/详情，保留实景/创作提示和距离单位游戏米。选任务可自动选中对应地点；带路、直达/体验必须映射实际原 API，跨区域用现有换乘；不要用统一直线错误跨墙/水/建筑或复制禾木地形。原站各自水面/地形/街区/桥梁/地标投影、单独玩法地图模式、照片目标仍保留。
4. 进入城市的等待/暂停封面：禾木 .hem-loading = 全屏当地插画 + 左侧深色渐变、地点小字、当地故事标题、细进度线和状态、返回、失败重试与轻量模式；手机适当调整背景 focal point。仅真实进度用百分比；无法知道总长用不确定进度或已下载字节。加载完成按原站行为进入（宏村接信/自由漫游要保留选择）；Pause 如指游戏内暂停，使用同一当地背景+继续，保留原暂停/重试/返回，勿把开场加载误当暂停必须点击，勿模拟时长。使用 prefers-reduced-motion、真实取消/回退，预加载图片避免空白、不要遮住错误。已有四张原创资产：hemu/welcome.webp、hongcun/moon-letter.webp、harbin/arrival.jpg、chengdu/arrival.svg；三亚已内建原创海岸SVG，其它用既有真实站点视觉资产或生成同风格原创当地插画。新图审核权利和原图地标完整性，未生成不冒称完成。
5. 统一语言：app/page.jsx en/chooseLanguage 已调用 readAtlasEnglish/writeAtlasEnglish，但泛 Station 只传 en/tr 而没有 onLanguage，杭州独享 onLanguage。所有站传 onLanguage={chooseLanguage}，受控 en/translate（独立试玩仍允许内部语言 fallback；不向别人同步其语言）。各站 local prefs 保存音量等不覆盖首页 en；避免语言变化重建 renderer/丢失当前场景（哈尔滨当前 useEffect deps 包含 en、mute，潮阳包含 mute）。站内 EN 切换同时应更新全国首页，回首页/换站/刷新不失。
6. 北京时间统一：以已有 beijing/season.mjs sunlight(ms,replay) 的 UTC+8 机制和北京 39.94N 太阳相位为候选单一数据源，不从访客本机时区/locale/GPS推断。现有九地各自经纬度日照虽都是 UTC+8 时钟却会在同一时刻出现不同时段；按用户“以北京为主”建议统一时钟+北京晨昼暮夜相位，不只是统一显示文案；各地 shader/雾/颜色、海水反光不复制。保留透过季节改变日出/日落以及明确回放。固定 epoch 测试各站同 HH:mm, phase；不要用真实时间动态进 UI snapshot 导致测试不稳。现有时间 API 数字/字符串不同，适配 live/dawn/day/dusk/night -> 0..4 或 null/0..3 或原名；例如 forced game dawn、点灯夜景是体验而非实时，不能强制改坏游戏。

## 九站落地矩阵

|城市|目前具体入口/差异|真实地图/导航及照片|已有任务/进度（映射任务卡，不能新增假任务）|时间/语言/封面|
|---|---|---|---|---|
|杭州|app/Hangzhou.jsx 负责活动和多人船；app/Lake.jsx 湖漫游 lakebar 文本按钮（地图/声音/拍照）且中文英文切换已有 onLanguage。活动 hz-top 文本；当前 near/景名从 Lake state p/near、title(i)、play.id/metadata 获得|Lake.Chart SVG viewBox -238,-131,423,302，lake-route.mjs ring/locations/ports/gardenPaths/stops 与 lake-west.mjs westLines/stops；api.guide(i)/stop 现有，不假造直达；api.snapshot() 下载、活动 lakeRef.capture postcard；保留三潭同房/2-4龙舟|HANGZHOU_SCENES 十景与 HANGZHOU_SEALS_KEY、seals.length/10、活动 play.complete/feedback/reward，west-lake.mjs hand-route 步及茶灯副线；以既有十景印记完成状态提示下一未得景|hangzhou-scenes.mjs westLakeSolarTimes/westLakePhase；Lake state shade/phase；杭州太阳经纬需共享北京，活动 forced phase保留；有真实场景准备/重试，不是特色首屏；需加载页共同布局，保护全部真实房间|
|宏村|stations/hongcun/index.jsx hc-top 目前仅“宏村”，status.near + village.byId 可显示具体地点；hc-clock 通往 settings；QuestTrail 已具等级和任务（左上），保留完整 QuestBook/CloseUp/Opening/首人称|Guide.jsx VillageMap/route(status.pos,[selected.x,selected.y])，village.mjs byId, walk.mjs；visit/guide(goal,instant) 与 api.go/jump；snapshot()/postcards.mjs 相册、合影；保留 16 处、寻牛、水圳、工坊|quests.mjs 19行动500XP、六等级、quest.current/goal/xp/level，主线依顺序、四支线、尾声；无需再造|daylight.mjs sunlight(now,phase=0)；english 独立 useState；新 moon-letter.webp 保留接信/自由漫游与真实 transfer 进度；pairEnabled=false 保留|
|北京|stations/beijing/index.jsx + controls.jsx Top 已显示 hud.near?.name、时刻；地图与手账文字、F互动、第一人称在独立 viewtools；settings.en 存储可能覆盖|guide.jsx AtlasArt viewBox -46,-58,120,120，plan.mjs stops/places/at、walk.mjs route(hud.pos,sel.at), visit(id,instant)，photoMode/saveShot/downloadPhoto 与 album.mjs|festival.mjs book keyed by places IDs、stampCount(book)、Listening mission/drum/幌子任务、纸艺等；以现有 stamped/未完成活动列表、hud.target/mission 行走及场景引导，不添加假主线顺序|season.mjs sunlight(ms,replay) 正是北京太阳参考；clockOffset 参数保留；bj-loading 当前京印+文字+轻量重试，改本地什刹海风格；en由settings转受控|
|禾木|stations/hemu/index.jsx .hem-place/.hem-tools/.hem-way/.hem-map-toggle 为样板，地图已有状态 progress；现有 hint=dest / ride去haden / 初始stable / 无gift去inn / snow|TrailMap.jsx Atlas / valley.mjs places/byId pos [x,z], trails/route/track；go(id,jump) / api.guide([id])/api.jump；mini 全村缩图、寻羊和狗、送礼/骑马上山三路线保持；download api.shot，Journal/PhotoStation|journal.mjs book.done/stamps/gift/parcels/lambs；hint 与雪地寻羊进行中、爬犁送礼、骑马上山、围炉年礼；当前路线和目标复用|solar.mjs sunlight(mode,Date) 新疆经纬，时间UTC+8；english 初始 tr 后独立本地 state；welcome.webp 和百分比、失败重试保留；设置语言迁到统一|
|三亚|stations/sanya/index.jsx sy-top 当前显示 game.title 或 region.name、time；sy-next 原已有下一个目的地，按钮在底部且工具部分文本，拍照在右下|Map.jsx region atlas.mjs REGIONS/BY_ID / toMap, state.near+position, go(id,onFoot) / api route，岛/岸/水世界/西部区域切换保持海渡和直达；snap/api.shot、相册/Keepsakes，鲨鱼取景单独玩法|journeys.mjs JOURNEYS 五条可选三站线路 advance/destination；journey.index/3 与 nextStop 已有；旅行是选择、不是 gate。book.stamp、每项相册保留|atlas.mjs sunshine(at,phase='live') 用18.31N 109.76E；prefs.en本地；sy-loading 内嵌原创海岸剪影 SVG、错误重试，保留区域切换背景/游戏强制日出灯夜|
|哈尔滨|stations/harbin/index.jsx Park + Controls.jsx Header/Walk/Tracking，hb-seek objective 当前寻月展示，地图/手账及拍照已有但自绘 Art.Icon，与统一 lucide 图标视皮肤替换|Atlas.jsx Chart viewBox 0,0,900,548，路径 plan、STOPS、data.x/y、yaw、data.destination/path；go(id) game.go / jump(id) game.jump，拍照 display.photo / postcard、冰球雪印独有控件保留|quest.mjs objective/threads/awakened，gate提灯找三片月光→tree拼月，book.done/found；XP/等级/奖章、已验游戏保存保留|light.mjs solar/lighting(millis,mode) 现45.77555N、time真实；options.en 覆盖； useEffect deps en/mute 会重建，要避免切语言重载；hb-loading已有 arrival.jpg（公共 fallback），实际加载页复用统一封面样式|
|潮阳|stations/chaoyang/index.jsx cy-top 显示 hud.place 与 clock、工具一半文字、cy-mini；现有 nextStop(book) + bottom prompt|Guide.jsx Plan / MiniMap / You，district.mjs ORDER/MAIN/EXTRAS，area.stops[id].pos [x,y]，SVG y轴取负；Guide findPath, visit，engine.guide/cancel/focus；panel camera 与 scene films 独有，Photo 保留。杜绝开启未验 Duo|district MAIN 六项 square/turn/finale/drum/card/terrace，EXTRAS tea/gong; journal book.done/gifts, nextStop 精确；主线和额外分开，不混同多人|day.mjs daylight(ms,mode) 当地23.26N；prefs.language 可能覆盖 tr；cy-loading Seal+文本、返回重试；改文光塔/英歌特色原创当地封面；prefs静音与语言独立，pairEnabled=false 保持|
|成都|stations/chengdu/index.jsx cd-hud brand 地区为 districts[zone.id]、书图/拍照/视角/声音/玩法帮助，缺标准设置且无站内语言，cd-objective/bottom、cd-clue 仅寻印|guide.jsx PaintedMap/Atlas，zones/points positions via project(area,pos)，区域 main/garden/grove、portal 接驳，choose(zone,id)/guide(id) 不用统一直线；capture(shot)/photos，熊猫对焦和礼物照保留|experience.mjs suggest(area,book)/nextPrint(book)、book.done/prints/blooms，锦官城十六印/三花印、川剧茶席熊猫区域可独立; data objective 移左上/真实进度，别改游戏任务|daylight.mjs sunlight(epoch,mode='local',area) 当地30.66N；en受控，但无站内 toggle；已有 arrival.svg 公共加载，cd-loading 内也应用统一风格，场景接驳有 travelError/留在这里|
|广州|stations/guangzhou/index.jsx gz-tools 地点标题目前固定花市；实际 p=target(pose.near)；gz-mini、拍照左/右下、gz-hunt木棉花笺浮层/nextStop|map.jsx StreetMap 采用世界 [x,-y] 和 mapAnchor，zone.spots + TRAIL/pose.route/nav.route；Guide 选点与自定义落脚点、同伴（未启用房间）保留，api.go/取消/相机 panel|story.mjs stamps 12项、game.seals、trail/petals 三张木棉花笺，nextStop(game) 真实建议；主线建议花市游览/副线寻笺、不改授权/物品|light.mjs daylight(now,replay=null) 广州经纬；opt.en被 optionsKey 存储控制；广州有实际 progress 0..1 和 error retry；gz-loading Blossom + 文字，改骑楼花市特色原创图|

## 技术契约（建议添加 app/station-ui/，共用样式只作用 .nyh-station-ui，不污染玩法）

- StationHeader({city,location,clock,onTime,replay,task,tools,lang,onLanguage,onBack}): city/location 统一 t 中文|English，clock={text,phase}, task={kind:'main'|'side',title,current,total,detail,onOpen,onGuide,completed}; tools={map,journal,camera,settings,mute,toggleMute,view,toggleView}，缺实现则省略或保持本项目专有入口，必须有实际 callback；不要覆盖现有第一人称、触屏摇杆或游戏专属操作。
- StationMap({title,renderMap,items,selected,onSelect,routeInfo,onGuide,onDirect,onClose,filters,mini})，items [{id,name,detail,done,area,position}]，renderMap 让现有 SVG/投影/路径原封使用，前置适配世界坐标投影和方位；移动端上下滚动且下方 CTA 固定或可达。
- StationLoading({city,title,background,focus,progress,status,error,onRetry,onBack,onContinue,choice})；progress=null 不定长；封面背景 URL 必须是受控/public 静态资产，预载，不会发到外部；共用加载遮罩语义 role=status/aria-busy，减少动画；退回全国必须立即可用。
- StationClock({epoch,reference:'Beijing',replay}): useBeijingClock 共享每秒/每分钟仅 UI 订阅；各 renderer 既有 RAF 继续、调用同一纯函数相位/权重，避免 state 每帧重绘。统一时间键与原回放 mode 映射，选择回放/返回实时后 UI 和 shader 一致。将 time display 复用，而非在 UI 层伪造时间相位；保留非 UTC+8设备测试。
- 跨站共用 locale 在 app/page.jsx；在独立单站入口提供 local fallback，避免破坏各站单站 browser 测试。
- 新样式以禾木深色半透明+香槟金细边线圆润 HUD，主要按钮朱红、纸面象牙；保留每站地区色彩只用于地图地貌、封面、地标徽章。44px minimum touch targets，safe-area env，窄屏语言/工具可折行，任务卡最大约57vw、mini 100px，避免长 EN/地名溢出。支持键盘 focus/esc/tooltip，尽量沿用 M 地图、J 手账、P 拍照、V 视角、E/F 互动原别名（不能破坏小游戏键位，变更提示同步），游戏中的快捷键优先；暂停音量和 WebGL 释放，回到地图再进保持存档。
- 验收：首页中英切换→每一站首屏→当前地点+时间+正确相位→站内切换语言后返回首页仍一致→右上图标每个可点→主/支任务跳转和奖励回写→地图选点/带路/直达/跨区→拍照保存→失败重试/返回，验证 1280×800、390×844、568×320、320×568 + 中英文长文。无地图/任务/照相虚假按钮，无存档键更改、无重复奖励，不启用未联调联机，杭州房间既有回归。优先纯组件+现有回调，避免九站硬编码 DOM 点击、DOM selector 轮询或全局劫持 CSS；站内小游戏与新共用 HUD 不同时抢同一位置。

## 统一入口及新增原图

- 全国地图两张原图尺寸与九城点位完全保留，适配桌面和手机的北方雪带为工具生成的原创修订；原 PNG 留存，WebP 已实际对照。见 `northern-map-art.md`。
- 北京、杭州、三亚、广州四张入城封面均由 ImageGen 参照禾木原创背景风格生成，公开使用权限随本项目生成输出。四张均1600×901，非真实地理照片，作为当地景观的游戏美术诠释。宏村、禾木、哈尔滨、成都沿用原图；潮阳采用最新单站4ab76fc交付的原创封面（独立候选图不发布）。所有图不含第三方素材或品牌，未加入音乐。
- 九站通过 `app/station-ui/arrivals.mjs`、`StationUI.jsx`、`beijing-clock.mjs` 和 `station-ui.css` 共享入口、HUD/工具、北京时间和地图视觉。每个站仍使用原有任务记录、地图坐标与导航API、游戏控件、存档和本地相册。
- 后续城市分支交付时，必须与统一规范复核：语言随首页且不中断会话，位置动态、实时/回放标识正确、任务实际进度、图标可识别、地图选点和真实路线、移动端不遮挡，所有已有玩法与进度可继续使用。禁止回退为站点私有语言或不一致时钟；未验线上多人不开放。
b1b01ebf386294491b00daf4afaae32281d5ef377432d815c4a9e67167287275  public/places/beijing/arrival.webp
807734dd0e4bb49aa67b36be261e8673c66cb06cfcc59facc0f9e828e377b27d  public/places/hangzhou/arrival.webp
ef9fbae2a18e02f74bf13142a8502d29d77d9ca7cfda60e52a523efce037ce25  public/places/sanya/arrival.webp
38c62f621707911a5162b3ff642c727e6c5f2d1e371705504ab05a0e720f62f6  public/places/guangzhou/arrival.webp
29e6c8fd6797258714669df8041408519b2ba2cec67c8a3a8faeabfda2ceaa07  public/places/chaoyang/arrival.webp

## 九站通用操作（2026-12-29 起，以禾木为准）
- 自由行走统一：W / ↑ 向当前面朝方向前进，S / ↓ 后退，A / D 左右平移，← / → 左右转镜头；拖动画面环顾，触屏摇杆与键盘同向。W 与 ↑、S 与 ↓ 同义且不叠加速度。各引擎调用 `app/station-ui/travel-controls.mjs` 的 `walkAxes`，按原有坐标系换算。
- 通用快捷键统一：E 就近互动，M 地图，J 手账，P 拍照，Esc 关闭当前面板或退出当前操作；支持第一/第三人称的站点用 V；F 保留禾木摸狗等特色同伴交互或原兼容键，不作为自由行走的主交互提示。仅有固定视角的站点不虚设视角按钮。
- 特殊玩法（滑雪、龙舟、舞蹈、工坊、巡游等）已进入活动时，活动原有操作优先；离开活动后恢复上述公共操作。不要让公共快捷键抢占活动、输入框、组合键或系统操作。
- 后续分站交付必须遵循此契约，使用真实已有动作接口和同步更新的中英文指引；不允许依赖模拟点击、重复监听或复制独立方向规则。每次集成验证方向、地图、手账、拍照和活动回归。

## 九城寻灯和通用摇杆（2026-12-29）

- 九站漫游统一使用 `TravelStick`。按住摇杆按方向和幅度移动，松手、失焦、取消指针或进入灯谜时归零。键盘沿用上文约定，左下圆摇杆也用于划船、滑雪等移动，右下留给情境动作。右上依次为语言、手账、拍照、本站支持的特色工具与视角、声音，下方圆地图支持 M 键。
- 每个可交互地点放置一盏当地花灯。左上角「寻灯」可按地区选点，使用本站已有的带路、换乘或直达。实际到达后才可点灯。左上主线保持原进度，广州木棉灯活动中读取已找回的灯瓣数，谜题不会自动代做城市主线。
- 杭州 17、黄山宏村 16、北京什刹海 25、阿勒泰禾木 12、三亚 26、哈尔滨 11、汕头潮阳 9、成都 16、广州 12，共 144 处。三亚覆盖五片区，成都覆盖三个园区。地点见 `lantern-trail.mjs`，顺序决定谜题类型，名称和坐标从各站读取。新增地点请同步检查目录、模型锚点、可达性和谜题测试。
- 三类短挑战分别为点亮九格、剪纸配对、连线寻路。每城任选三处获得灯印与回信，集齐后可继续点亮全城。全国地图「九城灯册」可查看进度并进城。已点亮地点按城市和地点 ID 去重，单独保存在本机 `nyh:lanterns:v1:<city>`。存储不可写时保留本次会话进度。
- 发布资产授权：九款立体任务花灯、纹饰和谜题图形均为本项目自制的程序几何与 SVG，源码为创作依据。灯册沿用本站已登记的入城图。未新增外部资源或音乐。场景复用实例，远处淡出，已点亮的灯变成暖金色。
- 回归测试见 `tests/travel-controls.test.mjs`、`tests/lantern-{trail,play,models}.test.mjs`。本地浏览器已检查九站入口与任务栏，重点走通杭州带路、北京三种谜题与刷新后灯印、三亚码头直达团圆小院、潮阳小游戏退出、宏村中英切换。实体设备和微信内置浏览器另行验证。

- 九城烟花在绽放时调用 firework-sound.mjs 的 burstSound，复用本站音量与静音通道。原有演出沿用各城节奏，其他户外夜景使用 night-shells.mjs。音效为程序合成的原创拟音。
