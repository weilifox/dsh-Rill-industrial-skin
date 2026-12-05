# Rill Industrial Skin

> 工业电子风格的 DeepSeek Harness 皮肤：全直角、深蓝工作区、白色字体、鲸鱼字标、双外观、可调壁纸与毛玻璃。1.4.0 起同一份实现里另带一套**云母玻璃**风格可切换；1.4.1 起玻璃侧在真实宿主（不是手搭骨架）里逐项核过计算样式。1.4.4 把粒子鲸鱼退回最初的画法，只额外加了一圈鼠标掠过时的局部提亮。1.4.5 让侧栏板与会话标题条两块玻璃都贴到窗口边缘，接缝上只留一条线。
>
> An industrial-electronics skin for DeepSeek Harness: rectilinear chrome, deep blue workspace, white type, whale wordmark, dual appearance, adjustable wallpaper and frosted glass. Since 1.4.0 it ships a second, switchable **mica glass** style from the same build; since 1.4.1 that glass side is verified against a real host, not a hand-built skeleton.

![Rill Industrial Skin 实机截图：深蓝工业风工作区、鲸鱼字标 DEEPSEEK HARNESS、壁纸与直角对话框](docs/preview.png)

*工业风格：全直角、深蓝工作区、鲸鱼字标。*

![设置页截图：开关、八套配色、五个页签（风格 / 配色 / 外观 / 玻璃 / 壁纸）](docs/settings.png)

*设置页（`设置 → Rill工业风皮肤`）：开关、八套配色、五个页签。第八套「曙绯」是玫瑰粉的一张纸，与赭笺同属纸系，文字翻成墨色。这张是用户在真机上截的设置面板实图（927×771），未缩放。*

![风格页签截图：外观风格二选一，工业与玻璃](docs/settings-style.png)

*`风格` 页签：外观风格二选一。「工业」是原有的直角硬边外观，「玻璃」是云母玻璃复刻；配色与壁纸两套共用。*

![玻璃风格实机截图：侧栏整块玻璃、壁纸背景、输入卡与状态栏合并成一整块玻璃](docs/glass.png)

*玻璃风格：`风格 → 玻璃`。侧栏板四边贴到窗口边缘、四角直角；会话标题条那块玻璃左侧与顶部也贴边，两块相接处只画一条边（`--rill-rim-edge`）。输入卡与状态栏合并成一整块（上 24px、下 16px 收口），背景透出壁纸与流体板。*

---

## 特性

| | |
|---|---|
| **直角** | 全界面 `border-radius: 0`，包括按钮、卡片、输入框、滚动条滑块与弹层 |
| **五区独立** | 左侧栏 / 右侧栏 / 底栏 / 会话标题条各有独立不透明度滑块；标题条恒 100%，中栏只由壁纸滑块控制 |
| **白色字体** | 字色恒为 `#fff` / `rgba(255,255,255,.72/.46)`，**任何调色板都不会改写文字颜色**；纸类配色（赭笺 / 曙绯）翻成墨色才看得清（见「配色」） |
| **鲸鱼字标** | 左上角 `sidebar.brand.mark`：鲸鱼剪影 + 直角工业风 `DEEPSEEK` 字母（宽字距、下压横线、`SEEK` 取强调色） |
| **双外观** | 跟随宿主 `data-ds-dark-theme` 标记，或跟随系统 `prefers-color-scheme`，也可手动锁定浅/深 |
| **壁纸** | 粘贴 URL 或选择任意本地图片（自动压到长边 1920 / JPEG 0.82，超限逐级降质后存本地），不透明度 0–100%、X＋Y 双向模糊 0–40px |
| **毛玻璃对话框** | `[data-composer-card]` 直角毛玻璃，透明度 8%–100%、模糊 0–40px 可调；弹层/菜单同套参数 |
| **凸起发送键** | 发送按钮为方形实体键：上高光 + 下暗边 + 落地投影，按下时真正压入（`inset` 阴影 + 位移 1px） |
| **八种配色** | 黛蓝 / 宋青 / 橙青 / 深蓝 / 粉霞 / 暮紫 / 赭笺 / 曙绯；前六套是低饱和工业色，后两套是纸（墨字浅底） |
| **扫描质感** | 仪器面板式细扫描线与竖向网格，可开关 |
| **风格切换** | `风格` 页签二选一：**工业**（直角硬边）或 **玻璃**（云母玻璃）。同一份实现、同一套配色与壁纸，切风格不丢配置；页签选择记在本机 |

