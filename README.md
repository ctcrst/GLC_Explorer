# GLC 300 机械图鉴 · GLC_Explorer

踩下油门，发动机的转矩经过哪些零件才到达四个车轮？1 缸和 4 缸的活塞一起下降，为什么只有一个在做功？

这本交互图鉴以 **北京奔驰 2018 款 GLC 300 4MATIC 标轴 SUV（X253）** 为例。你可以先绕车看一圈，打开机舱盖，再把发动机拆开，慢放一个完整的四冲程循环。

> **网页由 GPT-6.3 Astra 开发。** 三维模型为独立教学重建，非奔驰原厂 CAD。实车照片、车型参数和原理示例在图鉴中分开标注。

## ▶ 在线试玩

👉 **[一键打开 GLC 300 机械图鉴：https://ctcrst.github.io/GLC_Explorer/](https://ctcrst.github.io/GLC_Explorer/)**

无需安装或登录，电脑和手机都能用。拖动旋转，滚轮或双指缩放。点车门、机舱盖和后备厢可分别开合，也可以点「全部打开」。点击下方任意截图，直接进入对应视图。

[![GLC 300 三维整车，提供四扇车门、机舱盖、尾门、车窗、天窗、灯光和车漆控件](screenshots/glc-explorer.png)](https://ctcrst.github.io/GLC_Explorer/)

## 第一次玩，先拆一辆车

1. 打开[整车爆炸图](https://ctcrst.github.io/GLC_Explorer/#home/spread)，把「分离距离」从 100% 慢慢拖到 0%。盯住两根传动轴，看它们怎样接回分动器和前后桥。
2. 选「逐步拆装」，可沿 25 步拆下车身外件、座舱与底盘总成，再倒放复装。想单独研究一件，切到「自由取件」，点选零件，再选「取下」或「单独看」。
3. 试着[取出高压燃油泵的柱塞](https://ctcrst.github.io/GLC_Explorer/#home/bench/hpfp)，再[看凸轮如何把它顶起](https://ctcrst.github.io/GLC_Explorer/#home/watch/hpfp)。把计量阀的关闭点推迟，观察有多少燃油回流、多少进入油轨。

[![整车爆炸总览：车身、座舱、车轮、悬架和传动机构分层展开](screenshots/exploded-view.png)](https://ctcrst.github.io/GLC_Explorer/#home/spread)

## 同时下降的两个活塞，工作一样吗？

打开[四缸发动机](https://ctcrst.github.io/GLC_Explorer/#home/watch/crank)，暂停后把曲轴拖到 **65°**。这时 1 缸进气门打开，活塞下行吸入空气；4 缸气门关闭，燃气膨胀推动活塞做功。再转动曲轴一整圈，两个活塞回到相同高度，任务却互换了。

点「同步看正时」，再看曲轴和凸轮轴各转了多少。**曲轴转两圈，凸轮轴转一圈**，同一气缸才完成进气、压缩、做功、排气四个冲程。

[![曲轴 65° 时的四个气缸：1 缸进气，2 缸压缩，3 缸排气，4 缸做功](screenshots/four-strokes.png)](https://ctcrst.github.io/GLC_Explorer/#home/watch/crank)

## 还可以研究什么？

| 问题 | 直接试一试 |
| :--- | :--- |
| 一脚油门，车为什么会动？ | [从踏板追到轮胎](https://ctcrst.github.io/GLC_Explorer/#learn/0/0)。注意动力在分动器处分成前后两路。 |
| 为什么低挡能放大转矩？ | [改变单排行星机构的固定件](https://ctcrst.github.io/GLC_Explorer/#lab/gears/planetary)，再看 [9G 的四排行星齿轮](https://ctcrst.github.io/GLC_Explorer/#home/watch/clutches)如何配合。 |
| 机油泵一直转，排量能为零吗？ | [让调节环与转子同心](https://ctcrst.github.io/GLC_Explorer/#lab/oil)。理想模型中油腔容积不再变化，这是几何极限，不是实车供油工况。 |
| 轮毂的花键和轴承各管什么？ | [定位轮毂轴承](https://ctcrst.github.io/GLC_Explorer/#home/model/hub-bearing)，对照[轮毂法兰](https://ctcrst.github.io/GLC_Explorer/#part/hub)，分清承载与传递转矩。 |
| 电动尾门怎样把转动变成推力？ | [观察丝杠和螺母](https://ctcrst.github.io/GLC_Explorer/#home/watch/lift-motor)，再把视角切回整车。 |
| 认识零件，也知道它做什么吗？ | [看图认件](https://ctcrst.github.io/GLC_Explorer/#quiz/name/engine)和[辨认用途](https://ctcrst.github.io/GLC_Explorer/#quiz/use/engine)，答错后可对照两个位置，单独复练。 |

## 图鉴收录范围

- **16 个系统，248 个条目**：按 `/` 搜索中文名、别名或英文名，查看位置、用途、工作方式和出处。242 项是可在三维底盘定位的零件或总成；另 6 项是控制功能，链接到相关执行件。
- **17 组机械运转演示**：可暂停、调速、拖动转角、观察特写。整车与 15 个专项取件台共 331 个取件位置，包含同一零件的不同安装位置，并非 331 种零件。
- **16 个系统实验，4 条学习路线**：41 步串起动力传递、进排气、制动和转弯。两个看图题型各覆盖 248 项，另有 16 道原理题。
- **[资料库](https://ctcrst.github.io/GLC_Explorer/#sources)**：70 项来源，含 10 项配图。可按类型筛选、查看适用范围与阅读位置，导出来源表 CSV 和零件词典 JSON。

<details>
<summary>车型、计算与模型边界</summary>

- 中国市场标轴版参数对照汽车之家的[动感型](https://car.autohome.com.cn/config/spec/32236.html)与[豪华型](https://car.autohome.com.cn/config/spec/32237.html)。两表前、后轮均列 255/45 R20。尺寸实验中的其他规格只供比较，不是换装建议。不混用后续改款、GLC L、轿跑、AMG 或插混版参数。
- 同代海外资料和照片用于平台结构与外形对照，不证明中规选装。[M274 技术导论](https://www.pvv.ntnu.no/~syljua/merc/M274.pdf)描述早期 1.6 L 机型，仅用于家族原理；[9G-TRONIC 系统说明](https://assets.mbusa.com/vcm/CAC_RAPMD/images/9Gtronicintheworkshop.pdf)中的 725.011 用作齿比与接合表示例，不据此断定某台车的变速箱子型号。
- 模型以外廓、轴距、轮距和名义胎径为基准。内部尺寸、管路、齿数、间隙和工况有简化，实验结果不是行车实测值。拆解用于观察装配关系，不是维修步骤或按车架号查询的零件目录。
- 选件与维修请核对实车 VIN、铭牌、随车手册及厂方维修文件。高压燃油、制动、安全气囊、电气和高温液体相关工作应交给专业人员。

</details>

## 本地运行

只要一个 HTML 文件。在[在线图鉴](https://ctcrst.github.io/GLC_Explorer/)页面底部点 **「保存离线版」**，或打开 [index.html](index.html)，点 GitHub 右上角的 **Download raw file**。也可以[下载整个项目](https://github.com/ctcrst/GLC_Explorer/archive/refs/heads/main.zip)，解压后双击 `index.html`。

请用允许 JavaScript 的现代浏览器打开，不要停在文件管理器的静态预览中。三维模型需要 WebGL 2；不支持时仍能看定位图、结构图和文字。页面不依赖外部脚本或模型服务，查看外部原文才需联网。收藏与掌握标记保存在当前浏览器，换设备、移动文件或清理浏览器数据后可能无法保留。

<details>
<summary>开发、构建与测试</summary>

在此目录用 Node.js ≥ 22.12、npm 和本机 Chrome：

```sh
npm ci
npm run build
npm run check:deep
```

`npm run check` 顺序执行单元测试、重建单文件和 Chrome 离线交互测试。`npm run check:deep` 还会逐项渲染底盘、检查无 WebGL 的小屏定位，并在实际单页内检查整车交互、运转、拆装和所有取件位置的独立画面。只跑展车抽查可用 `npm run test:showroom`。负载较高的测试机可用 `ATLAS_TEST_TIMEOUT=90000 npm run check:deep` 调整 Playwright 等待上限（毫秒）。另测 WebKit：

```sh
npx playwright install webkit
WEBKIT=1 node tests/browser.mjs
```

编辑 `src/` 下的源文件和 `media/` 中的图片，不直接改生成的 `index.html`。整车 `src/coach-*.mjs` 由 `src/showroom.mjs` 驱动；`bake.mjs` 在构建时对独立总成分别计算接触明暗并压缩进页面。首页先展示同一模型的静态预览，分段装配后换成实时画面。修改展车外观或初始镜头时用 `npm run build && node render-poster.mjs --coach && npm run build` 同步更新预览。若「3D 底盘」模型或静态镜头有变，先生成可供截图的版本，再更新静态渲染图，最后重新打包：

```sh
npm run build && node render-poster.mjs && npm run build
```

`src/sources.json` 保存来源与适用范围，`src/vehicle.mjs` 保存车辆数据，`src/catalog.mjs` 汇编条目，`src/paths.mjs` 管理各系统工作链和资料定位。脚本及样式在构建时打包，图像以数据 URL 内嵌。

</details>

## 许可

项目代码、原创文字、示意图和程序化模型采用 [MIT License](LICENSE)。Three.js、Earcut 与第三方照片分别保留原许可，详见[第三方材料与图片署名](THIRD_PARTY_NOTICES.md)。单文件也内嵌了这些声明。车型名称和商标仅用于辨认研究对象；本图鉴与梅赛德斯-奔驰无隶属关系。
