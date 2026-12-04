# 实现说明

这份文档记录 `dsh-rill-industrial-skin` 的内部契约，方便改皮肤时不必重新逆向宿主。

## 1. 加载链路

```
profiles/desktop/package.json
    ├─ dependencies["dsh-rill-industrial-skin"] = "link:<源码绝对路径>"   ← 决定「插件页是否算已安装」
    └─ dsh.profile.bundles 含 "dsh-rill-industrial-skin"                  ← 决定「加载不加载」
        │
        ├─ host 半边：package.json `dsh.bundle.patch` → cordis.patch.yml
        │     - insert: [{ id: dsh-rill-industrial-skin, name: dsh-rill-industrial-skin }]
        │     载入 lib/index.js（空实现，只声明身份 —— 皮肤全部逻辑在浏览器半边）
        │
        └─ browser 半边：package.json `dsh.client`
              { platform: "web", immediately: true }
              载入 lib/client.js，它调用 window.__ModuleLoader__.load({ id, factory })
```

### 1.1 为什么必须是 link 依赖

只把目录（junction / symlink / 解压）放进 `profiles/<profile>/node_modules` 并写进 `bundles`，插件**能加载、能跑**，但插件页面会把它归到「内置插件 / 全局插件」、标 `installed: false`，**没有卸载和更新按钮**。插件页判断"是否已安装"看的是 profile `package.json` 的 `dependencies`，`bundles` 只负责加载。

登记成 link 依赖即可（源码改动仍然即时生效，不需要重新安装）：

```bash
cd ~/.dsh/profiles/desktop
node "<DSH>/resources/app/runtime/primary-runtime/dependencies/pnpm/bin/pnpm.cjs" \
  add "link:/absolute/path/to/dsh-rill-industrial-skin" --config.minimum-release-age=0
```

登记后 `node_modules/dsh-rill-industrial-skin` 就是这个源码目录的 symlink，条目显示为 `"link:..."`。卸载走插件页或 `pnpm remove`，然后把 `bundles` 里的名字一起删掉——两处只删一处会留下"加载但无入口"或"已安装但不加载"的错位状态。

## 2. 槽位契约

| 槽 | 类型 | 归属包 | 本插件注册 | registrant / priority |
|---|---|---|---|---|
| `sidebar.brand.mark` | single | `@deepseek-ai/dsh-client-ui-sidebar` | `WhaleMark`（鲸鱼图标 + `DEEPSEEK HARNESS` 两行合体） | `dsh-rill-industrial-skin` / `-1` |
| `sidebar.brand.name` | single | 同上 | `BrandName`（占位，实际字标在上面的 mark 里） | 同上 / `-1` |
| `settings.section` | list | `@deepseek-ai/dsh-client-ui-settings` | `SettingsPage` | `id: dsh-rill-industrial-skin.settings`、`order: 60`、`label: "Rill工业风皮肤"`、`inject: () => ({ layout: "fill" })` |

三条硬规则（都踩过）：

1. **`inject: ['slots']`** —— cordis 必须先声明要用的服务，否则 `ctx.slots` 不可访问，抛 `cannot get property "slots" without inject`。这里要写服务键 `slots`，**不是包名**。
2. **`name` 必须是槽键本身**，不是自定义标识；写错会抛 `slot "X" is not declared`。
3. **遮蔽用 `priority`，不是 `order`**。single 槽同一优先级重复注册会直接抛错；宿主外壳自己以 `priority: 0` 占着品牌格，用 `-1`（渲染优先级最低者）顶掉它。list 槽才用 `order` 排序，且**必须带 `id`**。

`settings.section` 的 `label` 是设置页左侧的条目名；`layout: "fill"` 让页面拿到整列宽度而不是居中窄栏。

## 3. 样式管线

### 3.1 门控

所有规则的前缀是 `html[data-rill-industrial="on"]`。这个属性由 `paint()` 写入、`unpaint()` 移除。插件被禁用或卸载时属性消失，样式表即使残留也完全不命中。

1.4.0 起多一道 `html[data-rill-glass="1"]`：它是玻璃风格的第二层门控，叠加在第一条之上，见 3.9。所有玻璃规则必须带它——`tools/harness.cjs` 里有一条断言专门检查这件事（`ungated: 0`），写漏会直接报错，因为漏门控的规则会静默污染工业风格。

样式表本身带 `data-plugin="dsh-rill-industrial-skin"` 与 `data-plugin-css="skin"`，注入前判重，避免 HMR 或重复 apply 叠加多份。

### 3.2 变量