## 玻璃风格

玻璃侧的来源是社区皮肤 `dsh-client-ui-aqua` v2.0.6 的视觉语言，按功能面重新实现——不引依赖、不加构建步骤、不共享代码。全部规则挂在第二道门控 `html[data-rill-glass="1"]` 上，与工业风格互斥。

| | |
|---|---|
| **薄纱会话区** | 会话列本身透明，`::before` 铺一层 `--rill-veil` 做薄纱并挂 `backdrop-filter`。列容器自身不挂 blur——它一旦带 `backdrop-filter` 就同时成为 fixed 后代的 containing block 和 backdrop root，子元素的模糊会全部失效 |
| **统一边缘配方** | `--rill-rim`：1px 描边 + 左上高光 + 右下暗边 + 上下两段 6px 内阴影，共 5 段；浅底与深底各一套取值。所有玻璃面共用它，所以一整屏的边缘读起来是同一种材质 |
| **输入区合并** | `[data-composer-card]` 与它的 `dock` 合成一整块连续玻璃：卡片只留上两个 24px 圆角、下边描边透明，dock 接下两个 16px 圆角；状态栏的边框、底色、阴影、blur 全部归零 |
| **侧栏玻璃板** | 左侧栏整块浮成 14px 圆角玻璃，薄纱与模糊度独立可调（`--rill-side-veil` / `--rill-blur-side`，默认 72% / 18px）；玻璃板四边贴到窗口边缘、四个角为直角；会话标题条那块玻璃左侧与顶部也贴边，选中行是「果冻块」（`scale(1.012)` + 四段内阴影 + 向左 2px 强调条 + 0.46s 弹入），不是填充行 |
| **流体板背景** | WebGL2 两 pass（quarter-res 流场注入 + 全分辨率显示），domain-warp 噪声 + 旋流迭代 + 三色混合。色相 0–360°、深浅 0–100%、不透明度三档可调；画在壁纸之上一层，开关关闭即露出自己的壁纸。30fps、dpr 上限 1.5、`prefers-reduced-motion` 只渲一帧 |
| **粒子鲸鱼** | 采样本插件自己的鲸鱼 path 得 60×60 亮度图，去孤立点后逐粒子按双光源着色、`lighter` 混合、带尾摆与散射聚合；**鼠标掠过时附近粒子会局部提亮** |
| **鼠标辉光** | 输入卡、新会话按钮、「＋」珠上跟随指针的 radial 渐变形光，`rAF` 合并、document 级委托 |
| **边缘淡出与接缝** | 上下 13px 淡出带 + 标题条与输入区接缝处的纯 blur 带（不填充、不加 mask）。滚动口按实测 `scrollport.top - header.top` 交叠到标题条下方 |
| **菜单与弹层** | 所有 `[role="menu"／"listbox"／"tooltip"]` 弹层都是玻璃（不透明度 0–100%，默认 96%）——输入框右下角的 `Select model`、`Full access`、会话行右侧的 `⋯` 都属于它；hover 打开的那种在第一次点击时保持展开而不是立刻收起 |
| **玻璃参数 17 项** | 磨砂度、会话薄纱、会话与页面两档模糊、菜单与弹层不透明度、侧栏薄纱与模糊度、边缘淡出、接缝模糊、流体板与色调/深浅/不透明度、交互涟漪、粒子鲸鱼、鼠标辉光、菜单点击保持。只在玻璃风格生效，工业风格下值照存 |

