# 四处西湖园林：Blender 场景资产

原创可编辑三维重建，非扫描数据或官方测绘。网页一次加载一个景点。Blender 文件按构件拆分，网页按材质合批；工作单位为米，网页按 glTF 坐标（Y 向上）。每个 JSON 给出取景相机、目标、起点、互动候选点和来源；坐标是游戏局部空间。

| 场景 | 网页资源 | 参考与取舍 |
|---|---|---|
| 平湖秋月 | calm-moon.glb | [申遗档案，第90页](https://whc.unesco.org/uploads/nominations/1334.pdf#page=90)：三开间两层重檐御书亭、水上回廊、东西曲桥、南端观景平台。亭基按面积约150.7㎡（工作模约14.5×10.4m）和高度约10.8m复原，屋瓦与柱网为近似。 |
| 曲院风荷 | lotus-garden.glb | [申遗档案，第80页](https://whc.unesco.org/uploads/nominations/1334.pdf#page=80)：碑亭、月湖、三孔石桥及桥上重檐亭；保留桥在南面的方位，档案描述距离约350m，浏览用地景压缩近似为约63m。春节保留残荷无粉色盛花；剪纸工作台为游戏设计。 |
| 花港观鱼 | flower-harbor.glb | [申遗档案，第109–110页](https://whc.unesco.org/uploads/nominations/1334.pdf#page=110)：历史园林核心的石砌30.8×23m矩形鱼池、南部碑亭、东向平桥。外圈曲岸, 步行路线及锦鲤摆位为游戏重建，不冒充实测或鼓励投喂。 |
| 柳浪闻莺 | willow-orioles.glb | [申遗档案，第120页](https://whc.unesco.org/uploads/nominations/1334.pdf#page=120)：清式歇山方形碑亭及沿岸柳景；低密度冬柳为创作重建，灯签只为春节玩法。 |

本地重建：
`/Applications/Blender.app/Contents/MacOS/Blender -b -t 2 --python-exit-code 2 -P art/hangzhou/gardens.py -- "$PWD"`
可在最后加一个文件名（不带扩展名）和 `--render`，只更新这一景并渲染 PNG。GLB 位于 `public/hangzhou/gardens/`；渲染图只供制作核对，不作为网页播放素材。可编辑源不随站点发布。

GLB BIN 结构验证：每景约2.05–2.85 MB、42.9–60.4k 三角形、19–23 个按材质处理的网格/图元。以上为模型文件成本，不是手机性能或可玩验收。地景水面与远山剪影已出模；浏览器水纹反光、玩法逻辑与手机验证独立实现。