`paint(settings)` 只做一件事：在 `document.documentElement` 上写 CSS 变量。

**结构类**

| 变量 | 来源 |
|---|---|
| `--rill-bg` | 调色板 `bg`，始终不透明（它是画布） |
| `--rill-side` | `side`，alpha = 兼容旧值（`surfaceAlpha`） |
| `--rill-a-side` / `--rill-a-right` / `--rill-a-bottom` / `--rill-a-header` | `side`，alpha 分别取左侧栏 / 右侧栏 / 底栏 / 会话标题条的不透明度 |
| `--rill-field` | `surf` 向 `bg` 混 45%，alpha 同上 |
| `--rill-surface` / `--rill-surface-2` | `surf` / `surf2`，alpha 同上 |
| `--rill-line` / `--rill-line-strong` | 随 alpha 从 `0.10/0.18` 抬到 `0.20/0.32` |
| `--rill-accent` | 调色板强调色；`-raise` 向白混 28%；`-strong` ×0.8；`-edge` ×0.52；`-soft` alpha .72 |
| `--rill-accent2` | 可点控件色（发送键、焦点环）；调色板未声明 `accent2` 时取 `accent` 值，`-raise/-strong/-edge` 同样派生。暮紫的 `accent2` 是画面里的青绿 `#6EBEBA / #8CD0CA` |
| `--rill-key-ink` | 发送键箭头色；声明了 `accent2` 的主题用 `#0d1420`（浅底上的青绿需要深字），否则 `#ffffff` |
| `--rill-glass-rgb` | `surf` 的 `r,g,b` 三元组，供 `rgba()` 拼 alpha |
| `--rill-glass-alpha` / `--rill-glass-blur` | 对话框透明度 / 模糊度 |
| `--rill-wallpaper` / `-opacity` / `-blur` | 壁纸层 |
| `--rill-paper-tex` | 纸纤维瓦片（`url("data:image/png...")` 或 `none`）；只有声明 `paper` 的配色会生成，见 3.3 |
| `--rill-code-bg` / `-block` / `-banner` | 行内代码 chip / 代码块 / 代码块标题条；由 `bg` 与 `ink` 互混得到（声明 `ink` 的配色混 0.10/0.055/0.13，其余 0.16/0.10/0.18） |
| `--rill-plate` / `--rill-plate-ink` | 「深起面」底色与其上的字色。只有声明了 `plate` 的配色给出实色（赭笺深 `#ba8f62` / 浅 `#b68c5f`，字 `#261e12`），其余配色解析为 `transparent`，于是宿主的原生中性色照旧。消费端是 20 个 `button-elevated/floating/ghost`、`bg-layer-3`、`card-fill`、`hovercard-bg`、`specific-bubble/-tip`、`label-dimmed` 等 `--dsw-alias-*` token，加上侧栏选中行与文件夹 hover 的具体规则 |
| `--rill-code-selected` / `-unselected` | 代码段选中/未选中底色；选中版向 `accent`（声明了 `ink` 的纸类配色改用 `accent2`）混 0.24–0.26，未选中版向 `ink` 混 0.22（纸类 0.14） |
| `--rill-menu-surface` | 菜单/弹层底色，`surf` 向 `bg` 混 18% 后取 alpha .97 |

**为什么会有 `--rill-code-*`**：`--dsw-alias-markdown-inline-code`、`-code-block`、`-code-block-banner`、`-code-segment-*`、`-markdown-tag`、`-markdown-citation`、`turn-trigger-bg`、`-specific-menu`、`-menu-group-header-fill`、`-specific-selector`、`-toast-bg`、`-tooltip-bg`、`-scrollbar-*` 这批 token 在 `design-platform.css:177`（浅色 body 块）与 `:329`（`body[data-ds-dark-theme]` 块）里指向 `--dsw-static-neutral-bluish-900` / `--dsw-static-neutral-800`。深色主题下它们看着只是"深一点的灰"，一到浅纸配色就变成一块近黑的方块——就是用户报的「那些黑色的框」。修法不是逐个打补丁，而是在两个 token 块里把这 18 个位置**统一改指向上面派生出来的变量**，于是任何配色都不会再露出原生深色值。

**文字类**：`--rill-ink`、`--rill-ink-2`（.72）、`--rill-ink-3`（.46）。默认是纯白，**只有声明 `ink` 的配色会换成墨色**——目前只有 `parchment`。同时 `color-scheme` 跟着调色板的 `scheme` 字段走（默认 `dark`，`parchment` 为 `light`），`unpaint()` 会把它清回空值。

