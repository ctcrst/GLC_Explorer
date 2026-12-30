# 第三方材料 / Third-party notices

## 配图

本图鉴由独立开发者制作。车名、徽标和产品名称仅用于辨认所研究的对象，不表示车企参与、授权或背书。项目的 MIT 许可不改变下列材料各自的权利和使用条件，也不包含对商标的许可。

以下独立图片来自 Wikimedia Commons。表中作品名链接到原始说明页；署名和许可也可在图鉴的「资料库」及图片下方查阅。若原作为 CC BY-SA，所列处理版本同样按该行注明的 CC BY-SA 版本提供；CC BY 图片沿用所列署名条件。`media/coach.webp`、`media/chassis.webp` 和 `media/structure.webp` 是本项目模型的渲染图，不是实车照片。

| 项目文件 | 原作 | 作者 | 许可 | 处理 |
| :--- | :--- | :--- | :--- | :--- |
| `media/vehicle.webp` | [2018 Mercedes-Benz GLC-Class (X 253) 4MATIC wagon (2018-10-12).jpg](<https://commons.wikimedia.org/wiki/File:2018_Mercedes-Benz_GLC-Class_(X_253)_4MATIC_wagon_(2018-10-12).jpg>) | EurovisionNim | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 已抠图、调色、替换牌照文字并缩放转为 WebP |
| `media/red.webp` | [2018 Mercedes-Benz GLC300 4MATIC.jpg](<https://commons.wikimedia.org/wiki/File:2018_Mercedes-Benz_GLC300_4MATIC.jpg>) | DestinationFearFan | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 缩放并转为 WebP |
| `media/eng.webp` | [Mercedes-Benz M274 W205 C350e.jpg](<https://commons.wikimedia.org/wiki/File:Mercedes-Benz_M274_W205_C350e.jpg>) | ZeDestructor | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 缩放并转为 WebP |
| `media/9g.webp` | [Mercedes-Benz 9-G-TRONIC-Hybrid.jpg](<https://commons.wikimedia.org/wiki/File:Mercedes-Benz_9-G-TRONIC-Hybrid.jpg>) | Thilo Parg | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 缩放并转为 WebP |
| `media/cam.webp` | [Nockenwellenantrieb.jpg](<https://commons.wikimedia.org/wiki/File:Nockenwellenantrieb.jpg>) | Kolossos | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 缩放并转为 WebP |
| `media/turbine.webp` | [Turbo-turbine.jpg](<https://commons.wikimedia.org/wiki/File:Turbo-turbine.jpg>) | Freonr2 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 缩放并转为 WebP |
| `media/fuel.webp` | [PetrolDirectInjectionBMW.JPG](<https://commons.wikimedia.org/wiki/File:PetrolDirectInjectionBMW.JPG>) | Ton1~commonswiki | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 缩放并转为 WebP |
| `media/diff.webp` | [BAUMA 2004 ZF Differentialgetriebe.jpg](<https://commons.wikimedia.org/wiki/File:BAUMA_2004_ZF_Differentialgetriebe.jpg>) | Aconcagua | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 缩放并转为 WebP |
| `media/steer.webp` | [Steer system.jpg](<https://commons.wikimedia.org/wiki/File:Steer_system.jpg>) | LaurensvanLieshout | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 缩放并转为 WebP |
| `media/disc.webp` | [Ventilated Plain (Smooth) Brake Rotor Parts.jpg](<https://commons.wikimedia.org/wiki/File:Ventilated_Plain_(Smooth)_Brake_Rotor_Parts.jpg>) | Atharv Chandel | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 缩放并转为 WebP |

## JavaScript

### [Three.js r180](https://github.com/mrdoob/three.js/tree/r180)

包含 Three.js 核心、OrbitControls、RoomEnvironment、RoundedBoxGeometry 与 BufferGeometryUtils 的相关部分。`src/coach-kit.mjs` 中的圆角几何体也参考了 RoundedBoxGeometry。

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### [Earcut 3.0.1](https://github.com/mapbox/earcut/tree/v3.0.1)

Three.js 内含的多边形三角剖分实现。

```text
ISC License

Copyright (c) 2024, Mapbox

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```
