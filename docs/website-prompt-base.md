研究记录
1. 拓扑：L1 模板 5 个（完整 1 / 轻 2 / 登记 2）；L2 无独立详情模板（章节是同文档 hash）；登记页 4 类（法律、注册、产品外链、未打开的季刊）
2. 抽样 URL：https://www.shopify.com/editions/winter2026（完整）；https://www.shopify.com/editions（轻）；https://www.shopify.com/editions/fall2026（轻）
3. 视口与状态：1440×900、768×1024、375×812；DPR 1 与 2 的首页画布缓冲；滚轮、PageDown、倒滚、hash 点击；Editions 对话框与 Search 对话框；reduce 首屏与 scrollY 4000
4. 观察方式：Playwright 加载前注入 getContext 探针；运行时 computed style；网络资源与公开 bundle 字符串；Theatre JSON；三视口截图。未成功点开软导航
5. 技术栈摘要：① Remix 路由模块 + React fiber【实测】② Tailwind 4.2.2【实测】③ Lenis 1.3.23，无 GSAP【实测】④ WebGL2 + three r181 + R3F + postprocessing 6.39.1 + Theatre + Rive 2.37.2【实测】⑤ glb / ktx2 / riv / webm / mp4 / woff2【实测】
6. 路由与转场：页内 hash 由 Lenis scrollTo；`page.goto` 到 /editions 会整页刷新且标记丢失；关闭菜单内的链接 JS click 未离开文档。持久舞台：长页内同一 WebGL2 画布跨章节，不按章重建
7. 渲染机制：M-1 常驻 WebGL2 双渲染目标 + 泥边 CrossFade，Theatre `sequence.position` 由章节进度驱动；M-2 Rive WebGL2；M-3 2D 连线画布；探测用临时 WebGL 不参与画面
8. 未观察缺口：U-1 除 Hero 外的 Theatre 曲线；U-2 专辑页与 Fall 页 canvas 上下文；U-3 软导航是否调用 View Transitions；U-4 R3F / Theatre 字面版本；U-5 GPU 降级阈值；U-6 模型面数与节点名
9. 采用默认值：U-1 其余章节沿用同一进度公式、各自状态 JSON 待解码；U-2 专辑与 Fall 保持真实 canvas，不换成静图；U-3 文档导航，不发明 WebGL 转场；U-5 仅 webgl2 创建失败才用海报帧
10. 待补材料：Hero 以外各章 Theatre state 的逐轨解码、专辑页与 Fall 页的上下文探针、一次真正点中菜单链接的软导航录屏

````markdown
# 原站基准制作提示词：Shopify Editions Winter 2026

标签：`【实测：方法与条件】` 直接读到｜`【推断：依据】` 由现象推出｜`【建议：理由】` 实现方案｜`【未知：缺口与默认】` 未取得｜`【原站效果】` 仅用于禁用的 hover 位移

## 1. 项目目标与参考范围

- 做出一条可滚动的季刊长页：视口里始终有一块 WebGL2 立体舞台，章节文档叠在舞台之上，滚动进度直接拨动每一章的 Theatre 时间轴；另有一页搁板专辑和一条未展开的另一季长页。`page_scope_mode = multi_level_l1_l2`。分支 `prompt_to_site`。
- 页面拓扑：

| 页面模板 | 层级 | 归一化路径 | 抽样 URL | 取证深度 | 入口来源 |
|---|---|---|---|---|---|
| PAGE-L1-01 | L1 | `/editions/winter2026` | `https://www.shopify.com/editions/winter2026` | 完整 | 指定入口 |
| PAGE-L1-02 | L1 | `/editions` | `https://www.shopify.com/editions` | 轻 | 顶栏 “View all Editions” |
| PAGE-L1-03 | L1 | `/editions/fall2026` | `https://www.shopify.com/editions/fall2026` | 轻 | 顶栏 Editions 菜单 |
| PAGE-L1-04 | L1 | `/editions/spring2026` | `https://www.shopify.com/editions/spring2026` | 登记 | 菜单文案，未打开 |
| PAGE-L1-05 | L1 | `/editions/summer2025` | `https://www.shopify.com/editions/summer2025` | 登记 | 菜单文案，未打开 |

- PAGE-L1-01 的 12 个章节是同一文档上的 hash（`#sidekick` 至 `#developer`），不是新模板。专辑页上的封面会进入这些季刊长页，因此长页同时是专辑的下一级目标；没有再往下的文章模板。
- 未覆盖：`/legal/terms`、`/legal/privacy` 只登记。`admin.shopify.com` 注册与 `/capital`、`/payments` 等产品营销外链只登记，不取证。PAGE-L1-02 上还有第 5 张封面，URL 未读到（U-7）。
- 视口：1440×900、768×1024、375×812，均 DPR 1。首页舞台另在 1440×900、DPR 2 量过绘图缓冲。状态：首屏、hash 跳章、倒滚、5 次 PageDown、Editions 对话框、Search 对话框、`prefers-reduced-motion: reduce`。

## 2. 还原目标、保留项与替换项

- 必须 1:1 保留：
  - 三端章节高度表（提示词 §4.2）与 12 列内容栅格的左右留白。
  - TL-00 至 TL-13 的进度公式、Hero 相机关键帧、intro 的 100ms 延迟与 5000ms easeOutCubic。
  - PT-01 的 Lenis `scrollTo`。PT-02、PT-03 按提示词 §6.7 的已测行为，不另加未测到的页面遮罩。
  - M-1 的 WebGL2、双渲染目标、泥边 CrossFade、网格 discard、Theatre 写入 `sequence.position`。M-2 的 Rive WebGL2。M-3 的 Canvas2D 连线。
  - CMP-01 至 CMP-08 的状态机。SHELL-01 至 SHELL-06 的钉住、主题属性和舞台粘性。
- 法定替换：
  - 品牌标记换成 16×16 的纯色圆角方块，放在顶栏字标左侧，间距 8px。不绘制购物袋图形。
  - 全部可读句子进入 TXT 槽位，按字数与行数重写，行末规则见提示词 §4.2。
  - 图片、贴图、模型、Rive 文件全部新建，对应 IMG 与 MOD。不请求取证时看到的 cdn 模型地址。
- 定制槽位（阶段 3.5 唯一可改范围）：
  - 全部 `TK-C-*`，含 M-1 的 `uDarken`、overlay `#dcdcd0`、粒子色 `#ffe28c`、Bloom 不改公式只改强度乘数。
  - 字体令牌 `TK-T-*`。
  - 全部 TXT、IMG、MOD。
  - 可整章增删的只有 PAGE-L1-01/SEC-02 至 SEC-13。删一章时，侧栏、罗马数字、hash、进度表和 Theatre 表一起删；前后章的 `earlyCrossfade` 仍按“从第 3 个内容章起为 0.2”重算。Hero（SEC-01）与舞台不删。

## 3. 全局视觉与设计令牌

### 3.1 颜色

| 令牌 | HEX | OKLCH | 语义 | 主题 | 使用位置 | 标签 |
|---|---|---|---|---|---|---|
| TK-C-00 | `#000000` | `oklch(0.0% 0.000 0)` | 页面底 | 两组 | `body` 背景【实测：computed】 | 实测 |
| TK-C-01 | `#ffffff` | `oklch(100% 0.000 90)` | 暗底上的字 / 药丸按钮底 | dark | 顶栏字、Hero 标题、按钮底 | 实测 |
| TK-C-02 | `#f7f7ee` | `oklch(97.4% 0.012 106.6)` | 浅底 / 浅字 | light | 章节大标题、`bg-light` | 实测：CSS 与 rgb(247,247,238) |
| TK-C-03 | `#292919` | `oklch(27.6% 0.028 108.1)` | 浅底上的主字 | light | `text-dark`、侧栏浅色主题 | 实测 |
| TK-C-04 | `#5c5c4e` | `oklch(47.0% 0.022 107.2)` | 次文字 | light | `text-grey-dark` | 实测：CSS |
| TK-C-05 | `#909083` | `oklch(65.0% 0.019 106.9)` | 弱文字 | light | 侧栏浅色链接 | 实测：CSS |
| TK-C-06 | `#dcdcd0` | `oklch(89.1% 0.016 106.7)` | 转场罩色 | 两组 | M-1 overlay 默认色 | 实测：bundle 字面量 `#dcdcd0` |
| TK-C-07 | `#f4f4f4` | `oklch(96.7% 0.000 90)` | 按钮 hover 底 | 两组 | CMP-01 hover | 实测：hover computed |
| TK-C-08 | `#303030` | `oklch(30.9% 0.000 90)` | 卡片字 | light | 侧栏小卡片 13px 字 | 实测：bundle `#303030` |
| TK-C-09 | `#ffe28c` | `oklch(91.8% 0.110 91.4)` | 粒子 | dark | M-1 Hero 粒子，alpha 0.59 | 实测：Theatre static rgb |
| TK-C-10 | `#8051ff` | `oklch(58.7% 0.242 289.1)` | 局部强调 | 两组 | `.text-sidekick-base` | 实测：CSS |
| TK-C-11 | `#6233d7` | `oklch(48.9% 0.230 287.6)` | 强调 hover | 两组 | `.text-sidekick-hover` | 实测：CSS |
| TK-C-12 | `#808080` | `oklch(60.0% 0.000 90)` | 端点 | 两组 | M-3 端点，opacity 0.29 | 实测：bundle |
| TK-C-GL-01 | `#dcdcd0` | 同 TK-C-06 | CrossFade 罩 | — | `overlayColor` 默认 | 实测 |
| TK-C-GL-02 | `#ffe28c` | 同 TK-C-09 | 粒子 albedo | — | particles.color | 实测 |
| TK-C-GL-03 | `#ff0000` | `oklch(62.8% 0.258 29.2)` | 点光 1 代码默认 | — | 强度在 Hero static 为 0，画面不靠它 | 实测：组件默认色，Theatre intensity 0 |
| TK-C-GL-04 | `#0000ff` | `oklch(45.2% 0.313 264.1)` | 点光 2 代码默认 | — | 同上，强度 0 | 实测 |