### 3.2b 深起面（`--rill-plate`）

宿主的 155 个 `--dsw-alias-*` 里有约 60 个是"浅起的表面"：按钮、卡片、气泡、浮层。它们的默认值来自 `--dsw-static-neutral-bluish-750/800`（`#43454A` / `#353638`）——深色主题下是一块几乎看不见的浅灰，在暖纸上却是一块冷灰板。

处理方式是"统一改指向"而不是逐个截图修：在 `html[on][theme="parchment"] body` 上把这 20 个 token 指向 `--rill-plate` / `--rill-surface` / `--rill-plate-ink`。选 `body` 是因为设计平台在这层声明它们；加 `[theme="parchment"]` 是因为其余六套配色必须逐字节保持 1.2.5 的观感——`--rill-plate` 对它们解析为 `transparent`，即使规则命中也没有视觉差异。

选中行的具体规则写在 `[data-slot="sidebar"]` 下，因为宿主把底色放在行元素上、把字色放在子元素上，两者都得改（` ... * ` 那条不是偷懒，是必须的）。

### 3.2c 会话标题条（一整块不透明台面）

标题条在宿主里是 `ConversationHeader.tsx:18` 渲染的 `<header className={clsx(css.header, …)} data-window-drag>`，`min-height:76px`（`ConversationRoot.module.css:23` 的 `.header`，`grid-template-columns:auto minmax(0,1fr)`）。它的哈希类名编译后是 `an3WzG_header` —— **`"an3WzG_header".indexOf('_header_') === -1`**，这个类名里没有 `_header_` 子串。这条事实是 1.3.4 / 1.3.5 两次把标题条改没的直接原因：`[class*="_header_"]` 一个都匹配不到。

同一条带子里装着两样东西：

- 标题行（`conversation.session.header` 槽，里面是 crumbs + 右侧动作）；
- 视图页签条（`.tabs`，`grid-column:1/-1; z-index:1`），它所在的容器在别处挂了 `_tabHost_` 底色。

所以自然状态下会出现两个不同的底 —— 看起来就是"两条杠"。

**槽锚点不能承载背景**：`dsh-client-ui-renderer/src/client/scoped-slots.tsx:1319` 的 `ANCHOR_STYLE = { display: 'contents' }`，槽锚点没有盒子，把 `background-color` 打在 `[data-slot="conversation.header"]` 上永远看不见。填充必须落在锚点**里面的 `<header>` 元素**上：

```css
html[data-rill-industrial="on"] [data-rill-chrome="1"],
html[data-rill-industrial="on"] [data-slot="conversation.header"] > header,
html[data-rill-industrial="on"] [data-slot="conversation.header"] header[data-window-drag] {
  background-color: var(--rill-a-header);
  background-image: var(--rill-paper-tex);
}
```

然后把内部层清掉 —— `[data-slot="conversation.header"] header > *`、页签条容器（`[class*="tabHost"]` / `[role="tablist"]` / `[data-conversation-tabs]`）、`conversation.session.header` 及其直接子层 transparent + `background-image:none`。这样从标题文字到页签是一条连续的纸，纹理跨过整个高度。

**不要用能匹配到填充层自己的通配**：1.3.4 用 `[data-rill-chrome] [class*="_header_"]` 统一刷透明，结果把承载填充的那一层也清了。

标记由 `markChrome()` 打，规则是**从槽锚点走到它里面的 `<header>`**：

```js
head = scope.querySelector('header[data-window-drag], [data-conversation-header-leading]');
if (head && head.tagName !== 'HEADER') head = head.closest('header') || null;
if (!head || head.getBoundingClientRect().height > 220) continue;
```

`data-window-drag` 是宿主自己写在 `<header>` 上的（与 `-webkit-app-region` 共用），`data-conversation-header-leading` 是里面那一行的稳定属性，两者都比类名可靠。高度阈值 220 用来排除"装得下整个消息列表"的容器。

触发点：paint 时、MutationObserver 回调里、以及 10×250ms 的定时桥（宿主重渲染会换元素）。回归由 `tools/harness.cjs` 断言守着：最终 CSS 里若出现 `[class*="_header_"]` 或不含 `[data-slot="conversation.header"] > header`，直接失败。

### 3.3 纸纤维（赭笺）

`paperTile(seed, strength)` 在浏览器里用 canvas 现画一张 192×192 的瓦片再转成 data URL，不随包发布图片：