玻璃风格下圆角回到 14 / 10 / 24px，所以工业侧那条全局 `border-radius: 0 !important` 被收窄成 `html[data-rill-industrial="on"]:not([data-rill-glass]) *`；`text-shadow: none` 同理（玻璃侧要留 1px 文字光晕）。

这些盒子（输入区根、状态栏 chip、新会话按钮、加号珠）在宿主里只有哈希类名，没有稳定属性。插件在启动时按结构自己盖一圈 `data-rill-*`（`stampHost()`，见 [docs/DETAIL.md](docs/DETAIL.md) 的 3.10），之后每次 DOM 子树变化都由一个共享的 `rAF` 补跑——宿主换会话会整棵换掉输入区，只监听 body 属性是跟不上的。

![玻璃页签截图：磨砂度、会话薄纱、两档模糊、侧栏薄纱、流体板、粒子鲸鱼等 17 项参数](docs/settings-glass.png)

*`玻璃` 页签：材质 7 项 + 两个开关、流体 5 项、装饰 3 项。每个滑块右侧都有数字框，两者共用同一个写入路径。*

## 配色

| 键 | 名称 | 深色强调色 | 浅色强调色 |
|---|---|---|---|
| `indigo` | 黛蓝 | `#8aa8d6` | `#b2cdee` |
| `celadon` | 宋青 | `#7cbeb0` | `#a2d6ca` |
| `tealorange` | 橙青 | `#e29e5c` | `#f0b476` |
| `deepblue` | 深蓝 | `#749ae2` | `#98b8f4` |
| `rose` | 粉霞 | `#d896ae` | `#ecb2c6` |
| `violet` | 暮紫 | `#a294d4` | `#bab0e4` |
| `parchment` | 赭笺 | `#7a582a` | `#c6842e` |
| `sunrise` | 曙绯 | `#a63e5c` | `#b24864` |

前六套是低饱和度工业色；后两套是纸（赭笺、曙绯），走浅底墨字。`violet` 另带一个青绿操作色（深 `#6ebeba` / 浅 `#8cd0ca`），`parchment` 则反过来：它把整套压到两种橙——赭橙（深 `#c6842e` / 浅 `#ce8c34`）做强调描边与选区，羊皮橙（深 `#ba8f62` / 浅 `#b68c5f`）做实心底，正文用墨色（深 `#261e12` / 浅 `#221b10`）；其余配色没有单独声明，`accent2` 回退到 `accent`，观感与原版一致。

**纸类配色是唯一的例外**：纸上白字做不出对比度，所以它们把文字翻成墨色（赭笺深 `#261e12` / 浅 `#221b10`，曙绯深 `#241218` / 浅 `#1c0e13`），两档外观都是纸——深色档是暖纸（赭笺 `#f0deb2`，曙绯 `#f2e6e6`），浅色档是更白的一张（赭笺 `#faf4e1`，曙绯 `#f7eeee`），切换外观读作「换了一张纸」而不是「换了一套配色」。整套只有两个饱和件：赭橙 `#c6842e` 做强调色、控件描边与正文选区；深羊皮橙 `#ba8f62`（浅色档 `#b68c5f`）做"实心底"——侧栏选中行、工作区文件夹 hover、新会话按钮、费用明细 chip 都用它，上面压墨字 `#261e12`（5.63:1 / 5.41:1）。会话标题条是一整块不透明台面（标题行 + 页签条同属一个盒子），和左侧栏共用同一张纸纤维。这些深色块原本是宿主的中性灰 `#43454a`，在暖纸上读作冷灰板，现在整块换成羊皮橙实心。正文与选区高亮保持浅土黄，不做深色块。左侧栏与右侧栏带一层程序生成的纸纤维背景（`--rill-paper-tex`，192×192 无缝瓦片：不规则斑块 + 细杂点 + 断纤维三层，暖棕染色，按纹理强度实时合成），其余配色解析为 `none`，不画任何东西。设置里因此多出一个只在该配色下出现的「纹理强度」滑块。**除这两张纸外，浅色外观不是浅底**——那六套在两种外观下都保持白字，所以浅色模式把工作区提到中深蓝（L≈45%）并抬亮面板，用这个办法维持白字对比度 ≥ 4.5:1。两张纸不适用这条：它们本来就是纸，浅色档只是换一张更白的纸。

