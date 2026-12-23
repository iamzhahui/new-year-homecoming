# 第四站 · 阿勒泰禾木

## 试玩

在 `工程/hemu` 中双击 [试玩禾木.command](../../../scripts/stations/hemu/试玩禾木.command)，也可以在该目录运行 `node scripts/stations/hemu/preview.mjs` 并访问 [禾木雪村](http://127.0.0.1:5314/)。使用现有依赖，端口固定为 5314。关闭对应终端即可停止。需要浏览器支持 WebGL 2。

| 想做什么 | 从哪里开始 | 途中能做什么 |
|---|---|---|
| 给村里送年礼 | 地图 → 爬犁送礼 → 选马出发 | 过两座桥。听小梅、娜姐和阿兰的心愿，选年礼点亮门前的灯。中途可以侧看、摇铃、暂停或下车。 |
| 从山顶看回雪村 | 地图 → 骑马上山 → 选马出发 | 经禾木桥、白桦林和骑行长坡上哈登。可以接手骑行，也可以下马步行。在观景台选光线、变焦、合照，带着面包还可以和阿晴分享。 |
| 试毛皮雪板 | 地图 → 自由逛村 → 山腰雪坡 | 按住撑杖或 W 上坡，松开后板底抓雪。到顶后转身，顺毛穿四道门。 |
| 滑长一点 | 老村站 → 坐车去吉克普林 | 村外有松林缓道和红灯回旋。支持方向键、触控和可选体感。辅助模式会自动找门，手动转向随时接手。 |
| 在村里过年 | 地图 → 自由逛村 | 追红叶、认雪迹、对灯、分装暖食、烤压花面包、堆雪人、打雪仗。在客栈烘手套、倒奶茶或织羊纹缎带。 |

点地面、摇杆或 WASD 移动，拖动环顾，滚轮调距离。M 打开地图，E 互动，Esc 退出当前界面。滑降时用 A/D 转向、S 或空格刹车。体感需浏览器支持并获得授权，无姿态数据时用按键或触控。声音在交互后开启。点左上时间可随系统时刻观察日照，或回放日出、白昼、夕照、雪夜。

## 统一入口接入

当前分支只提供独立页面和资源，公共入口仍沿用原有 Roam。统一集成时可在 `app/page.jsx` 的通用 `if (walking)` 分支前处理 `walking?.id === "hemu"`。按城市懒加载 `app/stations/hemu/index.jsx` 的默认导出，保留其余站点的分发逻辑。

```jsx
if (walking?.id === "hemu") {
  return <Hemu tr={tr} close={() => walkTo(null)} mute={mute} onMute={M} low={low} still={still} />;
}
```

- 静态资源保留同源绝对路径 `/places/hemu/valley.bin`。它是禾木专用的压缩模型包，分站脚本只将本文件随页面打到 `dist/hemu`。旧的 `main.bin` 与 `walk.json` 留给原入口。
- `tr` 使用现有的“中|英”形式。`mute`、`low`、`still` 用作入场设置，`onMute(boolean)` 回传静音选择。独立试玩没有跨站返回按钮。
- 可传 `onReward({ station, stamps, gift })`。首次完成山谷或滑雪路线，或织好年礼时触发。统一集章以站点 `hemu` 去重。骑马上哈登或在哈登拍照得到 `valley`，滑到终点得到 `ski`。二者任选其一即可计入禾木团圆章，爬犁送礼、穿门得分、体感、织缎带均非前置条件。
- 手账键为 `nian:hemu:dingwei:v1`，只存于当前浏览器和源，含最近一张哈登照片、各雪道最佳轨迹、雪人和年礼。独立页与九站入口端口不同，存档分开。没有云同步、多人联机和地理定位。若存储被禁用，当前游玩保留内存进度。切换城市时卸载组件，清理渲染循环、音频、输入与体感监听。

## 验证与维护

```sh
node --test tests/stations/hemu/*.test.mjs
node node_modules/eslint/bin/eslint.js app/stations/hemu scripts/stations/hemu/preview.mjs tests/stations/hemu
node scripts/stations/hemu/preview.mjs --build
```

完整九站集成前由统一工作区运行全量测试和构建。本站测试验证模型关节、路线连通、骑行得章、河岸和栏杆、爬犁扫过的范围和停靠点、控速、穿门和越界恢复、光照时刻与损坏存档。实体手机体感授权及微信环境还需要真机复测。

可编辑模型是 [valley.blend](../../../art/south/hemu/valley.blend)。重新生成时在本站目录运行下列命令，它会用脚本重新写入该源件与运行包。保留手工编辑时先同步修改建模脚本。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python art/south/hemu/valley.py
```

## 取材和创作范围

依据项目[九站 V6](../../../../../设计/年到万家-九站丁未羊年场景与玩法设计-V6.html)与[空间概念册](../../../../../设计/年到万家-九站空间概念册/index.html)。木屋、河谷和白桦林参考[人民日报的村落报道](https://paper.people.com.cn/rmrb/html/2024-08/24/nw.D110000renmrb_20240824_1-08.htm)。爬犁参考[《禾木村：听 流向北冰洋的水声》](https://news.12371.cn/2013/04/07/ARTI1365283119376414.shtml)。村内缓坡和村外雪场的分区参考[新华社《禾木村里的新年味》](https://www.news.cn/local/20240218/10ae4d19a86a4947ad82a58a13c64b4c/c.html)。雪板抓雪和滑行的方向差异参考[新华社毛皮滑雪板图文](https://www.news.cn/photo/20260303/3ce16d91542947b6a506e66be880ecef/c.html?page=17)。

空间和距离依照游玩节奏压缩。回村木桥、商铺、人物、委托、羊纹年礼和旗门雪道均为游戏创作。日照按北京时间和村庄近似经纬度计算，回放时间随日期变化。游戏地图和雪道只供游玩。