- 三层叠加，没有一层是规则的：260 团 5–18px 的**不规则斑块**（每团由三片错位的圆叠成，所以看不出圆边，棕/白交替）→ 1400 个 1–2px 细杂点 → 220 根 6–32px 的**断纤维**（走一步可能横移一像素，边缘环绕）。第一版用的是「2–4px 间距的通高竖线」，实测读作织布而不是纸，已换掉。
- 三层各有自己的 alpha 增益（斑块 ×2.4 / 杂点 ×4.2 / 纤维 ×4.6），因为不加增益时最粗那层几乎不可见。
- **无缝**：每个图案都以 `[-S, 0, S] × [-S, 0, S]` 九个偏移重复绘制一遍，边缘与对边自然接上。
- **带 alpha**：强度直接进 `rgba()` 的 alpha 通道，所以侧栏不透明度滑块仍然透得过去，纹理不会把滑块效果吃掉。
- **滑块行程**：`strength` 在函数入口先 `× 1.15` 再 `min(1, ·)`，默认值 0.7。按上述增益实测每通道标准差：40% → 1.6、60% → 3.3、70% → 4.2、90% → 5.9（参考图 4.4）。所以默认档几乎正好是参考纸的颗粒，往右还能更旧；再大的倍率会让 0–60% 区间几乎无变化。
- **缓存**：`paperCacheKey = seed + ':' + strength`，滑块不动就不重画（`toDataURL` 不便宜）。
- **承载方式**：写成 `background-image` 而不是注入伪元素——左右栏是 React 渲染的，树里的节点下一次重渲染就没了，背景活得更久。
- **染色**：三层都用暖棕（`rgba(118,86,42,·)` / `rgba(255,250,234,·)` 等），和纸色同族；中性灰只在纸是灰的那些版本里成立，暖纸上会显脏。

### 3.4 "配色不影响字体"是怎么保证的


宿主 alias token 分两类，被分别处理：

- 结构：`bg-base / bg-layer-1 / bg-layer-2 / bg-overlay / border-l1 / border-l2 / brand-primary / button-primary-fill / button-primary-hover / button-info-fill / button-info-hover / interactive-bg-hover / interactive-bg-active / specific-sidebar-fill / specific-sidebar-nav-item-active / specific-input-major / input-solid` → 指向调色板变量。
- 文字：`label-primary / label-secondary / label-tertiary / state-idle-primary / state-idle-secondary` → 指向 `--rill-ink*`。

两边在同一个声明块里分成两段，中间有显式注释。这样不需要在消费端做声明过滤，也不会出现"某个 token 忘了排除"。

例外只有 `parchment`：它声明 `ink`，于是 `--rill-ink*` 变成墨色。这是设计上要的（纸面白字没有对比度），实现上是**同一个变量换源**，没有给任何消费端加特例。

### 3.5 直角

```css
html[data-rill-industrial="on"] *,
html[data-rill-industrial="on"] *::before,
html[data-rill-industrial="on"] *::after { border-radius: 0 !important; }
```

用显式 reset 而不是 `all: unset`：工业风是外壳问题，不该拆掉宿主的布局引擎。副作用是滑杆圆点变成方块——这正是要的效果。

### 3.6 壁纸与扫描线

```
html 背景色 = --rill-bg            （最底层，画布）
body::before  z-index:-2  壁纸     opacity / blur / scale(1.04)
body::after   z-index:-1  扫描线   0° 细线 + 90° 网格
```

两者都是 `position: fixed` 的负 z-index 层，与宿主自己的背景实现完全解耦——不写 `[data-slot] > *` 这类清底规则，所以不会出现"清掉包装层底色导致界面整片变黑"。

`body` 自身的 `background-color` 被设为 `transparent`，`html` 的 `background-color` 才是深蓝。这样壁纸层与深蓝底是叠加关系而非互相覆盖。

### 3.7 毛玻璃对话框

```css
[data-composer-card] {
  background-color: rgba(var(--rill-glass-rgb), var(--rill-glass-alpha));
  backdrop-filter: blur(var(--rill-glass-blur)) saturate(1.4);
}
```

`[role="dialog"|"menu"|"listbox"|"tooltip"]` 复用同一组变量，alpha 加 `0.2` 保证弹层比主卡更实。

**不要**碰 `[data-composer-card]::before/::after`：窗口两侧的括线装饰被 orca-link 一类插件占用，覆盖会打架。

### 3.8 凸起发送键

三层构成"实体键"：

```
1px 内上高光  inset 0 1px 0 rgba(255,255,255,.45)
2px 内下暗边  inset 0 -2px 0 rgba(0,0,0,.26)
落地投影      0 2px 0 var(--rill-accent-edge)  +  0 5px 11px rgba(0,0,0,.45)
静止位移      translateY(-1px)
```