- 主题组 `theme-dark`：`html[data-nav-theme=dark]`、`data-sidebar-theme=dark`、`data-title-theme=dark`。字用 TK-C-01。
- 主题组 `theme-light`：上述三属性为 `light`。侧栏字改为 TK-C-03，弱字 TK-C-05。切换由滚动位置驱动，见提示词 §6.2 TL-14。
- `body` 字色 computed 为黑色，但章节字色由主题覆盖，不以 body 字色做标题。

### 3.2 间距与栅格

| 令牌 | 值 | 使用 | 标签 |
|---|---|---|---|
| TK-S-01 | 12px | `--spacing-grid-spacing`，`<769px` 的 `.grid-padding` | 实测：CSS |
| TK-S-02 | `clamp(12px, 1vw, 16px)` | `--spacing-grid-spacing-md`，`≥769px` 横向内边距 | 实测：CSS |
| TK-S-03 | 12 列内容区 | 左栏 20%（最大 336px）+ 右内容；1440 时左栏实测 288px，右栏 h2 宽 1152px | 实测 |
| TK-S-04 | 顶栏高 50px / 60px / 60px | 1440 / 768 / 375 | 实测 |
| TK-S-05 | 章节最小公式 | Hero 固定 `height: 150svh`。其余章高度由内容撑开，验收用提示词 §7 的像素表 | 实测 |
| TK-S-06 | `scroll-padding-top: 60px` | `html` | 实测：CSS |
| TK-S-07 | 侧栏 `padding: 12px 14.4px` | `aside` @1440 | 实测 |
| TK-S-08 | 内容最大参考宽 `105rem` | 侧栏 `max-width: calc(105rem * 0.2)`，超宽时左栏用 `left: calc((100% - 105rem) / 2)` | 实测：class |

### 3.3 字体

西文四套，页面语言为英文，无中文排版。中文若在阶段 3.5 才出现，不在本基准内加字号。

| 令牌 | 角色 | 字体 | 开源替代 | 字重 | 字号 1440 / 768 / 375 | 行高 | 字距 | 标签 |
|---|---|---|---|---|---|---|---|---|
| TK-T-01 | 章标题 | NeueMontreal, Helvetica, Arial | Schibsted Grotesk（OFL） | 700 | `clamp(120px, 35.7895px + 10.9649vw, 220px)`，且仅 `≥769px`；小于 769px 为 72px。1440 实测 193.684px | 0.9 | -0.03em | 实测：CSS + computed |
| TK-T-02 | Hero 框内标题 | 同上 | 同上 | 700 | 三端都是 `.headline-4` 的 32px（未读到更大的覆盖） | 0.95，实测 30.4px | -0.03em，实测 -0.96px | 实测 |
| TK-T-03 | 侧栏链接 | 同上 `.headline-6` | 同上 | 700 | 18px / 18px / 18px | 0.95 | -0.02em | 实测：CSS |
| TK-T-04 | 按钮与顶栏 | Inter-Variable, Helvetica | Inter（OFL） | 500 | 14px / 14px / 14px | 14px | 0，class 写 `--tw-tracking: 0%`；品牌链接 computed `-1%` | 实测 |
| TK-T-05 | 卡片正文 | Inter-Variable | Inter | 500 | 13px | 未单测，用 1.35 | 0 | 实测：bundle `text-[13px]` |
| TK-T-06 | 首字装饰 | ImperialScript, Georgia | Italianno（OFL） | 400 | 70px，只在 `.narrative-2:first-letter` | 0.96 | -0.02em | 实测：CSS |
| TK-T-07 | 侧栏 `a:after` 小字 | HWCigars, Georgia | EB Garamond（OFL） | 400 | 11px（0.6875rem） | 未单测 | 字距正常 | 实测：CSS |
| TK-T-08 | 正文叙述 | NeueMontreal | Schibsted Grotesk | 700 | `.text-narrative-3` 为 20px | 0.97 | -0.04em | 实测：CSS |

- NeueMontreal、ImperialScript、HWCigars 的许可本次未打开 LICENSE，标许可未知。实施用上表开源替代，替代后字距保持令牌值，不另加补偿。
- Inter-Variable 的文件是 woff2【实测：`@font-face`】。实施从 Inter 官方 OFL 变体加载，`font-display: swap`。
- 标题、导航、按钮、标签槽位行末不加句号、逗号、冒号。正文槽位允许句号。

### 3.4 圆角、边框、阴影

| 令牌 | 值 | 位置 | 标签 |
|---|---|---|---|
| TK-R-01 | 9999px 视觉药丸（computed `3.35544e+07px`） | CMP-01 | 实测 |
| TK-R-02 | 4px | 顶栏文字按钮、`.rounded-[4px]` | 实测 |
| TK-R-03 | 12px | 小卡片 `rounded-12` | 实测：class |
| TK-R-04 | `75px 100px 100px 20px` | Rive 说明标签 | 实测：bundle |
| TK-R-05 | 0.375rem | `.square-button` | 实测：CSS `--radius-md` |
| TK-B-01 | 1px，颜色 `rgba(255,255,255,0.55)` | Hero 中部线框。线框的精确 inset 未量到像素，见 U-8 | 推断：首屏可见细白框 |
| TK-SH-01 | `3px 6px 12px rgba(0,0,0,0.13)` | 小卡片 | 实测：bundle |
| TK-SH-02 | none | 顶栏、药丸按钮 | 实测 |

### 3.5 动效

| 令牌 | 值 | 位置 | 标签 |
|---|---|---|---|
| TK-M-01 | 1000ms，`cubic-bezier(.13,.46,.15,.92)`，forwards | 顶栏字标 `nav-item-in`：`translateY(-100%)`→`0`，opacity 0→1。只在 `≥940px` 且非 reduce | 实测：CSS |
| TK-M-02 | 300ms，opacity | 舞台容器 `.canvas-wrapper` 从 0 到 1；若加载完成时不在第 0 章，delay 再加 1000ms | 实测：class + bundle |
| TK-M-03 | 150ms，`cubic-bezier(.4,0,.2,1)` | 全站默认颜色过渡 | 实测：CSS 变量 |
| TK-M-04 | 300ms，颜色 | 顶栏图标 `duration-300` | 实测：class |
| TK-M-05 | 500ms，opacity | Rive 说明标签 | 实测：bundle |
| TK-M-06 | 5000ms，easeOutCubic `1-(1-t)^3`，延迟 100ms | Hero intro，只改 Theatre 时间偏移 | 实测：bundle `VI=5e3`、`OI=100` |
| TK-M-07 | Lenis duration 见提示词 §6.4，easing `min(1, 1.001-2^(-10t))` | 平滑滚动 | 实测：bundle |
| TK-M-08 | 每帧系数 0.15 | 指针平滑进 `uMouse` | 实测：bundle `X=.15` |
| TK-M-09 | 相机 `smoothness` 0.1；注视点 lerp 0.05 | M-1 相机跟随 | 实测：bundle 默认参数 |

### 3.6 材质图层

舞台本身不是 CSS 玻璃。CSS 只叠这些层：

| z | 层 | 做法 | 参数 | 混合 | 不透明度 | 标签 |
|---|---|---|---|---|---|---|
| 1 | 页面底 | `background` | TK-C-00 | normal | 1 | 实测 |
| 2 | M-1 画布 | WebGL2 | 铺满视口 | normal | 1 | 实测 |
| 3 | Hero 线框 | 1px 边框 | TK-B-01 | normal | 1 | 推断 |
| 4 | 侧栏 / 标题 | DOM | 无模糊 | normal | 1 | 实测 |
| 5 | 方按钮模糊 | `backdrop-filter: blur(8px)` | `.square-button` 54×54px | normal | 1 | 实测：CSS `--blur-sm: 8px`，宽高 3.375rem |

泥边、泛光、粒子、环境反射写在 M-1，不做成 CSS 渐变。

### 3.7 层级与令牌文件

| 层 | z-index | 对象 | 标签 |
|---|---|---|---|
| 舞台 | auto，在文档流里 sticky | SHELL-06 | 实测 |
| 章节文字 | 20（Hero h2 computed） | SEC 标题 | 实测 |
| 侧栏 | 100 | `aside` | 实测：`.z-100{z-index:100}` |
| 对话框 | 高于 100 | CMP-03、CMP-04 | 建议：200，原值未读到 |
| 说明标签 | 高于按钮 | CMP-05 | 建议：30 |