**曙绯**是第二张纸，玫瑰粉路线：纸面 `#f2e6e6`、侧栏 `#edcfcd`，强调色玫红 `#a63e5c`，实心底玫粉 `#f07e98`（浅色档 `#ec7893`）——侧栏选中行、新会话按钮、费用 chip 都用它，上面压墨字 `#241218`。它与赭笺共用同一套「纸」的机制（`[data-rill-paper="1"]` 门控、`--rill-plate` 实心选中行、纸纤维 `--rill-paper-tex`），差别全在取色表里。发送键在两套纸上都走 `accent2`：赭笺是暖橙 `#c6842e`，曙绯是玫粉 `#ee7292`（浅色档 `#ea6c8d`）——键上压墨字，不用白字。纸纤维按配色染色（`fibre.dark` / `fibre.light`），曙绯是玫瑰线 `#b06876` + 暖白 `#fff6f6`；纸面控件的水墨洗色走 `--rill-wash`，曙绯是 `74, 30, 42`。玻璃态下流体板底色跟着换成 348° 玫瑰（调色板声明 `fluidHue: 131`，只在色相滑块未被动过时生效），否则青绿的板子压上去像另一个产品的色偏。

## 变更

版本演进与每次修的是什么，见 [CHANGELOG.md](CHANGELOG.md)。

## 安装

本插件不在 npm 上，装法是「克隆到任意目录 → 登记成 profile 的 link 依赖」。**只建 junction 而不登记依赖，插件页会把它判成内置插件，没有卸载 / 更新按钮**——这一点踩过坑，写在 `docs/DETAIL.md`。

```bash
# 1. 克隆到任意位置（不必放进 node_modules）
git clone https://github.com/weilifox/dsh-Rill-industrial-skin.git ~/dsh-Rill-industrial-skin

# 2. 登记成 profile 依赖：link: 指向源码目录，改代码即时生效
cd ~/.dsh/profiles/desktop
node "<DSH 安装目录>/resources/app/runtime/primary-runtime/dependencies/pnpm/bin/pnpm.cjs" \
  add "link:/absolute/path/to/dsh-Rill-industrial-skin" --config.minimum-release-age=0
# Windows 例：link:D:/DSH-WorkSpace/设置类/rill-industrial-skin
```

3. 让 profile 加载它——`~/.dsh/profiles/desktop/package.json` 里加上名字：

```json
{ "dsh": { "profile": { "bundles": ["...", "dsh-rill-industrial-skin"] } } }
```

4. 重启 DeepSeek Harness（宿主启动时才重读 profile）。

做完这一步，`设置 → 插件` 里它就是正经的 profile 插件：可停用、可卸载、可看版本。仓库不在 npm 上，点「更新」会提示没有新版本，属正常。

### 卸载

- 只想恢复原生外观：设置页顶部「皮肤已启用 · 点此停用」，配置不丢；
- 正式卸载：插件页点卸载，或 `cd ~/.dsh/profiles/desktop && pnpm remove dsh-rill-industrial-skin`，再把 `dsh.profile.bundles` 里的名字去掉，重启。

宿主 `html[data-rill-industrial]` 不出现即代表插件未加载，样式完全不影响原生主题。

## 设置

`设置 → Rill工业风皮肤`（`settings.section` 槽，`layout: "fill"`），顶部五个页签：