`:active` 时位移 `+1px`、换成 `inset 0 2px 7px rgba(0,0,0,.55)`、落地投影归零——按下时真的压进去。选择器覆盖三条路径（`button[type=submit]`、`conversation.input.right > button`、`[data-rill-key=send]`），宿主换 DOM 结构时至少有一条还在。

### 3.9 玻璃风格（第二道门控）

玻璃不是「换一套配色」，是**第二套结构**。它有自己的门控属性，两套规则互不相干：

```
html[data-rill-industrial="on"][data-rill-glass="1"]   ← 玻璃
html[data-rill-industrial="on"]:not([data-rill-glass]) ← 工业
```

`data-rill-glass` 由 `paint()` 按 `settings.style` 写入或移除，`unpaint()` 一并清掉。工业侧原来那两条全局重置因此必须收窄——不然它们会把玻璃的圆角全灭：

```
html[...="on"]:not([data-rill-glass]) *, *::before, *::after { border-radius: 0 !important }
html[...="on"]:not([data-rill-glass]) * { text-shadow: none !important }
```

玻璃侧自己要 1px 文字光晕，所以 `text-shadow` 那条也不能漏 `:not()`。

**`#root` 的层级是分叉的。** 工业版把壁纸画在 `#root` 下面的固定层里，于是 `#root` 要抬到 `z-index: 2` 才盖得住它；玻璃版必须在 transcript 与玻璃面**之间**插入 seam/fade 层，所以 `#root` 得降回 `position: static`：

```
工业  html[...] #root { position: relative; z-index: 2 }
玻璃  html[data-rill-glass] #root { position: static !important; z-index: auto !important }
```

**三个「不能这么写」的约束**，都是踩出来的：

1. **列容器不能自己挂 `backdrop-filter`。** 一挂，它同时成为 fixed 后代的 containing block 与 backdrop root——子元素的 blur 全部失效，别的插件挂的下拉框会被困在列里。所以薄纱画在 `[class*="centerCol"]::before` 上，容器本体只留 `position: relative; z-index: 0`。
2. **滚动口不能挂 `mask-image`。** mask 会让 scroll 容器成为 sticky composer 的 backdrop root，输入卡的磨砂当场消失。上下淡出改用独立的 fixed 层（`[data-rill-fade]`）。
3. **接缝带只做 blur。** 不加填充、不加 mask、不加渐变——它要做的只是把两层交界处那一小条糊掉。顶带高度取 `header.top - column.top`，底带贴 dock 底边，高度为 0 时自动隐藏。

**侧栏玻璃板挂在列上，且四边贴边、四角直角。** 挂载点必须是 `[class*="sidebarCol"]`（`[data-slot="sidebar"]` 是 `display:contents`，没有盒子）；`inset: 0` 让板子铺满整列，`border-radius: 0`。贴窗口左缘时若留圆角，圆弧外那一条会露出更深的底色；上缘自 1.4.5 起要与会话标题条的玻璃相接，圆角会在接缝处留一个楔形缺口——两个角都不能留。

**贴在一起的两块玻璃只画一条边。** 侧栏板与会话标题条各自带 1px 描边时，贴在一起就是双线（实测接缝处会出现两条相隔 2px 的高光）。`--rill-rim-edge` 是只画朝内容那一侧的变体（`inset -1px 0 0 <edgeHi>`），这两块用它；标题条另外把 `border` 整条去掉，否则右侧描边会和 rim 叠成两条线。

**输入区合并（A5）** 是这套里最容易写歪的一处。玻璃不能挂在 `[data-composer-card]` 自己身上（理由同第 1 条），挂在 `::before`：

```
[data-composer-card]        透明、无边框、无阴影、border-radius: 24px
[data-composer-card]::before  玻璃面 + rim，24px
[data-composer-card]::after   宿主那层装饰高光 → display: none
合并态（:has([data-composer-dock])）
  卡片::before   24px 24px 0 0，下边描边透明，只留 rim
  dock::before   0 0 16px 16px 接上
  [data-dsh-stats]  边框/底色/阴影/blur 全部归零，读作同一块面上的第二行
```

**`--rill-scroll-lift` 是收敛量，不是常量。** 滚动口用 `margin-top: calc(-1 * var(--rill-scroll-lift))` 交叠到浮动标题条下方，这个值由 `scrollport.top - header.top` 的**增量**累加得到：