`tokens.json`、`tokens.css`、`tokens.gl.ts` 只在这三份文件定义颜色与时长。组件禁止再写死 HEX 与毫秒。

```json
{
  "color": {
    "bg": { "$type": "color", "$value": "#000000" },
    "ink": { "$type": "color", "$value": "#ffffff" },
    "paper": { "$type": "color", "$value": "#f7f7ee" },
    "ink-strong": { "$type": "color", "$value": "#292919" },
    "overlay": { "$type": "color", "$value": "#dcdcd0" },
    "particle": { "$type": "color", "$value": "#ffe28c" }
  },
  "duration": {
    "intro": { "$type": "duration", "$value": "5000ms" },
    "stage-in": { "$type": "duration", "$value": "300ms" },
    "nav-in": { "$type": "duration", "$value": "1000ms" }
  }
}
```

```css
:root {
  --tk-c-00: #000000;
  --tk-c-01: #ffffff;
  --tk-c-02: #f7f7ee;
  --tk-c-03: #292919;
  --tk-c-06: #dcdcd0;
  --tk-c-07: #f4f4f4;
  --tk-c-09: #ffe28c;
  --tk-m-02: 300ms;
  --tk-m-06: 5000ms;
}
```

```ts
export const gl = {
  overlay: [0.863, 0.863, 0.816, 1],
  particle: [1, 0.88627451, 0.54901961, 0.59],
} as const;
```

## 4. 页面结构与逐区块规格

### 4.0 路由矩阵

| 来源 | PAGE-L1-01 | PAGE-L1-02 | PAGE-L1-03 | PAGE-L1-04 | PAGE-L1-05 |
|---|---|---|---|---|---|
| PAGE-L1-01 | hash，PT-01，CMP-02 | 菜单 “View all”，PT-02 | 菜单季刊项，PT-02 | 菜单，PT-02 | 菜单，PT-02 |
| PAGE-L1-02 | 封面点击，PT-02 | — | 封面点击，PT-02 | 封面，PT-02 | 封面，PT-02 |
| 浏览器后退 | PT-03 | PT-03 | PT-03 | 未测 | 未测 |

- 内容文件 `src/content/winter.json`：`hero` 加 12 章。每章字段：`id`、`hash`、`navLabel`（TXT）、`dek`（TXT）、`blocks[]`（`title`、`body`、`cta`、`mediaKind` = `theatre` | `rive` | `video` | `canvas2d`）。
- 章 id 顺序固定：`hero`，`sidekick`，`agentic`，`online`，`retail`，`marketing`，`checkout`，`operations`，`shop-app`，`b2b`，`finance`，`shipping`，`developer`。
- `earlyCrossfade`：hero、sidekick、agentic 为 0；从 online 起为 0.2【实测：bundle `E>=2 ? 0.2 : 0`，E 从第一个内容章算起】。
- `src/content/editions-index.json`：5 张封面，字段 `title`、`subtitle`、`href`、`image`。第 5 张的 href 为 U-7，默认 `#` 且不可点，直到补上 URL。
- `src/content/fall.json`：轻取证，只放菜单里读到的 11 个栏目标签，不发明正文。

### 4.1 共享壳

- SHELL-01 顶栏。高 TK-S-04。背景透明。1440 上从左到右：占位标记 + 字标链接（实测 x=12,y=11,208×28）、Editions 按钮（x=260,y=8,89×34）、Search。右侧：文本链接 + 药丸按钮。768 与 375 改为：字标、药丸、汉堡按钮；Editions 与 Search 收进汉堡。自身 `position: relative`，但 scrollY 从 0 到 52000 时顶栏视口 y 始终为 0【实测】。用 `position: sticky; top: 0` 钉住。颜色跟随 `data-nav-theme`。不随滚动隐藏。
- SHELL-02 Editions 对话框。按钮 `aria-expanded` 从 false 到 true，出现 `role=dialog`【实测】。内链：当前季、Fall、Spring、Summer、View all。Esc 关闭【实测：按下后继续操作未再挡住页面】。打开时长未逐帧量到，默认 TK-M-03 的 opacity，无位移。焦点进对话框，Tab 循环，Esc 回到按钮。
- SHELL-03 没有独立的大页脚。法律行在侧栏底部：版权一行、条款、隐私。不是“底层揭开”式页脚。
- SHELL-04 无百分比预加载。舞台容器在 `isLoaded` 前 opacity 0，之后 300ms 到 1。
- SHELL-05 不替换系统光标。Rive 上有一个 `pointer-events: none` 的说明标签，圆角 TK-R-04，字号 12px、大写、TK-T-04，底色随明暗在 TK-C-00 / TK-C-01 间切换，opacity 500ms。标签用 `left/top` 跟指针，不移动按钮。
- SHELL-06 持久舞台。容器 class 等价于 `sticky top-0 h-screen -mb-[100lvh] overflow-clip`，opacity 过渡 TK-M-02。内部一个 WebGL2 canvas，1440 时 CSS 与缓冲在 DPR 1 为 1440×900，DPR 2 为缓冲 2880×1800、CSS 1440×900【实测】。同一 canvas 在 13 章之间不销毁。`min-height` 被设成 `window.outerHeight` 像素【实测：bundle】。

### 4.2 PAGE-L1-01

总高：1440 为 54129px，768 为 57322px，375 为 56975px【实测：scrollHeight】。

| 区块 | 名称 | 高度 1440 / 768 / 375 | 背景 | 关联 | 归属 |
|---|---|---|---|---|---|
| SEC-01 | Hero | 1350 / 1536 / 1218（均为 150svh） | M-1 | TL-00 TL-01 M-1 IMG-01 MOD-01 | 本页 |
| SEC-02 | Sidekick | 8556 / 10557 / 8842 | M-1 | TL-02 M-1 M-2 MOD-02 | 本页 |
| SEC-03 | Agentic | 2735 / 2925 / 1888 | M-1 | TL-03 MOD-03 | 本页 |
| SEC-04 | Online | 5809 / 6548 / 5867 | M-1 | TL-04 M-2 M-3 MOD-04 | 本页 |
| SEC-05 | Retail | 8198 / 8967 / 8230 | M-1 | TL-05 MOD-05 | 本页 |
| SEC-06 | Marketing | 4130 / 3089 / 3699 | M-1 | TL-06 MOD-06 | 本页 |
| SEC-07 | Checkout | 2192 / 1729 / 2108 | M-1 | TL-07 MOD-07 | 本页 |
| SEC-08 | Operations | 2862 / 3576 / 3854 | M-1 | TL-08 MOD-08 | 本页 |
| SEC-09 | Shop | 2402 / 2429 / 2465 | M-1 | TL-09 MOD-09 | 本页 |
| SEC-10 | B2B | 2890 / 2340 / 3176 | M-1 | TL-10 MOD-10 | 本页 |
| SEC-11 | Finance | 2404 / 2841 / 3014 | M-1 | TL-11 MOD-11 | 本页 |
| SEC-12 | Shipping | 2220 / 1613 / 1989 | M-1 | TL-12 MOD-12 | 本页 |
| SEC-13 | Developer | 8381 / 9172 / 10626 | M-1 退后，浅底文档 | TL-13 | 本页 |

SEC-01 布局：
- 章节根节点 `height: 150svh`，并 `translateY(-100%)`【实测：375 的 class `safe-h-150-svh translate-y-[-100%]`】。文档里它仍占 150svh，下一章从 150svh 处开始。
- 舞台在视口内。其上居中一块线框。框内左对齐：TXT-01（3 行，框宽约 55% 的标题列；1440 实测标题盒 165×72，位于 x=570,y=238）、TXT-02（2 行短句）、12 行章节名加右侧罗马数字 I–XII。
- `≥940px` 时，离开 Hero 后这组文字落到左侧固定栏（宽 20%，最大 336px，z=100）。移动到左栏的起止进度见 U-8，默认用 Hero 进度 0.55→1，属性 `x` 从视口中心附近到 `12px`，`y` 从约 238px 到垂直居中。
- 768 与 375：不出现左栏。线框仍在视口中部，章节名单在框内。顶栏右侧是汉堡。

SEC-02 至 SEC-12 的重复结构：
- 左栏（仅 `≥940px`）保持 TXT-01 的缩小固定版与 CMP-02。当前章用 CMP-02 的 selected。
- 右栏顶上是章名，字体 TK-T-01，颜色在 dark 主题为 TK-C-02。1440 实测 “侧栏章名” 字号 193.684px、行高 174.316px、字距 -5.81px，单行。
- 章名下是若干故事块。每块：一句标题（TK-T-02 或 32–54px 档）、2 至 4 行正文、一个文字按钮。媒体在文字右侧或下方，种类由 `mediaKind` 决定，占右栏宽的大约 70%（1440 上曾读到一块 1140×648 的绝对定位画布）。
- 故事块数量按内容文件，不在 CSS 里写死。验收时每章至少 1 个故事块，Sidekick、Online、Retail、Developer 至少 3 个，以凑满实测高度的 ±8%。

SEC-13：
- 主题切到 light【实测：scrollY 52000 时三个 data 属性都是 light】。
- 双列功能表：左标题（粗体，约 2 行）+ 右一句说明。1440 两列，768 两列，375 一列。行间只用间距，无卡片底。条数放进 `winter.json`，默认 16 对，使本章高度落在实测像素 ±8%。

