# 素材来源

## 建筑与街道

项目中的城市布局、车辆、破损高架桥、轨道列车、街灯和消防梯等用 Three.js 程序化几何搭建。场景为虚构街区，地名和标识用作艺术设定。

内置 ImageGen 生成了三张正立面素材。对应关系为 masonry → maps/brick.jpg、stone → maps/stone.jpg、shops → maps/shops.jpg。完整提示词保留在项目 scripts/prompts.json。运行时按楼层、窗格和商铺的实际贴图边界划分几何与 UV。

## 环境与材质

以下素材来自 [Poly Haven](https://polyhaven.com/license) 的 CC0 资源库，HDR 天空为 2K，地面材质为 1K，含颜色、OpenGL 法线与粗糙度贴图。

- [Wasteland Clouds (Pure Sky)](https://polyhaven.com/a/wasteland_clouds_puresky) · Sergej Majboroda、Jarod Guest
- [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) · Amal Kumar
- [Dirty Concrete](https://polyhaven.com/a/dirty_concrete) · Rob Tuytel
- [Mud Cracked Dry 03](https://polyhaven.com/a/mud_cracked_dry_03) · Dimitrios Savva、Dario Barresi
- [Sand 01](https://polyhaven.com/a/sand_01) · Rob Tuytel
- [Snow 03](https://polyhaven.com/a/snow_03) · Rob Tuytel

水波法线取自 [Three.js r180 示例](https://github.com/mrdoob/three.js/blob/r180/examples/textures/waternormals.jpg)。反射基于 Three.js Water，并加入局部扰动、泡沫和水面位移。

## 角色与声音

四套角色原始网格和纹理来自 Mint 的 CC0 资源，具体作者页面及加工记录见 horde/CREDITS.md。环境音由本项目用 Web Audio 实时合成。

## 软件

Three.js、postprocessing、N8AO 与 Lucide 的授权说明随离线文件一同内嵌。龙卷风等通用图标使用 Lucide，干旱、陨石为单独绘制。