```
applied = -parseFloat(scrollEl.style.marginTop)
delta   = scrollEl.getBoundingClientRect().top - headerEl.getBoundingClientRect().top
|delta| < 1  → 不写（避免和 ResizeObserver 互相触发）
否则          → next = max(0, applied + delta)
```

直接读差值写绝对值会抖：写完之后布局又变，下一次读到的已经不是原来的差值。

**流体板的站点策略照抄上游**：触摸设备（`(hover: none), (pointer: coarse)`）与 Windows 不注册鼠标 feed。本机就是 Windows，所以流体板只做自走，交互靠按钮涟漪（`startRipples` 调 `fluid.stir()`）。流体层挂在壁纸**之后**（两者同为负 z-index，DOM 顺序决定先后）：开启即覆盖壁纸，关闭才露出用户自己的图。这条在 1.4.2 之前是反的，开关的语义也就跟着反了。

**性能约束**：流体 30fps、`dpr` 上限 1.5、流场只有 1/4 分辨率；鲸鱼 30fps、`dpr` 上限 1.5、100×100 采样（约 3.2k 个点）；`prefers-reduced-motion` 时两者都只渲一帧。辉光用 document 级事件委托 + rAF 合并，不逐元素绑监听。

**鲸鱼的粒子尺寸与密度是一对，不能单独动。** 1.4.3 曾把方块改成圆点、并按量化颜色分桶批量绘制；**1.4.4 整段回滚到 1.4.0 的原始画法**（逐粒子 `fillRect`、`Math.max(1.1, 0.06 * scale * dpr)`），因为分桶那版把点画成圆头之后整只鲸鱼读起来像一片圆点云，轮廓反而不如原版。途中试过的两次调整都不成立：把点压到 2.5px + 采样提到 100×100（约 3.2k 点）反而更稀，再改还是稀——结论是**这颗鲸鱼的可读性主要靠点的大小，不是点的数量**。`tools/browser-check.cjs` 用 `lit > 8000` 钉住下限，真正的判据还是人眼。

**指针光晕与「推力」用两个坐标系，别合并。** 推力（`MOUSE_RADIUS` 圈内的位移）与双光源一直吃 `mouseWorld`，而 1.4.0 起 `mouseWorld.y` 就被写死成 0 —— 只有横向一条线会触发，这是原版的行为，回滚时一并恢复了。新增的提亮读独立的 `pointerWorld`（x/y 都跟随真实指针），所以：① 光晕真的落在指针下面，不是落在 `y=0` 那条水平线上；② 调光晕不会牵动形状与明暗。参数 `MOUSE_GLOW_RADIUS = 2.2`、`MOUSE_GLOW = 1.9`；半径按世界单位算，整只鲸横向约 ±5.4，所以 2.2 只覆盖约四分之一宽度，读起来是局部热点而不是整屏闪光。

真机读数（660×660 画布，`fluid:false`、`veil:0.05`）：指针在角落 `lit=24007 sumA=784301 maxA=54`；指针压在鱼身上 `lit=25922 sumA=2121517 maxA=255`。亮度总和 ×2.7、不透明区域只多 8% —— 提亮，不是变大。

### 3.10 宿主盖章

玻璃侧依赖的几个盒子在 stock 宿主里**没有任何稳定属性**：输入区根、状态栏、新会话按钮、加号珠都只有哈希类名。社区皮肤 Aqua 的 `seam-stamper.ts` 会给自己盖一套 `data-dsh-*`，本插件早期直接借用了那批名字，结果在真宿主里全都命不中（stock DSH 里这些属性一个都不存在）。现在改成自己盖：

| 自有属性 | 目标盒子 | 找法（结构，不用哈希） |
| --- | --- | --- |
| `data-rill-inputbar` | 输入区根 | `div:has(> [data-composer-card])` |
| `data-rill-add` | 加号珠 | `[data-composer-card] button[class*="add"]` |
| `data-rill-stat` | 状态栏 chip | `[data-composer-stat]` |
| `data-rill-surface` | 新会话按钮 | `button[class*="newSession"]` |
| `data-rill-trajectory` | 轨迹面板锚 | `[data-conversation-composer-overlay]` |

`stampHost()` 幂等、开销极低（几次 `querySelector`），由 `attach()` 在启动时调一次，之后靠共享的 `restamp()` 在每次 DOM 子树变化后补跑。

顺带一条选择器事实：宿主把 `[data-composer-card]` 与 `[data-composer-dock]` 放成**兄弟**（同在输入区根下），不是父子。所以「输入卡让出下圆角、dock 接下圆角」的合并写法必须落在父级上：