文案槽位（导航、按钮、标签无行末标点）：

| 槽位 | 角色 | 字数与行数 | 语气 |
|---|---|---|---|
| TXT-01 | Hero 标题 | 3 行，每行 3–12 个字母，合计约 22 字符 | 展览名 |
| TXT-02 | Hero 副题 | 2 行，每行不超过 28 字符 | 平静陈述 |
| TXT-03 | 顶栏季名 | 2 行，品牌词 + 季节词 | 短标签 |
| TXT-04 | Editions | 8 字母，1 行 | 菜单名 |
| TXT-05 | Search | 6 字母 | 按钮 |
| TXT-06 | 右侧文本链接 | 11 字符以内 | 文本链接 |
| TXT-07 | 主按钮 | 3 个词，约 14 字符 | 行动 |
| TXT-08 至 TXT-19 | 12 个章名 | 字符量级依次为 8、7、6、6、9、8、10、8、3、7、8、9，各允许 ±2 | 产品领域名 |
| TXT-20 起 | 每章 1 条副题 + 每故事 1 标题（≤8 词）+ 1 段（≤28 词）+ 1 个按钮（≤3 词） | 行末规则按角色 | 说明，不夸张口号堆叠 |
| TXT-90 | 版权 | 1 行，含年份与公司占位 | 法律 |
| TXT-91 / TXT-92 | 条款 / 隐私 | 各 2–3 词 | 法律 |

PAGE-L1-02（轻）：
- 视口高 900，文档高 900【实测】。浅灰空间，两层白色搁板，上层 5 张封面。顶栏仍在。正文有键盘说明：Tab 在打开与关闭之间移动，Space 翻转，Esc 退出【实测：innerText】。1 个 canvas，上下文见 U-2。
- 封面从左到右对应 PAGE-L1-03、一季“Everywhere”、PAGE-L1-01、一季“Horizons”、U-7。封面图用 IMG-18 至 IMG-22，不要在图里画可读句子；封面标题用 HTML 叠在图下或图侧，字号 18px，TK-T-03。

PAGE-L1-03（轻）：
- 文档高 46591px，`html` 带 `lenis`，canvas 7 个【实测】。首屏是蓝底：左侧竖排大字，中间一列编号目录，右侧是节点连线网络。目录标签 11 个，与 Winter 的 12 章不同。不把这页做成 Winter 的换皮。连线网络保持 canvas 绘制（M-5）。

## 5. 组件、状态与交互规格

### CMP-01 药丸按钮
- 出现：SHELL-01，三端都在。1440 实测 111×34，padding `0 14px`，圆角 TK-R-01，字 TK-T-04，底 TK-C-01，字 TK-C-00。点击区域等于视觉盒，高 34px。
- 链接指向注册，本基准只保留链接，不提交表单。

| 状态 | 进入 | 视觉 | 时长 | 退出 | 证据 |
|---|---|---|---|---|---|
| default | 初始 | 底 TK-C-01，字 TK-C-00，transform none | — | — | 实测 |
| hover | `@media (hover:hover)` 指针进入 | 底变为 TK-C-07，transform 仍为 none | TK-M-03 | 指针离开 | 实测 hover |
| focus-visible | Tab | 2px 实线 TK-C-01，offset 2px | 0 | blur | 建议 |
| active | 按下 | 底 TK-C-07，无位移 | TK-M-03 | 松开 | 建议，未单独采样 |
| selected / expanded / disabled / loading / error | — | 不适用 | — | — | 无此状态 |

- 键盘：Enter 跟随链接。ARIA：链接名等于 TXT-07。触屏：无 hover，按下用 active。
- 无按钮上浮，无图标位移。

### CMP-02 章节点
- 出现：SEC-01 线框内，以及 `≥940px` 的左栏。链接 `href` 为 `/editions/winter2026#<id>`。点击走 PT-01。
- 字 TK-T-03。暗主题字 TK-C-01；浅主题字 TK-C-05，选中项字 TK-C-03。
- selected：`sidebar-link-active`。下划线用伪元素 `clip-path: inset(0)` 从右侧裁切展开，颜色在浅主题是 TK-C-03 方向的 1px 渐变【实测：CSS `linear-gradient(270deg,#000 1px,#0000 1px)` 写在浅主题规则里】。无 `translateY`。
- hover：只改颜色到当前主题的主字，100ms。不移动字，不移动罗马数字。
- 键盘：Tab 进入，Enter 触发 PT-01。ARIA：`aria-current="true"` 标在选中章。触屏：点按即跳，无 hover。
- 最小视觉行高约 18px 字 + `py-2`。命中区至少垫到 44px 高，视觉字号不变【建议：原 py-2 未单独量到 44】。

### CMP-03 Editions 按钮与对话框
- 按钮 89×34 @1440，padding `5px 8px`，字 TK-T-04，背景透明，gap 5px。`aria-expanded`，`aria-controls` 指向对话框。
- hover / focus-visible / active：只改字色或 4px 底的 8% 白（暗主题）或 8% 的 TK-C-03（浅主题）。无位移。图标若有 chevron，只改 `color`，300ms，不旋转【原 class 只写了 `transition-colors`】。
- expanded：对话框 opacity 0→1，TK-M-03。链接逐条无 stagger（未读到 stagger 数值）。Esc 关闭。打开时焦点到第一项。
- loading / error / disabled：不适用。

### CMP-04 搜索
- 按钮文案 TXT-05。点击后 `role=dialog` 且出现 `input`【实测】。
- 对话框：全宽顶栏下 56px 的输入条，字 16px，底 TK-C-02，字 TK-C-03。placeholder 用“Search”无句号。
- Esc 关闭并把焦点还回按钮。空结果：一行“无结果”，不隐藏输入。
- error：不适用。loading：输入右侧 16px 圆圈旋转 1 圈/秒，只用在请求未返回时；本基准无后端，输入后 150ms 在本地 JSON 里过滤章名。

### CMP-05 方形图标按钮
- 54×54px，圆角 TK-R-05，`backdrop-filter: blur(8px)`。图标用 Lucide，16px，描边 1.5。
- hover：底 TK-C-02，图标字色 TK-C-03。无 `translate`、无 `scale`。
- 样式表里有动画名 `pushOutPopIn`，但同一 CSS 没有对应 `@keyframes`【实测】。不实现这个名字。图标保持原位。
- focus-visible：2px TK-C-01 外环。active：底色同 hover。其余状态不适用。

### CMP-06 故事按钮
- 文字按钮，高至少 32px，带 16px 图标（Lucide `arrow-up-right`）。
- hover：字色与图标颜色 300ms 交到 TK-C-10 或主题主色。图标不移动。若某处原实现让图标弹出，标【原站效果：类名引用了缺失关键帧的位移动画】，替代用 R2：只过渡 `color` 300ms `cubic-bezier(.4,0,.2,1)`。
- 外链不在本站路由内打开取证页。`target` 按内容字段，默认 `_self` 只用于站内 hash。

### CMP-07 汉堡
- 仅 `<940px`。44×44 命中，图标 Lucide `menu` 20px。
- expanded：全屏层，底 `rgba(0,0,0,0.92)`，链到 12 章 + Editions 三项 + Search。层 opacity 300ms。Esc 关闭。
- 打开时长的原曲线未逐帧采样，标【未知：U-9】，默认上表。

### CMP-08 专辑封面
- 仅 PAGE-L1-02。约正方形，搁板上对齐。hover：不上升。用 R2，封面内阴影从 0 到 `0 8px 24px rgba(0,0,0,0.18)`，200ms。
- 键盘：焦点环 2px。Space 在“打开详情 / 关闭”之间切换，不离开页【实测：页面文字说明】。点击封面走 PT-02。
- 选中态是“详情打开”：封面旁出现一段 ≤40 词的 TXT，位置在封面下方 16px。

## 6. 动画与滚动时间线

### 6.1 加载

冷启动 PAGE-L1-01，`prefers-reduced-motion: no-preference`：

| 序 | t 起点 | 元素 | from → to | 时长 | 缓动 | stagger | 证据 |
|---|---|---|---|---|---|---|---|
| 1 | 0 | SHELL-06 | opacity 0 → 1 | 300ms | ease | 无 | class duration-300 |
| 2 | 100ms | M-1 Hero `sequence.position` | 0 → 1 | 5000ms | easeOutCubic | 无 | bundle；仅 hash 为空或 `#hero` 且 scrollY≤100 |
| 3 | 0 | 顶栏字标，且视口 `≥940px` | `translateY(-100%)`、opacity 0 → 0、1 | 1000ms | TK-M-01 | 无 | CSS |

- 无数字进度条。可交互：舞台 opacity 到达 1 之后，约资源完成时。字体 `swap`，允许替换瞬间的宽度变化，不锁死不可见字体。
- 软导航进入：本次没有成功的客户端换页，不单列第二张表。整页再进入与冷启动相同。
- reduce：跳过第 2 行，`sequence.position` 直接等于进度公式的结果。第 3 行由 `motion-safe` 关掉【实测：class 带 `motion-safe`】。舞台仍创建【实测：reduce 下 canvas 仍在】。

