# 广州 · 越秀迎春花市

## 本机试玩

双击 [启动广州花市.command](../../../scripts/stations/guangzhou/启动广州花市.command)，默认打开 [广州花市](http://127.0.0.1:5319/)。使用本项目现有 Node 环境与共享依赖，关闭对应的终端即可停止。请固定使用同一浏览器和 127.0.0.1 访问，localhost 会使用另一套浏览器存储。

- 花门找阿穗，选一盆年桔或一束年花。在花档可以点按选花，也可以把花材拖到指定位置。拖动盆景可转动查看。
- 花街图的编号和地点按钮均可选站。也可点街道空地插旗，查看实际步行距离，再点“带我去”。走路时可开图或手账，关闭后接着走。用行走键、摇杆、拖动镜头或点距离按钮可打断自动行走。
- 西湖路有年桔摊、挥春摊、西湖路花档、花间茶楼和迎春画社。路口花坛有三张花笺。沿教育路找花谱、试瓶釉、翻利是、拓福字。花门和画社按下快门才会盖印。
- 带年礼进团圆客厅，在左窗、茶案、右窗和正墙摆放，试日夜光影再保存。收齐十二枚花印可给两扇窗换三套花格。手账能查看印章、选手持年礼、生成或收取礼码、下载照片。
- 电脑用 WASD 或上下方向键行走，左右方向键转向，Shift 快走。M 打开花街图，E 互动，J 看手账，P 拍照，Esc 关面板或停下。触屏用左下角摇杆走路，拖动街景环顾，也可点近处通畅的地面。点摊主即可走近或交谈。
- 游戏按北京时间显示晨、昼、暮、夜。点时钟临时回放，点“跟随北京时间”恢复。设置内有中英切换、音乐与音效音量、低画质和减少动态效果。

## 双人同游

1. 用广州站启动器打开花市。点右上角“双人同游”，窄屏从“设置”进入。点“发起同游”后选“在本机打开同伴页”，在新页面点“加入同游”。也可用同一台电脑的另一个浏览器打开本站，填入八位同游码。房间限两人，不能从其他电脑或手机连接。
2. 同伴页的网址带 `?visit=同游码`，与主页分开保存进度、设置和相片。同一浏览器的同伴页共用一份访客存档。房间只同步游戏里的位置与朝向、合作进度，以及双方主动分享的年礼和客厅布置。
3. “找同伴”会带你走到点击时同伴所在的位置。在西湖路花档，一人选主花和花瓶，另一人选配花。双方确认后各自收好花束。中途换花要重新确认。在挥春摊，一人排字，另一人选羊印与落印位置。下一张可交换分工。合扎和合写的年礼分别保留，不会替换单人作品。
4. 有年礼后点“给同伴送礼”，选择作品并点“赠给同游的伙伴”。每人一次可送出一份待收年礼。对方可以收进手账或退回，收下前可由赠送人撤回。送出的年礼仍留在自己手里。
5. 保存布置后选“邀请看我家”。同伴点“去同伴家串门”后，可以进屋、环顾和合影，不能改动摆设。参观的是邀请时的布置，如需展示新布置，收起邀请后再邀一次。访客可随时回自己的客厅。
6. 刷新原页可在房间有效期内续玩。连续 45 秒未同步会显示暂离。访客连续 15 分钟未同步，空出访客位置。发起人连续 15 分钟未同步、主动结束同游或关闭本机服务，房间即失效。离开之前记得分别收好作品。

## 取景与创作范围

道路取材广州越秀西湖路、教育路。主牌楼以[越秀区主牌楼设计征集公告](https://www.yuexiu.gov.cn/yxdt/tzgg/content/post_11148827.html)给出的西湖路广场西侧、大佛寺与广百大楼之间为依据，参照[绿化小景征集公告](https://www.yuexiu.gov.cn/yxdt/tzgg/content/post_11149323.html)将其放在东段。[中心花坛公告](https://www.yuexiu.gov.cn/yxdt/tzgg/content/post_11149384.html)给出两街交界位置。行花街、年桔与挥春的文化背景见[广州市规划和自然资源局资料](https://ghzyj.gz.gov.cn/zzfw/gzdt/content/post_10669960.html)。

地图使用游戏内米制坐标，压缩了街道尺度。2027 主牌楼最终外观尚待核实。丁未羊纹、花门外形、骑楼陈设、店名与位置、人物、取景机位、回家路线和客厅均为游戏创作。请勿将此图用作现场导航或当届摊位图。设计依据为本项目“设计”目录中的九站 V6、空间概念册及交接验收文档。

## 统一集成待接

广州分支为 `station/guangzhou`。入口 [page.jsx](../../../app/stations/guangzhou/page.jsx) 对应 `/stations/guangzhou`。单站试玩器只在内存构建广州客户端和相关场景。公共九站入口、8796 试玩包、其他城市、公共存档、数据库和发布环境本轮未改。

1. 统一集成时在 `app/page.jsx` 的通用 `Roam` 分派之前用 `walking?.id === "guangzhou"` 识别广州，按需加载 [广州组件](../../../app/stations/guangzhou/index.jsx)。沿用父页面语言、静音、返回和低动态设置。示例调用如下。

   ```jsx
   <Guangzhou en={en} mute={mute} onMute={M} close={() => walkTo(null)} still={still} low={low} />
   ```

2. 当前 `localStorage` 分别使用 `nian-guangzhou-2027-v1` 和 `nian-guangzhou-options-v1`，照片保存在 `IndexedDB` 的 `nian-guangzhou-photos-v1`，按花门、画社、街景、客厅各保留最新一张。访客使用独立的 `-visitor` 后缀。礼码是年礼外观参数，接受后仅替换上一份随身赠礼。客厅保存的是当时的布置副本。跨城年礼、成就与账号同步还需统一接入。
3. 未传 `roomEndpoint` 时不显示双人入口。本机房间服务在 [rooms.mjs](../../../scripts/stations/guangzhou/rooms.mjs)，由单站试玩器提供同源 JSON 接口。正式多人服务需由统一集成适配房间身份、存储、断线期限和并发处理。本机服务不对外监听，也未写入 D1。

## 验证范围

广州站 30 项自动化测试和公共漫游测试中的广州用例均已通过。其中寻路覆盖 240 条起终点组合，包含门洞、花坛和花笺。已在浏览器中走完十二枚花印，并用主页与同伴页验证合影、分工制作、互赠、客厅参观与收起邀请。桌面与窄屏横竖版均已试用，实体手机的触控、内存和帧率仍需实机验证。

## 检查与资源

在本站工作目录执行以下命令。

```sh
node --test --test-concurrency=1 tests/stations/guangzhou/*.test.mjs
node --test --test-name-pattern=guangzhou tests/roam.test.mjs
node scripts/stations/guangzhou/preview.mjs --check
node_modules/.bin/eslint app/stations/guangzhou scripts/stations/guangzhou/*.mjs tests/stations/guangzhou/ --no-cache --rule 'no-undef:error' --rule 'react/jsx-no-undef:error'
```

开发预览可运行 `node scripts/stations/guangzhou/preview.mjs --dev`。刷新页面会重新构建客户端，修改房间或预览服务脚本后需重启。集成前在完整集成版本执行 `node --test tests/*.test.mjs` 和 `npm run build`。

可编辑原稿为 [main.blend](../../../art/south/guangzhou/main.blend)。地图在 Blender 中使用 X 东、Y 北、Z 高，渲染映射为 [东, 高, -北]。门洞、摊位、花坛和家具的通行边界与互动点在 [market.py](../../../scripts/stations/guangzhou/market.py) 同步生成。运行时读取 `public/places/guangzhou/walk.json` 和 gzip 压缩的 GLB `main.bin`，最大单个发布文件限制 25 MiB。需要从脚本重建时先确认原稿没有未记录的手工修改，命令会原地覆盖本站这三份文件。共享建模库只读。

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec -t 1 --python-exit-code 1 --python scripts/stations/guangzhou/market.py -- guangzhou
```