```css
div:has(> [data-composer-card]):has(> [data-composer-dock]) > [data-composer-card]::before
```

用后代选择器（哪怕中间隔一层 `data-rill-inputbar`）都会漏。

### 3.11 换会话时几何会失真

`startEdges()` 要量四个盒子的相对位置：`header`、`[data-conversation-scroll]`、中栏、`[data-composer-dock]`。它们会在**打开会话的那一刻被整棵换掉**——首屏那几个节点被移除，新节点接手。如果把 `scroll` 监听和 `ResizeObserver` 只绑一次，之后所有几何都对着已离屏的旧节点算：`dock.bottom` 读成 0，脚部接缝带被撑到整个中栏高度（实测 1160×901），一条带 `blur(20.4px)` 的固定层把正文全糊了。

三条修法缺一不可：

1. 每帧先比对节点身份，变了就重绑 `scroll` 与 `ResizeObserver`；
2. `MutationObserver` 用 `childList + subtree`，不能只看 body 属性（换会话动的是子树，body 的属性一个都不变）；
3. 接缝带加 `GUTTER_MAX = 160`：量出来的缝比上限还大就说明是量早了（dock 还没排完 / 换会话进行中），直接隐藏。宁可少一条带子，不要糊满屏。

同一个根因还让 `markChrome()` 在会话页一直返回 0 命中——它原来也只在 body 属性变化时被调用。现在 `stampHost()` 与 `markChrome()` 共用一个 `restamp()`（rAF 合并），子树一变就补跑。

### 3.12 纸系配色共用一道门控

赭笺那一整套纸规则（实心 `--rill-plate` 选中行、墨色按钮、纸纤维背景、`::selection` 换色）原本以 `[data-rill-theme="parchment"]` 为门控，代价是新加一套纸配色就得把 30 个选择器复制一遍。1.5.0 起改成按能力门控：

- `paint()` 在调色板声明了 `paper` 时给 `<html>` 打 `data-rill-paper="1"`，`unpaint()` 移除。
- 那 30 处选择器全换成 `[data-rill-paper="1"]`。新配色只要带上 `paper: <seed>` 就自动拿到全部纸表现，包括 `paperTile(seed, strength)` 生成的纤维瓦片。
- 设置里的「纸张纹理」组也改成按 `THEMES[theme].paper` 出现，不再是 `theme === 'parchment'` 的硬判断。

配套的两条：

1. **浅底玻璃基底要掺色。** `const sheet = paleGlass ? mix([255,255,255], tone.surf2, 0.34) : tone.surf2`。纯白玻璃在浅粉纸上会与纸面糊成一片，看不出面板浮起；掺 34% 该配色的第二表面之后，侧栏板、输入卡、菜单都有了暖白倾向，边界重新立起来。深色底配色不受影响，只走 `paleGlass` 分支。
2. **流体板底色可以按配色取。** `fluidTones(hue, depth, mode)` 的色相是绝对的（`hue + 217`），全局默认 320 落在 177° 青绿——那是玻璃主题自带的颜色。调色板可以声明 `fluidHue`，但**只在滑块仍停在全局默认时生效**：用户一动滑块，自己的数字优先。这条不写清楚就会变成"拖了没反应"的另一半。

## 4. 明暗跟随

优先级：手动 `light`/`dark` > 宿主标记 > OS 偏好。

宿主的深浅标记是 `body[data-ds-dark-theme]`（`html` 上的同名属性也认，另兼容 `class="dark"` 与 `data-theme="dark"`）。若完全没有标记，退化为读 `body` 计算背景色的亮度，最后才用 `matchMedia('(prefers-color-scheme: light)')`。

监听三路：

```
MutationObserver  body + html 的属性变化（auto 模式才重绘）
matchMedia change 系统外观切换（auto 模式才重绘）
storage 事件      多标签页同步
```

全部在 `ctx.effect` 返回的清理函数里释放，并同时 `unpaint()` + 移除样式表。

## 5. 设置持久化

`localStorage["rill-industrial-skin:settings:v1"]`，单键存整对象：

```js
{ theme, mode, style,
  alphaSide, alphaRight, alphaBottom, alphaHeader,
  glassAlpha, glassBlur,
  // 玻璃风格（1.4.0）
  frost, veil, blurChat, blurPages, menuOpacity, sideVeil, sideBlur, edgeFade, seams,
  fluid, fluidHue, fluidDepth, fluidOpacity, ripples,
  whale, spotlight, menuHold,
  wallpaper, wallpaperOpacity, wallpaperBlur, scanlines, paperGrain }
```