### 6.2 页内时间线

共享进度，所有 TL-01 至 TL-13 都用它。`vh` 为 `window.innerHeight`（bundle 在首帧记下，resize 且宽度变化时更新）【实测】。`H` 为该章 `getBoundingClientRect().height`。`top` 为该章之前各章高度之和。`early` 为 0 或 0.2。

```text
windowStart = top - vh - early * vh
span = H + vh + early * vh
progress = clamp((scrollY - windowStart) / span, 0, 1)
Q = (H + vh) / vh
sequence.position = max(0, progress * Q + introOffset)
```

scrollY = 0、Hero、vh = 900、H = 1350、early = 0 时：progress = 0.4，Q = 2.5，无 intro 时 position = 1。intro 把附加偏移从 -1 收到 0，于是 position 从 0 走到 1。

下一章在 progress>0 时同时存在，CrossFade 的 `uProgress` 用下一章的 progress【实测：bundle 在相邻章上算 next.progress】。精确的 `transitionProgress` 与 `heroHeight` 比值还有一段未逐行还原，见 U-10。默认：`uProgress = next.progress`。

TL-00「舞台入场」PAGE-L1-01/SEC-01
- trigger: `.canvas-wrapper`；start: 加载完成；end: 无；pin: 否；scrub: 否；snap: 无
- 0–300ms：opacity 0→1
- 反向：不倒放。快滚：与滚动无关。打断：无

TL-01「Hero」PAGE-L1-01/SEC-01
- trigger: `[data-section-id=hero]`；start: `top - 100vh`；end: `top + H`；pin: 否（舞台 sticky）；scrub: 直接绑定 scrollY；snap: 无
- 0.00–1.00：M-1 Hero 表 `sequence.position` 按公式
- 进度 0 对应相机 z = -18.57；进度映射到 position 1 时 z = 6.45、fov = 25；position 1.8 时 y = 0.74、z = 10.34；position 2.6 时 fov = 22；position 2.667 时 z = -2.29、target z = -7.06
- 这些是 Theatre 贝塞尔关键帧的端点【实测：HeroScene state JSON】。中间值沿关键帧手柄，不改成线性。
- 反向：position 随 scrollY 下降。快滚：公式即时重算，不跳章。打断：停下即停在当前 position。resize：重测 H 与 vh，重算 Q

TL-02 至 TL-13
- 每章一张表，trigger 为对应 `[data-section-id]`，start / end / pin / scrub / snap 与 TL-01 相同。
- 0.00–1.00：该章 Theatre 表的 `sequence.position = max(0, progress * Q)`。intro 偏移只给 SEC-01。
- 从 SEC-04 起 early = 0.2，窗口提前 `0.2 * vh`。
- 反向、快滚、打断与 TL-01 相同。
- 各章相机与模型的中间关键帧未解码（U-1）。在解码前，章节切换仍必须看到模型与背景贴图更换，以及 M-1 的 CrossFade，不允许用透明度淡入 DIV 代替。

TL-14「主题」
- trigger: `scrollY`；无 pin；无 scrub 秒数
- 已测样本 @1440：y=0 三者 dark；y=2500 仅 sidebar light；y=8000 三者 light；y=16000、28000、40000 三者 dark；y=52000 三者 light
- 实施时每章在内容文件里带 `theme: dark|light`，当该章 progress≥0.5 且为 active 时写入三个 data 属性。上表是验收点，不是插值。

### 6.3 核心机制合同

机制 M-1「常驻季刊舞台」
- 可见效果：视口里是一幅会随滚动推近、转场时以不规则纸边撕开的立体场景；人物、器物、室内与硬件是模型，不是平移的背景图。
- 页面：PAGE-L1-01 全部 SEC。SHELL-06。
- DOM：`.canvas-wrapper` 为 sticky、顶 0、高 100vh、负外边距 `-100lvh`。canvas `position: static`，铺满容器，DPR 1 时缓冲等于 CSS 像素。
- 渲染接口：webgl2【实测：getContext 探针，attrs `alpha: true` 曾出现在创建参数，R3F 调用为 `alpha: false, antialias: false, powerPreference: high-performance`。以 R3F 参数为准：不透明画布、无抗锯齿、要深度、不要模板】。
- 场景库：three r181【实测：`window.__THREE__` 与 bundle `REVISION`】；`@react-three/fiber`【实测：`rendererPackageName`】版本字面量未读到（U-4）；`postprocessing` 6.39.1【实测：bundle 注释】；Theatre 状态 JSON，库版本字面量未读到（U-4）。
- 场景构成：
  - 相机：透视。默认 fov 30、near 0.1、far 1000、位置 `[0,0,4]`、目标 `[0,0,1]`【实测：函数默认值】。Hero 被 Theatre 覆盖：fov 关键帧 25→22，位置与目标见 TL-01。平移极限 ±0.05 rad，俯仰极限 ±0.02 rad。
  - 几何：每章一个 glTF 组（MOD-01 至 MOD-12），外加一个缩放 20 的远景片、500 个粒子、Hero 上蝴蝶数量字段为 6 但 `enabled: false`。
  - 材质：glTF 标准材质；可见性用自定义片元 discard；转场用全屏 Shader。环境贴图 `studio_small_09_1k.pmrem.ktx2`，强度默认 1。
  - 灯光：两点光在代码里默认 TK-C-GL-03 与 TK-C-GL-04，Hero static 强度 0。主光照来自 PMREM，不另加方向光把画面照平。
  - 背景与雾：清屏色 TK-C-00。无雾参数被读到。罩色 TK-C-GL-01。
  - 后处理：两个 RGBA 渲染目标。Bloom 默认阈值 0.9、平滑 0.025、半径 0.85、强度 1【实测：store 初值】。Hero 表上 Bloom 强度关键帧在 position 1.767 为 4 与 3.5，到 2.23–2.43 收到 1 与 0.2。然后全屏 CrossFade。
- 着色器要点：
  - 网格 discard：`uVisibility`、`uLoadingVisibility`、`uTime`、`uMudNormal`。片元里对世界坐标做 fbm，用泥法线偏移，`smoothstep` 后低于阈值则 `discard`，边缘约 0.02 宽，边缘颜色与 `rgb * 8` 混合。
  - CrossFade uniform：`tCurrent`、`tNext`、`tMudNormal`、`tNoise`、`uProgress`、`uAspect`、`uTime`、`uResolution`、`uMouse`、`uIsHero`、`uIsFallback`、`uProjectionView`、`uFadeCenterPoint`、`uDarken`。Hero 的遮罩中心是场景中心向 `uMouse` 混合 0.1。颜色类量用 TK-C-GL-01。
- 输入驱动：scroll 进度（TL-01 至 TL-13）；指针（归一化，每帧 0.15 走向目标，再写成 `[1-x, 1-y]`）；时间（`uTime` 用时钟秒）；无路由驱动。
- 输入映射：progress 0–1 线性乘 Q 得 Theatre 时间。Hero 在时间 0–1 把相机 z 从 -18.57 送到 6.45。指针只影响 0.1 权重的遮罩中心和 ±0.05 / ±0.02 rad 的相机。
- 跨页：章与章之间持久。离开 PAGE-L1-01 的文档导航会新建上下文【实测：整页进入 /editions 后是另一个文档】。不在路由切换时插值相机。
- 资源：MOD 与 IMG 重新制作。原页用过的格式是 glb（Draco 1.5.6 wasm）、ktx2（basis，转码器请求路径写着 three 0.172.0 的 examples，而渲染器是 r181）、webp 法线。面数未读到（U-6）。
- 原站性能做法（只记录）：`dpr = max(1, min(devicePixelRatio, 2, cap/width, cap/height))`，cap 在 low/medium/high 为 1280/1920/3840。DPR 2、1440×900 的缓冲是 2880×1800，所以当次 quality 走 high 分支【实测】。低质量时帧间隔用 1/30，否则 1/60【实测：bundle】。`frameloop: "always"`。
- 降级：只有 `getContext('webgl2')` 抛错时，舞台容器改显示 IMG-01 至 IMG-13 的静态帧，文档与链接仍可滚动。reduce 不停掉舞台，只停 TL-00 的第 2 行和粒子的自动闪烁。
- 证据：探针上下文、bundle 函数 `nv`、`dpr:u`、Theatre JSON、网络中的 glb 与 ktx2、computed 画布尺寸。

机制 M-2「Rive 界面」
- 可见效果：章节里的产品界面会按状态机切换，而不是一张长图在滚动。
- 页面：SEC-02、SEC-04 以及其他 `mediaKind = rive` 的块。
- DOM：每个界面一块 canvas，可与文字叠放。运行时还会建几个 300×150 的 webgl2 与 2d 画布【实测：探针栈在 `rive-*.js` 的 `makeRenderer`】。
- 渲染接口：webgl2【实测】。失败时该运行时改 2d【实测：同一函数后续 `getContext('2d')`】。
- 场景库：`@rive-app/webgl2` 2.37.2，wasm 从 unpkg 加载【实测：bundle 内 package 字符串】。
- 场景构成：矢量状态机，无 three 相机。输入是状态机触发器 `showCanvas` / `hideCanvas` 与 IntersectionObserver（rootMargin 30%）【实测】。
- 着色器：不手写，用该运行时。
- 输入驱动：进入视口后播放；离开视口隐藏。滚动不直接 scrub 矢量时间，除非该 `.riv` 自己有时间输入。原文件的输入名除 `showCanvas` 与 `hideCanvas` 外未逐个导出（U-11）。
- 跨页：每块独立，离开章节可销毁。
- 资源：新建 `.riv`。每个状态至少 2 个，海报用同场景的第一帧 IMG，只在 wasm 失败时显示。
- 降级：wasm 失败显示该块 IMG 海报。主路径保持 WebGL2 状态机。
- 证据：探针栈、package 版本、`.riv` 网络请求。