- **风格** — 工业 / 玻璃二选一
- **配色** — 八套色板，含色条预览
- **外观** — 跟随系统 / 浅色 / 深色；四个区域各自的不透明度（左侧栏 / 右侧栏 / 底栏 / 会话标题条）；对话框透明度与模糊度；扫描质感开关。这几条只在工业风格生效
- **交互** — 拖动滑块时隐藏面板：按住任意滑块的滑块头那一刻，整块设置面板褪成透明，好让你直接看见背后的实时变化；松手立刻回到原位（模态遮罩也一起撤掉，页面亮度与没开设置时逐像素相同）。只认 `input[type=range]` 的按住拖动，点分段按钮、配色卡片、数字框都不会让面板走开；默认开启，可关
- **交互 · 压暗设置背景** — 关掉之后，打开设置页背后那层 `rgba(0,0,0,.24)` 的暗也一起撤掉，设置页与平时一模一样，调明暗、调透明度时看到的就是真实亮度；默认开启，可关

![设置页交互：按住滑块让位、压暗开关](docs/interaction.png)

上面三张同尺寸同一点采样（1920×1200）：① 没开设置 `242,230,230`；② 打开设置、压暗开 `184,175,175`；③ 打开设置、压暗关 `242,230,230`——与①逐像素相同。按住滑块那一刻，面板与这层暗一起退到 `opacity: 0`，页面上看到的仍是 `242,230,230`。
- **玻璃** — 材质 7 项 + 边缘淡出/接缝模糊、流体板 5 项、装饰 3 项（见上节）
- **壁纸** — URL 或本地文件、不透明度、模糊度、清除；两套风格共用同一张图
- **恢复默认** — 常驻底部

页签选择与全部参数都写在本机，不上传任何数据。每个滑块右侧带一个数字框：两者共用同一条写入路径，不存在「拖了滑块数字框不跟」或反过来的不同步。

**分区** — 中栏只听「壁纸不透明度 / 壁纸模糊度」，任何侧栏滑块都碰不到它（这是本插件最容易被误解、也最花功夫的一条）。

设置写在 `localStorage["rill-industrial-skin:settings:v1"]`，页签记在 `localStorage["rill-industrial-skin:panel-tab"]`。

## 结构

```
dsh-rill-industrial-skin/
├── package.json          # dsh.bundle.patch + dsh.client{platform:web}
├── cordis.patch.yml      # host 侧那条 loader 记录
├── lib/
│   ├── index.js          # host 半边（无副作用，仅声明身份）
│   └── client.js         # 全部实现：CSS 变量层 / 注入样式 / 字标 / 设置页
├── locale/{zh,en}.json
├── icon.svg
├── tools/               # 四个自检脚本（harness / render-settings / verify-palettes / browser-check）
└── docs/
    ├── preview.png          # 工业态实机
    ├── settings.png         # 设置页 · 配色页签
    ├── settings-style.png   # 设置页 · 风格页签（工业 / 玻璃）
    ├── settings-glass.png   # 设置页 · 玻璃页签（17 项）
    ├── glass.png            # 玻璃态实机
    └── DETAIL.md            # 实现细节
```

浏览器半边是单文件、零构建：一个 `<style data-plugin="dsh-rill-industrial-skin">`、一组写在 `html` 与 `html body` 上的 CSS 变量（宿主的 `--dsw-alias-*` 声明在 body，只覆盖 html 不会生效）、三个槽注册。没有打包步骤，`git clone` + `pnpm add "link:..."` 即可用。

### 实现要点