`style` 是 `'industrial'` 或 `'glass'`；玻璃那一组字段在工业风格下也照常存盘，只是不参与绘制——所以切风格是即时的，不需要重填参数。

设置页当前的页签单独存 `localStorage["rill-industrial-skin:panel-tab"]`（`style` / `palette` / `appearance` / `glass` / `wallpaper`）。它是纯 UI 状态，和上面那个对象分开存：里面的值不在 `TABS` 里就回落到 `style`，不会因为旧键名残留而白屏。

`readStore()` 每次 `{...DEFAULTS, ...parsed}` 合并，所以新增字段在老配置上自动取默认值。`writeStore` 包 try/catch：私密模式或配额超限时只丢持久化，不打断实时预览。

壁纸存 data URL，因此限制 2.6 MB（base64 后接近 localStorage 的 5 MB 上限）。超限时给提示而不是静默失败。

## 6. 调色板

新增一套配色只需在 `THEMES` 里加一项：

```js
key: {
  name: '中文名', en: 'English',
  accent: { dark: [r,g,b], light: [r,g,b] },
  dark:  { bg: [r,g,b], side: [...], surf: [...], surf2: [...] },
  light: { bg: [...], side: [...], surf: [...], surf2: [...] },
}
```

再把 key 加进 `THEME_ORDER`，设置页的色块与预览会自动出现。`-raise / -strong / -edge / -soft` 由 accent 计算，不需要手写。

维持可读性的约束：`light` 的 `bg` 亮度控制在 L≈38%–48%。低于这个区间白字对比不足，高于则看起来不像"浅色外观"。

## 7. 排查

| 现象 | 检查 |
|---|---|
| 完全没变化 | `document.documentElement.getAttribute('data-rill-industrial')` 是否为 `on`；`style[data-plugin="dsh-rill-industrial-skin"]` 是否存在 |
| 品牌字标没出现 | `sidebar.brand.mark` 槽是否存在；`data-slot="sidebar.brand.mark"` 元素宽度是否被压到 < 74px（容器查询会隐藏文字，只留鲸鱼） |
| 设置页没有条目 | `settings.section` 是否在 `inject` 里；注册的 `label` 是否为空 |
| 壁纸不显示 | `--rill-wallpaper` 是否为 `none`；`--rill-wallpaper-opacity` 是否为 0；data URL 是否过大被 `writeStore` 丢弃 |
| 深浅不跟随 | `mode` 是否被手动锁成 `light`/`dark`；宿主 `body[data-ds-dark-theme]` 是否存在 |
| 毛玻璃没效果 | 该引擎是否支持 `backdrop-filter`；卡片背后是否真有内容（壁纸被关掉时会看起来像纯色块） |
| 切到玻璃但毫无变化 | `document.documentElement.getAttribute('data-rill-glass')` 是否为 `1`；若为 `null` 说明 `settings.style` 没写进去（看 `localStorage["rill-industrial-skin:settings:v1"]` 里的 `style` 键） |
| 玻璃有了但圆角全灭 | 两条全局重置有没有漏 `:not([data-rill-glass])`；`tools/harness.cjs` 的 `rim layers: 5` 与 `ungated: 0` 两行能直接指出来 |
| 玻璃态背景一片黑/一片纯色 | 流体板 canvas 是否创建（`#rill-fluid-canvas`）；WebGL2 不可用时它是空的，属预期——改配壁纸或纯色 |
| 输入卡与状态栏之间有条缝 | 宿主里 `[data-composer-card]` 与 `[data-composer-dock]` 是**兄弟**，合并态必须写成 `div:has(> [data-composer-card]):has(> [data-composer-dock]) > [data-composer-card]::before`；改用任何后代选择器都会漏 |
| 滚动时标题条上下跳 | `--rill-scroll-lift` 是否收敛（反复变大说明 `|delta| < 1` 那道闸没生效） |
| 侧栏里的弹窗位置偏左 | 侧栏自己的 `::before` blur 有没有在 `:has([role="dialog"])` 时关掉 |
| 侧栏文字看不清 | `--rill-side-veil`（默认 0.72）与 `--rill-blur-side`（默认 18px）是侧栏自己的两条；它们与会话卡的 `--rill-glass-card` / `--rill-blur` 已经分开 |
| 开了流体板却看不见用户的壁纸 | 这是 1.4.2 之后的设计：流体层排在壁纸之后。关掉流体板才露出壁纸 |