机制 M-3「二维连线」
- 可见效果：一块界面上有细黑线连着端点，线随时间轻微移动。
- 页面：PAGE-L1-01/SEC-04 附近。1440 上一块 canvas CSS 1140×648，`position: absolute`，`pointer-events: none`，z-index 0【实测】。375 为 375×285，768 为 768×583。
- 渲染接口：2d【推断：尺寸与 `data-rollout-canvas` 的 2d 描线代码一致；该 DOM 节点在探针 id 上曾为空，因为是后创建】。
- 场景库：无。原生 2d。
- 构成：线宽 0.3，线色 TK-C-00，线透明度 0.51，端点 TK-C-12 透明度 0.29，粒子速度 0.01–0.05【实测：bundle 常量】。
- 输入：时间。`prefers-reduced-motion` 时这一层不启动【实测：该组件把 reduce 当作关闭条件】。
- 跨页：随章节卸载。
- 资源：无贴图。
- 降级：reduce 或无 2d 时不画这层，旁边的 HTML 说明保留。这不是 M-1 的替代品。

机制 M-4「探测画布」
- 可见效果：无。`detect-gpu` 5.0.70 会短暂创建 webgl 上下文【实测：探针栈】。
- 不放入画面，不保留节点。

机制 M-5「专辑与另一季的画布」
- PAGE-L1-02：1 个 canvas，上下文【未知：U-2】。可见的是搁板与封面。默认用单独的 WebGL2 透视相机看两层板，fov 35，不复用 M-1 的 Theatre。
- PAGE-L1-03：7 个 canvas，上下文【未知：U-2】。可见的是节点网络。默认用 Canvas2D 或 WebGL2 画线和点，滚动改变相机或节点位移。禁止用一张网络海报代替这 7 个 canvas 里承担网络的那一块。

离屏 2d 画布（624、853×480、1222×576 等）只负责把 webm 帧送进 M-1 的纹理【实测：调用栈经过 Butterflies 与 Background】。不要把它们显示出来。

### 6.4 平滑滚动

- 库：Lenis 1.3.23【实测：`var fn="1.3.23"` 与 `window.lenis.version`】。`html` class 含 `lenis`。
- 构造：`duration: 1`，`smoothWheel: true`，`wheelMultiplier: 1`，`orientation: "vertical"`，`syncTouch` 默认 false，easing `t => Math.min(1, 1.001 - Math.pow(2, -10 * t))`。
- 桌面在最多 2 秒或 10 次 wheel 后：若频率 >50 次/秒，`duration` 改为 0.15，否则改为 0.85【实测：函数 `so`】。触屏不跑这段，duration 保持 1。
- `history.scrollRestoration = "manual"`【实测】。
- 锚点：构造参数 `anchors` 默认关。章节点用自己的 `scrollTo`，duration 1（若调用方要求立即则为 0），easing 与上面相同【实测】。
- 不使用 GSAP、ScrollTrigger、Locomotive。

### 6.5 reduce

- 匹配 `prefers-reduced-motion: reduce` 时：取消 Hero intro（position 直接用公式）；不播 `nav-item-in`；不启动 M-3。
- M-1 画布仍创建并跟随滚动【实测：reduce 下首屏 canvas 数为 2，scrollY 4000 时为 4】。
- M-2 若无法静止在第一帧，则停在进入视口时的第一帧，不再循环。
- PT-01 改为 `immediate: true`。PT-02 仍是文档跳转。

### 6.6 反向、快滚、打断

- 反向：wheel 向上，scrollY 减少，Theatre 时间按公式下降。一次 `mouse.wheel(0,-2400)` 后约 700ms，scrollY 减少 2400【实测 @1440，起点 52000】。
- 快滚：连续 5 次 PageDown 后 scrollY = 4050【实测】。等于 5×810，810 是 900 的 0.9。中间帧仍按当时的 scrollY 写 position，不丢章，不 snap。
- 打断：滚动中再滚，Lenis 更新目标。停下就停。resize 时重测高度。未做“停 2 秒再改宽度”的像素对比，按 bundle 的 resize 监听实施。
- Home 把 scrollY 拉回顶部附近（随后 PageDown 从低位开始）。End 未单独采样。

### 6.7 跨页转场

```text
PT-01「章 hash」PAGE-L1-01/CMP-02 → 同页章节
  路由模式：同一文档，hash 变化。库：Lenis 1.3.23
  机制：滚动到 [data-section-id]
  阶段      t 起点 ms  目标        属性 from → to     时长 ms  ease
  out       0         当前 scrollY  scrollY → 章节累计顶 + 10   1000  或 0（立即）   min(1, 1.001-2^(-10t))
  swap      无 DOM 替换
  in        滚动过程中  M-1         sequence.position 按公式
  持久舞台：不重建，不另做相机插值
  生命周期：不销毁监听。hash 写入且 preventScrollReset
  返回：浏览器后退走 PT-03
  打断：新的 scrollTo 覆盖目标
  证据：点击 Sidekick 后 URL 变为 .../winter2026#sidekick，scrollY=1360【实测】
```

```text
PT-02「进入另一文档」PAGE-L1-01 → PAGE-L1-02 或季刊页
  路由模式：本次 page.goto 是整页加载，__routeMarker 不保留【实测】。菜单关闭时的 JS click 没有离开文档【实测】。是否存在 Remix 软导航：未知 U-3
  机制：文档导航。不添加未观察到的 WebGL 页面遮罩
  阶段      t 起点  目标     属性          时长
  out       0      旧文档    无已测过渡    —
  swap      加载完成 新文档   整页替换
  in        swap 后 新页舞台  按该页自己的加载表
  持久舞台：不跨文档保留
  生命周期：新文档重新创建 Lenis 与画布
  返回：PT-03
  打断：加载中再点链接，由浏览器处理，未测
  证据：goto /editions 后 title 变为 Shopify Editions，scrollHeight 900
```

```text
PT-03「后退」
  路由模式：浏览器历史
  机制：恢复离开时的 scrollY。实测从 y=4050 进入 /editions 再后退，URL 回到 winter2026#sidekick，scrollY 回到 4050，而不是 hash 对应的 1360
  阶段：无额外补间
  持久舞台：新文档内按 scrollY 重算 M-1，不播放 intro（scrollY>100 时 intro 被跳过）
  打断：未测
  证据：goBack 之后的 location 与 scrollY
```

## 7. 响应式规则（1440 / 768 / 375）

- 断点：769px（48.0625rem）改变字号 clamp 与栅格间距；940px（58.75rem，class 名 global-lg）改变左栏 `position: fixed`、顶栏信息量、`nav-item-in`；1080px（67.5rem）还有一批 cqi 位移，不改变章节顺序。
- 1440：左栏固定，章名用 clamp 大字，舞台 1440×900。DPR 2 时缓冲 2880×1800。
- 768：无左固定栏的视觉（侧栏 DOM 仍 display block，主题属性在 y=3000 时 side 为 null）。顶栏高 60。Hero 1536。章名单在中部线框内。汉堡出现。舞台缓冲 768×1024。
- 375：顶栏高 60，字标宽 141、高 40。Hero 1218。线框内放标题、副题、12 章与罗马数字。人物被裁到左右边缘。舞台缓冲 375×812。M-3 画布变为 375×285。
- SHELL-01：1440 显示 Editions 与 Search；768 与 375 收到 CMP-07。
- PT-01：三端同一公式，vh 用各自 innerHeight。375 不因为触屏而改 Theatre 映射。Lenis `syncTouch` 保持 false，触屏用原生滚动，松手后的位置仍写入公式。
- M-1：移动端不降低模型、不关 Bloom、不换 CSS 旋转。dpr 公式已含上限 2。`innerWidth<=768` 时 overlay 用 `mobilePosition` 这一 Theatre 数值【实测：bundle】，默认 -1，与桌面 position 相同，直到该章 JSON 另有值。
- 触屏：无 hover。章节点直接 PT-01。对话框全宽。

## 8. 素材与源码来源

### 8.1 视觉设定集与资产表

- 机位：Hero 开场相机在 z = -18.57 看向更远的 z = -21.8，随后推到 z = 6.45。俯仰接近 0，滚转约 0.27 rad 再回正。
- 焦段：以 fov 25° 为 Hero 的主焦段，推近后 22°。景深浅，背景树冠可软，前景器物硬。
- 主光：画面左上，软，色温 5200K。补光弱，右侧 6500K，强度约主光的 30%。轮廓光几乎没有。环境是 PMREM，不是一盏顶灯。
- 环境色：远景天空接近 `#8e9a7b` 到 `#d7c7a2` 的灰绿与暖云；UI 纸色 TK-C-02；暗场 TK-C-00。
- 材质：油画面料、哑光陶、少量亮漆金属（滑板轮）、软布。粗糙度中高。不要镜面塑料。
- 画风：写实油画与实物混在同一空间，颗粒轻，对比中等。
- 留白：Hero 中部留给线框文字，人物分居左右，脚下留滑板。

