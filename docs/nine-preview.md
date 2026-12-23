# 九站本机试玩

首页杭州沿用西湖十景，其他八站为可步行的美术与交互样片。按 WASD 行走，拖动画面环顾，导览可直达。手账按城市存在当前浏览器。昼夜按钮只切换本地预览光线。拍照仅保存场景画面。

## 制作与范围

每站从 art/south 下的 main.blend 导出。广州用 lingnan.py，其余七站用 routes.py。脚本最后的参数为英文站名。重新生成前备份手工修改的 .blend。运行时按需读取 walk.json，再把 main.bin 作为 gzip 数据解压到内存并交给 GLTFLoader。不要把未压缩 GLB 放回 public。

- 公共文件单个最大 25 MiB。npm run build 前后检查。node --test tests/*.test.mjs 还检查八站模型头、长度、碰撞及半米网格连通性。
- Sites 源码每次传输不得超过 64 MiB。按历史版本、Blender 源文件、游戏客户端分别传输。站点保存和部署只使用最终版本。
- 除杭州外尚无跨用户同游。新动作多为顺序练习。各城地图为压缩布景，不可作为旅行导览。宏村月沼与南湖尚需分开。三亚、禾木、哈尔滨的坡道为试乘原型，未对应真实设施。成都熊猫区与戏台也需分区。
- 成都的变脸是游戏编排。[武侯祠庙会演出报道](https://sc.cri.cn/n/20230127/5b10f773-b6ba-1324-3a95-e8313b0f3272.html)记录了川剧变脸。潮阳参考[文光塔广场巡游报道](https://www.shantou.gov.cn/stszcwyh/zwgk/gzdt/content/post_2513984.html)，广州参考[越秀区花市公告](https://www.yuexiu.gov.cn/yxdt/tzgg/content/post_11148827.html)。演出、牌楼、店名均为概念设计。
