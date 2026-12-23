# 成都站接入

成都站入口为 `app/stations/chengdu/index.jsx`，导出默认组件 `ChengduStation`。公共入口在成都站选择后渲染该组件，并传入 `close`（返回九站）及 `mute`（静音）即可。组件使用本站漫游渲染器，读取 `/places/chengdu/walk.json` 和 `main.bin`。

路线图按当前游戏坐标绘制。成都专属布景包含川剧迎春台、竹林、摊位招牌与 NPC，静态几何按材质合批。基地和城区为游戏缩景，实际地点不相邻。六个体验点提供 NPC 提示，川剧点提供锣鼓节拍与文字辅助模式。体验进度保存在 `chengdu-festival-experience-v1`，与通用漫游进度独立。完成三项显示年礼点亮提示，跨站年礼摆放需公共系统另行接入。

公共路由、首页和通用漫游未在本站修改。接入后需在 5318 验证移动端、川剧节拍、地图直达、系统时间光影与静音。

独立预览可在本站目录运行 `node scripts/stations/chengdu/preview.mjs`，访问 `http://127.0.0.1:5318/`。退出进程会清理临时 Vite 缓存。