| 资产 | 页面 | 形态 | 跨页 | z | 运动 | 尺寸 | 透明 | 状态 |
|---|---|---|---|---|---|---|---|---|
| MOD-01–12 | SEC-01–12 | 实时模型 | 否 | 舞台内 | TL 对应章 | 视口内 | 否 | 重新建模 |
| IMG-01–13 | 各章 | 海报帧 | 否 | 仅降级 | 无 | 1440×900 / 768×1024 / 375×812 | 否 | 需生成 |
| IMG-14 | M-1 法线 | 平铺法线 | 全章 | 着色器 | 无 | 1024×1024 | 否 | 需生成或程序化 |
| IMG-15 | 粒子不可用 | 不单独出图 | — | — | — | — | — | 程序化点 |
| IMG-18–22 | PAGE-L1-02 | 封面 | 链到各季 | 搁板上 | 无上升 | 约 1:1 | 否 | 需生成 |
| IMG-23 | PAGE-L1-02 | 搁板环境 | 否 | 背景 | 无 | 1440×900 | 否 | 需生成 |

### 8.2 生图提示词

IMG-01
- 页面：PAGE-L1-01/SEC-01 降级帧
- 用途：WebGL 不可用时的全屏静帧
- 形态：完整环境图
- 运动：无
- 显示尺寸：1440×900 / 768×1024 / 375×812，导出 2x
- 工具参数：size=1440x900；transparent_background=false；output_format=png；quality=high；n=1
- 提示词：
一幅横构图的油画场景，左右各有一个悬浮的穿古典长袍的人物，左侧浅色布料、手持素色杯子，右侧锈红色布料、手持素色纸袋，下方一块无文字滑板，背景是树林与云。中部留出大约 480×640 的空区给界面线框。俯仰接近 0 度，水平视角约 25 度。主光从左上软照，色温 5200K，补光很弱。背景色接近 #8e9a7b 与 #d7c7a2。写实油画，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
- 后处理：裁成 16:10。无字、无商标。

IMG-14
- 用途：M-1 的泥边法线
- 形态：平铺法线
- 工具参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
- 提示词：
一张无缝的灰蓝法线贴图，只表现纸纤维被撕开时的细小波浪，没有物体剪影，没有字。光照信息编码在常见法线色里，基色接近中性。正视，无景深。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
- 后处理：确认可平铺。

IMG-02 至 IMG-13 每张都是完整环境海报，参数相同：size=1440x900；transparent_background=false；output_format=png；quality=high；n=1。左侧留白给文字。俯仰 10 度，视角 25 度。主光左上，软，5200K。写实，轻颗粒。无字、无商标、无人像写真。

IMG-02 提示词：
店面屏幕与一排无品牌商品漂在灰绿空间中，屏幕里只有色块没有字母。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-03 提示词：
一本打开的厚书和几件小道具悬浮在暖灰空间，书页无字。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-04 提示词：
抽象的日程卡片和窗口框悬浮，卡片上没有字母。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-05 提示词：
黑色哑光电器件漂在绘有花卉穹顶的空间里，硬件分块清楚，中部偏右，左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。环境偏暖褐。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-06 提示词：
一堵由无字色块卡片组成的墙，卡片略微前后错开。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-07 提示词：
一座简洁结账柜台，台面空着，没有字母和标志。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-08 提示词：
仓库货架与一枚古典地球仪同在一个空间，货架上是无标签的箱子。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-09 提示词：
一只无标志的手机和几张空白小票悬浮。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-10 提示词：
几个批发货箱堆在中性空间，箱面空白。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-11 提示词：
一本账册和几枚无币文的硬币放在深色桌面。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-12 提示词：
一辆简化的厢式货车和一把大钥匙，车身没有字母。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-13 提示词：
一张深色工作台，上面只有无字的屏幕光和线缆。左侧留白。俯仰 10 度，视角 25 度。主光左上 5200K，软。写实，轻颗粒。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。

IMG-18 参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
提示词：
正方形封面，深蓝底上散落细小星点，没有字母。正视，平光，色温 5200K。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-19 参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
提示词：
正方形封面，雾中的树林，没有字母。正视，主光左上 5200K，软。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-20 参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
提示词：
正方形封面，云层中两只绘画风格的手彼此指向，没有字母，没有可辨认的人脸。正视，主光左上 5200K，软。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-21 参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
提示词：
正方形封面，紫粉色地平线与夜空，没有字母。正视，主光左上 5200K，软。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-22 参数：size=1024x1024；transparent_background=false；output_format=png；quality=high；n=1
提示词：
正方形封面，一台老电视机放在纸页上，屏幕里是色块而不是字母。正视，主光左上 5200K，软。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。
IMG-23
- 参数：size=1440x900；transparent_background=false；output_format=png；quality=high；n=1
- 正文：浅灰房间，两层白色搁板，上层留五个空位，无封面、无字。软顶光 5000K。画面干净通透，材质完整自然，纹理平滑统一，主体清晰，避免过度锐化、色斑、噪点、碎纹、崩坏和畸变。

### 8.3 字体、图标、三维

- 字体见 TK-T。商业字体许可未知，用列出的 OFL 替代。
- 图标只使用 Lucide，描边图标 1.5、16 或 20px。禁止手写 UI 图标 SVG。立体物不是图标。
- 三维：按 MOD 分章重建。glTF。纹理可 ktx2，没有编码器时用 PNG，但材质参数不变。Draco 可选。不内嵌取证 URL。
- 环境：程序化生成一张 1k 的室内 HDR，再转 PMREM，强度 1。
- 视频：原页有 webm 与 mp4。实施用无声 webm，循环，作为模型上的贴图。源片未取得版权，标【未知：U-12】，用 4 秒抽象界面录屏替代，分辨率 1280×720。

### 8.4 组件书签

- 书签清单里没有 Theatre 加滚动舞台的可复用场景。状态：未取得。不把液态金属、光束、思考球当作 M-1。
- shadcn/ui：MIT，已取得源码样本，但本页按钮不使用它的默认皮肤。
- 运行时依赖的许可：three、R3F、postprocessing、Lenis、Theatre、Rive 的 LICENSE 文件本次没有打开，状态一律许可未知。实施前打开各仓库 LICENSE 再锁定版本。

## 9. 技术栈与实现约束

五层：

| 层 | 结论 | 版本 | 页面 | 证据 |
|---|---|---|---|---|
| ① | Remix 风格路由模块，React | fiber 已存在；React 字面版本未读到 | 全部已打开页 | `__remixContext`、路由文件名、`__reactFiber` |
| ② | Tailwind | 4.2.2 | 全部 | CSS 文件头 |
| ③ | Lenis；自写进度；Theatre 时间 | Lenis 1.3.23；Theatre 版本未知 | PAGE-L1-01，Fall 也有 lenis class | bundle 与 class |
| ④ | WebGL2，three，R3F，postprocessing，Rive | three 181；postprocessing 6.39.1；Rive 2.37.2；R3F 版本未知 | PAGE-L1-01 | 探针与字符串 |
| ⑤ | glb、ktx2、riv、webm、mp4、woff2、webp | Draco 1.5.6 | PAGE-L1-01 | 网络 |

本次实现选型【建议】：
- Vite + React，两条路由加上 404。不用 Oxygen。理由：画面由客户端舞台决定，服务器数据加载器没有被读到业务字段。
- 渲染保持 three r181、WebGL2、postprocessing 6.39.1、R3F（锁定与 r181 匹配的发行版，实施时核对）、Theatre（能设置 `sequence.position`）、Lenis 1.3.23、Rive webgl2 2.37.2。
- 样式用 Tailwind 4.2.2，只消费令牌。
- 不把 M-1 换成滚动视差图片，不把 PT-01 换成瞬间跳转。

依赖锁定：`three@0.181.0`、`postprocessing@6.39.1`、`lenis@1.3.23`、`@rive-app/webgl2@2.37.2`、`tailwindcss@4.2.2`。R3F 与 Theatre 版本在装包时写入 lockfile，并在研究记录外的实现说明里补上读到的版本号。

路由：
- `/editions/winter2026` → PAGE-L1-01
- `/editions` → PAGE-L1-02
- `/editions/fall2026` → PAGE-L1-03
- `/editions/spring2026`、`/editions/summer2025` → 登记页壳，只重复顶栏和一句“内容未取证”
- `*` → 404，顶栏仍在，无舞台

目录与装配：