- **只改结构色**：`--dsw-alias-label-*` 一类文字 token 被显式钉成白色，调色板只写 `bg / layer / border / brand / button-fill / interactive`。所以"配色不影响字体"是构造上的，不靠过滤。
- **壁纸独立成层**：往 body 插一个真实的固定图层 `div#rill-industrial-wall`（`position: fixed; inset: -8px; z-index: 1`，扫描线作为叠在它上面的 `repeating-linear-gradient`），工业态再把 `#root` 抬到 `z-index: 2` 盖住它；玻璃态则把 `#root` 降回 `position: static`，让壁纸、流体板与接缝带落在同一套负 z-index 里。这样壁纸与宿主自己的背景实现完全解耦。
- **明暗跟随**：`MutationObserver` 监听 `data-ds-dark-theme` / `class`，`matchMedia` 监听系统偏好，`storage` 事件同步多标签页；全部随 `ctx.effect` 清理。
- **可调不透明度是真透明**：降低某个区域的不透明度会把它的底色向背景淡出（`rgba` alpha），而不是降低整体 `opacity`——后者会把白字一起变淡。

## 兼容性

- 面向 DeepSeek Harness Web（`platform: "web"`）。
- 依赖宿主提供的两个 UI 包：`@deepseek-ai/dsh-client-ui-layout`、`@deepseek-ai/dsh-client-ui-settings`。
- 不依赖任何版本的 config 平面，因此跨小版本升级不需要改插件。
- 与其它皮肤类插件同时启用会互相覆盖：同一时间只启用一个。

## License

MIT

## 自检

发布前跑这四个脚本：

```bash
node tools/harness.cjs           # 槽注册 / 样式注入 / 变量写入 / 卸载清理（工业 + 玻璃两遍）
node tools/render-settings.cjs   # 真渲染设置页，逐页签抓渲染期抛错
node tools/verify-palettes.cjs   # 八套配色 × 深浅两档，核对真正落到页面的色值
node tools/browser-check.cjs     # 真 Chromium 里跑一遍玻璃风格，读回计算样式与像素
```

前三个是纯 Node，无依赖、不需要浏览器。第一个保证契约，第二个保证设置页不会白屏——静态检查发现不了组件里的 `ReferenceError`；第三个保证加新配色时原有几套的色值没被带偏（未声明 `accent2` 的主题必须精确回退到 `accent`，未声明 `ink` 的主题文字必须仍是纯白）。

1.4.0 起第一个脚本跑两遍：工业态与玻璃态各一遍。玻璃态额外断言 29 个玻璃变量、rim 的 5 段、三个挂载层，以及**玻璃段的选择器必须全部带 `data-rill-glass`**——写漏门控会静默污染工业风格，这条断言就是为了让它在提交前就报错。第二个脚本逐个页签渲染，并断言「滑块数 == 数字框数」，防止两边写串。

第四个脚本需要有 Chromium（自动找 Playwright 的 `chrome-headless-shell`，也可用 `RILL_CHROME=/path/to/chrome` 指定）。它把真插件 boot 进一个手搭的宿主骨架，逐条读 `getComputedStyle(el, '::before')` 回来的真值，再验六个行为面：辉光跟着指针、hover 打开的子菜单不被第一次点击收起、接缝带在空 gutter 时隐藏、鲸鱼真画出了像素、鼠标压上去时鲸鱼的像素确实变亮（alpha 总和至少 +20%）、按住滑块与「压暗设置背景」关掉时那层面板与遮罩确实退到 `opacity: 0` 又原样回来。骨架里刻意**不带任何 `data-rill-*` 钩子**（侧栏还照抄了宿主那层不透明底，不清理它薄纱滑块就是死控件）——插件必须靠 `stampHost()` 自己找盒子盖章，找错了这 44 项里就有四条会红。**它替不了人眼，但能替掉「我以为改了」**。

1.4.1 的教训值得单记一笔：1.4.0 的四条缺陷（接缝带被撑满整屏把正文糊掉、标题条没被标记、借用了别的插件运行时盖的属性名、输入卡与状态栏当成父子）**全都通不过骨架页的检测**，因为骨架是照着我自己的假设搭的。发现它们靠的是起一个真实 web 宿主（临时 profile）＋ CDP 连着 Chromium 逐层 bisect。自检脚本从此改成「桩表单里一个 `data-rill-*` 都不给」。
