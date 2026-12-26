# 西湖 · 模块资产库

用 Blender 5.3 打开 lake-kit.blend，或把本目录加到「偏好设置 → 文件路径 → 资产库」。在资产浏览器选择集合，拖入新场景，以米为单位。集合偏移已对应各自的落地点。人物以 Torso、Head、Arm、Elbow、Hand、Leg、Knee 为关节，左右肢体带 L 或 R 后缀。保留关节原点和衣摆形态键，运行时由 [人物动作](../../../app/lake-pose.mjs)驱动。

| 集合 | 用途 |
| --- | --- |
| StoneBridge、Dock、Skiff | 拱桥、木栈台、手划船 |
| Willow、Plum、Beacon、FestivalSpan | 垂柳、五瓣桃花（保留旧节点名 Plum）、灯柱、灯笼与中国结 |
| BellHall、Pavilion、Pagoda、MoonStupa | 钟殿、水亭、塔、三潭石塔 |
| Scholar、Tea、Lantern、Grandma、Grandpa、Child、Dancer | 书生、茶娘、提灯人、两位老人、孩子和舞者 |
| Ginger、InkCat、Calico | 三种猫，分离头尾、眼睛、四爪，翻身时按可见外形贴地 |
| BridgeSnow、LotusScreen | 残雪与荷塘组件。荷花沿用旧节点名，花瓣原点在花托，取茎、叶和花瓣装配在近岸水面 |
| ZhengPlayer、Zither | 坐姿筝师、琴凳与琴身。琴凳随人物，琴身独立摆放，拨弦点与按弦点按琴面校准 |
| Dancer 的手部挂点、Fan | 运行时由 [草坪表演](../../../app/lake-stage.mjs)接出彩绸。保留旧扇子源件，舞者不再持扇 |

## 再生成

在项目目录使用 Blender 后台模式执行 `blender --factory-startup -b --python-exit-code 1 -P art/hangzhou/lake-kit.py`。脚本依赖 art/south/studio.py。生成过程会重写模型和压缩包，有手工修改时请先另存。脚本先把各部件在原点导出到 public/hangzhou/lake-kit.bin，再把可编辑资产分开展示。运行时按需解压 GLB。场景装配、灯光、材质映射和人物行走由 app/lake-engine.js、app/lake-surfaces.js 和 app/lakeside.js 实现，水陆边界与导航见 app/lake-route.mjs。

## 参考与发布前检查

[杭州市文旅线路](https://wgly.hangzhou.gov.cn/module/download/downfile.jsp?classid=0&filename=c3ccb4250d3143a09047ee20fbe1170c.pdf)用于核对北岸顺序与登岛方式。[宋风游船活动](https://travel.hangzhou.com.cn/lyzx/content/2026-03/07/content_9187636.html)用于服饰风格参考。游戏压缩岸线、步行距离和航程，节庆灯饰、游人和码头为艺术编排。资产按[Blender Studio 资产库](https://studio.blender.org/blog/charge-asset-library/)的分件思路组织。

运行时使用 Poly Haven 的 [Stone Floor](https://polyhaven.com/a/stone_floor)、[Brown Planks 03](https://polyhaven.com/a/brown_planks_03)、[Rock Face](https://polyhaven.com/a/rock_face)、[Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) 1K 漫反射纹理，见 [CC0 说明](https://polyhaven.com/license)。这些纹理在 public/hangzhou 下。钟殿使用自绘钟形纹饰，模型不依赖字体。十景名由浏览器短暂题写，路面不摆景名立柱。湖岸的山茶、竹丛与细草继续使用 public/hangzhou/botanical.png 图集。大树改由 app/lake-grove.js 构建树干、冠丛与叶片，布置见 app/lakeside.js。山坡用连续地形、岩壁、林斑和疏密不同的树群。芦苇使用 Reeds 集合，按栈道边界留空。图集、地图、春节配乐和划桨音效为生成素材，在模型库外。尚未指定项目开源许可证。