```text
src/main.tsx
src/styles/tokens.css
src/tokens/tokens.json
src/tokens/tokens.gl.ts
src/shell/Header.tsx
src/shell/EditionsDialog.tsx
src/shell/SearchDialog.tsx
src/shell/Sidebar.tsx
src/shell/LegalRow.tsx
src/stage/PersistentStage.tsx
src/stage/crossfade.ts
src/stage/discard.ts
src/stage/progress.ts
src/stage/lenis.ts
src/stage/scenes/hero.ts
src/stage/scenes/sidekick.ts
src/stage/scenes/agentic.ts
src/stage/scenes/online.ts
src/stage/scenes/retail.ts
src/stage/scenes/marketing.ts
src/stage/scenes/checkout.ts
src/stage/scenes/operations.ts
src/stage/scenes/shop.ts
src/stage/scenes/b2b.ts
src/stage/scenes/finance.ts
src/stage/scenes/shipping.ts
src/stage/scenes/developer.ts
src/rive/RiveBlock.tsx
src/canvas2d/RolloutLines.tsx
src/pages/WinterPage.tsx
src/pages/EditionsIndexPage.tsx
src/pages/FallPage.tsx
src/pages/StubEditionPage.tsx
src/content/winter.json
src/content/editions-index.json
src/content/fall.json
```

装配顺序：字体 → tokens.css → Shell → Lenis → 进度监听 → 持久舞台 → 页面章节。没有 GSAP 注册步。转场包装器只包 PT-02 的文档切换，不包 M-1。

模块划分（文件级）：

| 模块 | 文件 | 依赖 | 耦合 |
|---|---|---|---|
| 主控 | main、shell、tokens、stage/PersistentStage、stage/crossfade、stage/progress、stage/lenis、全部 IMG | — | 由主控持有，章节只收进度 |
| Winter 页 | WinterPage.tsx、content/winter.json、scenes/* | 主控舞台与令牌 | 不创建第二个 renderer |
| 专辑 | EditionsIndexPage.tsx、content/editions-index.json | Shell、令牌 | 自己的一个 canvas，不挂 M-1 |
| Fall | FallPage.tsx、content/fall.json | Shell | 轻页面，自己的网络 canvas |
| 登记 | StubEditionPage.tsx | Shell | 无舞台 |

令牌契约：只从 `tokens.css` 与 `tokens.gl.ts` 读颜色和时长。章节文件不得出现 `#` 颜色或裸毫秒。

检查点：
- CP0：路由可打开，三端无横向滚动，令牌生效。
- CP1：IMG 有真实像素，无法线白边；MOD 能进场景。
- CP2：13 章高度与提示词 §7 的表相差不超过 8%，字号符合令牌。
- CP3：canvas 上下文是 webgl2；scrollY 0 在 intro 结束后 Hero position 约为 1；撕边发生在章与章之间。
- CP4：TL-00 至 TL-14 与 CMP 状态逐条可点。
- CP5：PT-01 改 hash 且滚动；PT-03 恢复离开时的 scrollY；舞台节点在章之间不增加。
- CP6：提示词 §11 通过。不以帧率或包体删材质。

## 10. 容易做错的地方与禁止事项

- 把 M-1 做成背景图上下移动。正确：WebGL2 相机 z 在 Hero 从 -18.57 到 6.45，章与章用双渲染目标 CrossFade。
- 用 CSS `clip-path` 假装纸边。正确：片元 discard 加泥法线，边缘混合 `rgb * 8`，宽度约 0.02。
- 按钮 hover 使用 `translateY`。正确：CMP-01 只把背景从 `#ffffff` 改为 `#f4f4f4`。
- 图标 hover 旋转或弹出。正确：只改颜色；忽略没有关键帧的 `pushOutPopIn`。
- 用 ScrollTrigger pin 重写进度。正确：sticky 舞台加提示词 §6.2 的公式。
- 每章 `new WebGLRenderer`。正确：一个 renderer，切换 Theatre 表与模型可见性。
- 路由回来总是滚到 0。正确：PT-03 恢复离开时的 scrollY。
- 手写 SVG 图标。正确：只从 Lucide 引入。
- 在章节组件写 `#292919` 或 `5000`。正确：令牌。
- 透明海报带白边或棋盘格。正确：降级图是不透明环境图；本项目没有要求透明人物 PNG。
- 导航文案行末加句号。正确：TXT-04 至 TXT-08 一类无行末标点。
- reduce 时拆掉 canvas。正确：保留 M-1，只关 intro、导航入场和 M-3。
- 把 Fall 页画成 Winter 的人物场景。正确：Fall 是蓝底网络，目录不同。

## 11. 视觉验收清单

| 检查项 | 页面 | 视口 | 方法 | 通过标准 |
|---|---|---|---|---|
| 主 canvas 上下文 | PAGE-L1-01 | 1440 | getContext 探针 | 类型为 webgl2 |
| 缓冲 | PAGE-L1-01 | 1440 DPR 2 | canvas.width | 2880×1800 |
| intro | PAGE-L1-01 | 1440 | 停在 scrollY 0 约 5s | 相机从远位推到 z 约 6.45 的构图，且只发生一次 |
| 章高 | PAGE-L1-01 | 三端 | 读 data-section 高度 | 与提示词 §4.2 表相差 ≤8% |
| 顶栏钉住 | PAGE-L1-01 | 1440 | scrollY 52000 | 顶栏视口 y 为 0 |
| 主题 | PAGE-L1-01 | 1440 | 读 data 属性 | y=0 为 dark，y=52000 为 light |
| hash | PAGE-L1-01 | 1440 | 点 Sidekick | URL 含 `#sidekick` 且 scrollY 接近该章起点 |
| 倒滚 | PAGE-L1-01 | 1440 | 向上滚 | position 下降，画面倒回 |
| PageDown | PAGE-L1-01 | 1440 | 连按 5 次 | 不出现空白舞台，scrollY 增加约 4050 |
| 药丸 hover | PAGE-L1-01 | 1440 | hover | transform 为 none，背景 `#f4f4f4` |
| reduce | PAGE-L1-01 | 1440 | 模拟 reduce | canvas 仍在，无 5 秒 intro |
| 专辑 | PAGE-L1-02 | 1440 | 打开 | 可见两层搁板与 5 个封面位，文档不出现纵向长滚动 |
| Fall | PAGE-L1-03 | 1440 | 打开首屏 | 可见网络连线 canvas，不是人物油画 |
| 后退 | 从专辑返回 | 1440 | 浏览器后退 | scrollY 等于离开前的值 |
| 无横向滚动 | 三页 | 三端 | 量 scrollWidth | 等于视口宽 |
| 控制台 | PAGE-L1-01 | 1440 | 听 error | 无新增异常。取证时原页有 unload 权限警告和 KTX2 尺寸警告，复刻版不应主动制造这两类 |
| 行末标点 | 全页 | 1440 | 读导航与按钮文本 | 无句号 |

## 12. 未确认信息及处理方式

| 编号 | 缺口 | 影响 | 默认处理 | 需要的材料 |
|---|---|---|---|---|
| U-1 | Hero 以外 11 章的 Theatre 关键帧未解码 | SEC-02–12 的相机曲线 | 先保证模型切换与 CrossFade；曲线用各章状态文件，解码前相机保持该章入点 | 各章 `*.theatre-project-state*.json` |
| U-2 | 专辑 canvas 与 Fall 的 7 个 canvas 未做上下文探针 | PAGE-L1-02、PAGE-L1-03 | 专辑用独立 WebGL2 搁板；Fall 的网络保持 canvas 绘制 | 对这两页重跑 getContext 探针 |
| U-3 | 菜单链接的软导航没有点成功 | PT-02 | 按文档导航实现，不加未测到的 View Transition 动画 | 打开菜单后真实点击的录屏，并在点击前设置路由标记 |
| U-4 | R3F 与 Theatre 的字面版本 | 依赖锁定 | 装与 three 0.181 匹配的 R3F；Theatre 选能写 `sequence.position` 的版本并写入 lockfile | 打包源码里的 version 常量 |
| U-5 | detect-gpu 把 useWebgl 设为 false 的分数 | 低端机 | 仅在 webgl2 创建失败时用海报 | 一次被判低端的日志 |
| U-6 | glTF 面数、节点名、内嵌相机参数 | MOD 精度 | 按可见轮廓重建，Hero 相机以已解码关键帧为准 | 模型检查器导出 |
| U-7 | 专辑第 5 张封面的 URL | PAGE-L1-02 | 封面可见，链接禁用 | 该节点的 href |
| U-8 | 标题从中部线框移到左栏的进度区间 | SEC-01 后半 | 用 progress 0.55→1 做 x/y 插值 | 慢滚时标题盒的 4 个采样点 |
| U-9 | 375 汉堡层的时长 | CMP-07 | opacity 300ms，无位移 | 打开菜单的录屏 |
| U-10 | `transitionProgress` 与 `heroHeight` 的最后一行公式 | CrossFade 手感 | `uProgress = next.progress` | 该函数剩余源码片段 |
| U-11 | 每个 `.riv` 的状态机输入名 | M-2 | 至少实现进入视口播放、离开停止 | 状态机输入列表 |
| U-12 | 原视频文件的许可与内容 | 贴图 | 4 秒无声抽象界面 webm | 可再分发的源片 |

登记页默认：
- PAGE-L1-04、PAGE-L1-05：顶栏 + 居中一句“这一季的长页尚未写入内容文件”，无 M-1。补上与 Fall 或 Winter 同级的取证后再换成对应舞台。
- 法律页：单栏文字，无舞台。
- 404：顶栏 + 一句无句号的短标题 + 回到 PAGE-L1-01 的文字按钮。
- 产品外链：不建本地副本。
````
