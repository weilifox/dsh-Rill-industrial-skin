# 变更记录

## 1.5.1 — 2026-12-06

### 拖动滑块时隐藏设置面板

- 按住设置页里任意滑块（`input[type=range]`）时，整个 `[role="dialog"]` 面板降到 `opacity: 0`，背后的侧栏、卡片、壁纸实时可见；松手立刻恢复。只改透明度，不改盒模型、不挪位置，指针目标仍是原处的滑块头，拖动过程不会被打断（`lib/client.js` 的 `startSliderBlind()` + `[role='dialog'][data-rill-blind='1']` 规则）。
- 触发面刻意收窄：只认 range 的按住拖动。分段按钮、配色卡片、数字框都不触发——它们的效果看得见，不需要让位。
- 宿主给模态盖着一层 `rgba(0,0,0,.24)` 的遮罩（`.AnXs9G_mask`），面板透明后它还在，等于让人隔着一层灰看效果。按住时同时把遮罩一起抬到 `opacity: 0`，松手连同面板一起还原——同尺寸同一点实测：关闭设置 `242,230,230`、打开设置 `184,175,175`、按住滑块 `242,230,230`（与没开设置逐像素相同）。遮罩按结构取（面板父节点里除面板外的兄弟节点），不认 CSS Modules 的哈希类名。
- 兜底：拖到窗口外松手收不到 `pointerup` 时，`blur` 或 60s 看门狗会解除隐藏，不会把面板留在透明状态。
- 新设置项 `hideOnDrag`（默认 `true`），外观页签底部新增「交互 / interaction」分组，一行「拖动滑块时隐藏面板」可关。
- 新设置项 `dimSheet`（默认 `true`）：开启时设置页背后压一层暗（宿主那层 `rgba(0,0,0,.24)`），关掉后打开设置与平时一模一样——调明暗、调透明度时看到的才是真实亮度。实现在 `startPlainSheet()`：`MutationObserver` 盯着 `body` 的子节点变化，面板出现/消失时按需给遮罩打上 `data-rill-scrim="1"` 并抬到 `opacity: 0`，`dimSheet` 切回 `true` 立刻还原；透明兄弟节点（overlay 本身）跳过，不会连累面板自身。开关在外观页签「交互」分组第二行。
- 自检：`tools/render-settings.cjs` 的 appearance 断言补上这一行（3 → 5 个控件）；`tools/browser-check.cjs` 新增 8 项（按下隐藏 / 遮罩同时抬起 / 非滑块不触发 / blur 兜底 / 规则确实在样式表里 / 压暗关时遮罩抬起 / 透明兄弟不误标 / 压暗开后遮罩还原），36 → 44 项。
- 两个测试桩的 `ctx.effect` 原本只留最后一次注册的清理函数，多挂一个 effect 就会把 paint 的 teardown 挤掉；现改为收集全部 disposer 后倒序调用（`tools/harness.cjs`、`tools/browser-check.cjs`），与真实宿主一致。


### 曙绯改为玫瑰粉

用户发来一张玫瑰粉的参考界面，要求「把『曙绯』的颜色主题按照参考图片的颜色调整」。1.5.0 的曙绯是从「米白 → 粉珊瑚 → 玫粉」取的暖珊瑚，这次整条色轴平移到了玫瑰粉（色相约 348°），纸面、侧栏、实心底、纤维、水墨洗色一起动，机制一行没改。

- **取色换了参考**：深色档纸面 `#fee9df` → `#f2e6e6`、侧栏 `#fadbd0` → `#edcfcd`、第二表面 `#f3cac6` → `#e9cbcd`；浅色档纸面 `#fff4ed` → `#f7eeee`、侧栏 `#fdeae2` → `#f2d8d7`、第二表面 `#f8dad6` → `#eed5d7`。参考图正文底实测 `rgb(242,230,230)`、侧栏 `rgb(237,207,205)`，落地后两者分别为 `242,230,230` / `237,205,203`。
- **墨色加深**：`#3a1e26` → `#241218`（浅色档 `#301820` → `#1c0e13`）。参考图标题近黑 `rgb(13,0,1)`，原来的紫褐在粉纸上看作旧墨；实心底上的压字同样换成 `#241218`（对 `#f07e98` 约 4.9:1）。
- **实心底提亮到参考按钮色**：`plate` 深 `#e592a0` → `#f07e98`、浅 `#e18c9a` → `#ec7893`。参考图「New Session」按钮实测 `rgb(243,124,152)`，落地 `rgb(240,126,152)`；同一个 token 也是侧栏选中行的底色。`accent2`（发送键）`#e27698` → `#ee7292`（浅色档 `#ea6c8d`）。
- **纤维按配色染色**：`paperTile(seed, strength, fibre)` 多一个 `fibre` 参数，瓦片里的斑块 / 杂点 / 断纤维改用 `fibre.dark` / `fibre.light` 派生（`shade()` 调明度），缓存 key 带上染色值。曙绯是玫瑰线 `#b06876` + 暖白 `#fff6f6`，赭笺补 `#76562a` / `#fffaea`。原来是写死的暖棕，粉纸上读作脏灰。
- **水墨洗色变成变量**：CSS 里四处硬编码的 `rgba(60, 44, 22, α)`（控件底、选中态、描边）改成 `rgba(var(--rill-wash, 60, 44, 22), α)`，由 `paint()` 按配色写 `--rill-wash`；曙绯是 `74, 30, 42`。赭笺不声明，回退值就是原值，观感零变化。
- **流体板色相**：`fluidHue` 158（→ 15° 暖珊瑚）改为 131（→ 348° 玫瑰）。
- 自检同步（`tools/verify-palettes.cjs` 的 `DECLARED` / `INKED` / `PLATED` / `PLATE_INK`）。当前读数：`harness` ALL PASSED、`render-settings` ALL PASSED（配色页签 8 个色板）、`verify-palettes` 八套 × 两档全过、`browser-check` 36 passed 0 failed。
- 真宿主复核（1920×1200，`--profile glasscheck`）：`canvas rgb(242,230,230)`、`side rgba(237,205,203,0.9)`、`plate rgb(240,126,152)`、`accent2 rgb(238,114,146)`、`ink rgb(36,18,24)`、`wash 74, 30, 42`。
- README 里曙绯的四处取值与措辞同步（配色表、纸类说明、设置页图注）。

## 1.5.0

第八套配色「曙绯」。用户在参考色谱卡上选定了「晓」那一档（米白 → 粉珊瑚 → 玫粉），本轮按它的实际取值落进插件，并把几处原本写死给赭笺的东西泛化出来——不然新配色只有半套效果。

- **新增 `sunrise`（曙绯 / Sunrise Rose）**。浅色纸张路线，与赭笺同族但明显更粉：深色档纸面 `#feebe0`、侧栏 `#fadbd0`、正文墨 `#3a1e26`；浅色档是更白的一张（`#fff4ed` / `#fdeae2` / `#301820`）。强调色玫红（深 `#9e4860` / 浅 `#ac546c`），实心底玫粉（深 `#e592a0` / 浅 `#e18c9a`）。
- **发送键从暖橙换成玫粉**：`accent2` 深 `#e27698` / 浅 `#de6e92`。原来那一版沿用了赭笺的暖橙 `#d28c52`，压在粉纸上读作屎黄。发送键的 CSS 只吃 `--rill-accent2` 家族，所以这一改只动调色板数据，选择器一行没动。
- **纸系门控从「只认赭笺」泛化**：原来那 30 处 `[data-rill-theme="parchment"]` 全部换成 `[data-rill-paper="1"]`，由 `paint()` 在 palette 声明了 `paper` 时打上（`unpaint()` 移除）。不换的话，曙绯只有纸底色、没有实心选中的 plate、没有粉色新会话按钮、没有纸纤维——是半成品。设置里的「纸张纹理」组也改成按 `THEMES[theme].paper` 出现，文案改成「只在纸系配色（赭笺 / 曙绯）下出现」。
- **浅底玻璃基底掺色**：`const sheet = paleGlass ? [255,255,255] : tone.surf2` → `paleGlass ? mix([255,255,255], tone.surf2, 0.34) : tone.surf2`。纯白玻璃在浅粉纸上会与纸面糊成一片，看不出面板浮起；掺 34% 该配色的第二表面之后，侧栏板、输入卡、菜单都有了暖白倾向，边界重新立起来。深色底配色不受影响（`mix` 只走 `paleGlass` 分支）。
- **流体板可以按配色取色**：`fluidTones(hue, depth, mode)` 里的色相是绝对的（`hue + 217`），全局默认 `fluidHue: 320` 落在 177° 青绿——那是玻璃主题自带的颜色，压在珊瑚粉纸上像另一个产品的色偏。调色板现在可以声明 `fluidHue`，曙绯取 158（→ 15° 暖珊瑚）。它**只在滑块仍停在全局默认时生效**：用户一动滑块，自己的数字优先，滑块依旧保持「绝对色相」的语义，不会出现「拖了没反应」。
- 自检同步：`tools/verify-palettes.cjs` 加 `sunrise` 到 `THEMES` / `DECLARED` / `INKED` / `PAPERED` / `PLATED` / `PLATE_INK`；`tools/render-settings.cjs` 的配色页签断言加「曙绯」。当前读数：`harness` 77 个变量 / 玻璃 32-32 / `css bytes 55255`；`render-settings` 配色页签 92 节点、8 个色板；`verify-palettes` 八套 × 两档全打；`browser-check` 36 项全过。
- 真机复核（1440×900，`--profile glasscheck`）：工业态 `canvas rgb(254,235,224)` / `side rgba(250,219,208,0.9)` / `ink rgb(58,30,38)` / `accent2 rgb(226,118,152)` / `plate rgb(229,146,160)`；玻璃态另加 `columnPlate rgba(251,237,236,0.72)` + `blur(18px) saturate(1.04)`。与赭笺同框对照，两者一眼分得开（赭笺偏黄 `#f0deb2`，曙绯偏粉 `#feebe0`）。
- 顺带修掉 `verify-palettes.cjs` 里 `PLATE_INK` 的一条错值（`sunrise` 写成 `#261E12`，实际是 `#3A1E26`），脚本自己报了出来。
- 配色页签的提示语原来写死「文字始终保持白色」，八套里已有两张纸会把文字翻成墨色，改成「赭笺与曙绯是纸，文字会翻成墨色」。
- 三张设置页配图换成这一版在真宿主里的实拍（`settings.png` 八套色板 / `settings-style.png` / `settings-glass.png` 17 项），`docs/glass.png` 换成曙绯玻璃态首页（1600×1000）。`docs/settings.png` 最终用的是用户自己截的实机图（927×771，未缩放）。
- **收尾补的三处文字 / 数据失同步**（都是加配色时容易漏的：代码有断言兜着，散文没有）：`locale/zh.json` 与 `locale/en.json` 的 `themes` 表漏了 `sunrise`（配色选择器不读它，所以面板照样显示八套，但翻译映射少一条）；`package.json` 的 `description` 还写着「Seven desaturated palettes … 赭笺, the one paper palette」；`lib/client.js` 头注释写「type: white, always」，而实际已有两张纸会翻墨字。前两处一并把措辞改成「六套工业色 + 两张纸」。`tools/verify-palettes.cjs` 增加一条断言：两个 locale 文件的 `themes` 键集必须与 `THEMES` 完全一致（缺一个就红），避免下次加配色再漏。

## 1.4.5

两块玻璃贴边。侧栏玻璃板原来是一块 `inset: 8px 0 8px 8px` 的浮动卡片，会话标题条那块是 `inset: 4px 13px 0`——四边都留缝，看着像「玻璃没铺满」。现在两块都贴到窗口边缘、上下、以及彼此的接缝上。

- **侧栏玻璃板** `inset: 8px 0 8px 8px` → `inset: 0`，四个角全部改直角。贴窗口左缘时若留圆角，圆弧外那一条会露出更深的底色；上缘现在要与标题条相接，圆角会在接缝处留一个楔形缺口。
- **会话标题条玻璃** `inset: 4px 13px 0` → `inset: 0 13px 0 0`，圆角从四角 14px 改成只有右侧两角。左侧贴住侧栏玻璃板，顶部贴到窗口上边。
- **接缝只画一条线**：两块原本各自带 1px 描边，贴在一起就是双线。新增 `--rill-rim-edge`（`inset -1px 0 0`），侧栏与标题条的玻璃改用这条只在朝内容那一侧画的边；标题条的 `border` 整条去掉。
- 真机复测（1440×900）：侧栏 `x=0..6 @ y=400` 全是玻璃本色、`y=0..4` 与 `y=896..899` 无空隙；标题条 `y=0..3 @ x=600` 直接是玻璃；接缝处 x=279 只有一条高光、x≥280 立刻是标题条底色。
- `tools/browser-check.cjs` 新增四条：`sidebar plate is flush on all four edges`、`sidebar plate squares off where the header card meets it`、`header card is flush left and top, only the right side floats`、`header card draws one edge instead of a full outline`；`tools/harness.cjs` 增加 `--rill-rim-edge`（必须是单层 `inset`）。当前 36 项全过。
- `docs/glass.png` 换成这一版实拍（1600×952，玻璃态首页：侧栏整块玻璃 + 壁纸背景 + 合并后的输入卡）。
- 新增 `docs/settings-style.png`（941×602）：`风格` 页签的实拍，外观风格二选一 —— 这是 1.4.0 起的主入口，之前 README 里只有配色页签的图。
- `README.md` 修正「壁纸独立成层」那条：原写 `body::before` / `body::after`，实际是 `div#rill-industrial-wall` 固定层 + 叠在上面的 `repeating-linear-gradient` 扫描线；「结构」补 `tools/` 与 `docs/` 的完整清单。

## 1.4.4

粒子鲸鱼回滚。1.4.3 那版改得不对，这次退回 1.4.0 的原始画法，只额外加一圈「鼠标掠过时提亮」。

- **绘制退回 1.4.0 原样**：逐粒子 `fillRect`、尺寸 `Math.max(1.1, 0.06 * scale * dpr)`、`mouseWorld.y` 恒 0（原版的推力与光照行为）。分桶那套（约 3.5k 点按量化颜色分组、每桶一条 path）整段删掉——它确实省了绘制调用，但把点画成了圆头，观感上整只鲸鱼变成一片圆点云，反而不像原来那版。

- **新增：鼠标掠过粒子时局部提亮**。读一个独立的 `pointerWorld`（x/y 都跟随真实指针，世界单位），距离小于 `MOUSE_GLOW_RADIUS = 2.2` 的粒子按 `smoothstep` 拿到 0..1 的 `hot`，同时抬 alpha（封顶 1）与颜色（往白偏）——在 `lighter` 混合下就是一圈发光。指针推力与光照仍吃原来的 `mouseWorld`，所以形状与明暗跟 1.4.0 一模一样，只有指针附近会亮。

  真机读数（660×660 画布，`fluid:false`、`veil:0.05`）：指针在角落时 `lit=24007 sumA=784301 maxA=54`；指针压在鱼身上时 `lit=25922 sumA=2121517 maxA=255` —— 亮度总和 ×2.7，不透明区域只多 8%，说明是提亮不是变大。

- **自检**：`tools/browser-check.cjs` 新增一条 `whale brightens under the cursor` —— 先把指针挪到角落读一次画布 alpha 总和，再挪到鱼身读第二次，要求至少 +20%。这条被刻意排到整套断言的最后（外层 2600ms），因为鲸鱼有 2.5s 的聚合动画、提亮量乘了 `assembly`，在 1 秒时测几乎读不出差值。现在 33 项全过，实测 `alpha sum 431279 -> 1167131 (171%)`。

## 1.4.3

三条都是真机上看出来的问题，其中两条不是「没做」而是「做了但看不见」。

- **侧栏薄纱与模糊度是死控件**。滑块写了值、变量也写进了 `<html>`，但像素几乎不动——宿主的侧栏列里自己有一层不透明底板（`div.wtg9ga_root.wtg9ga_quietBars`，`rgba(11,17,27,0.9)`），正好压在玻璃板上面。实测把薄纱从 0.15 扫到 0.98，同一个采样点只变了三级。现在 `stampHost()` 会在每次盖章时扫一遍侧栏列，凡是**几何覆盖住列的 70%×70%、且背景不透明**的 `div` 一律打上 `data-rill-sheet="1"` 并在玻璃态下清空背景——按盒子找，不认哈希类名（类名每个宿主版本都在变）。真机复测：0.15/0px 时侧栏透出青绿流体板，0.95/30px 时是一块密实深底。

- **粒子鲸鱼的粒子是方形的**。原来画的是 `fillRect` 的实心方块，逐点看去是一个像素格。改成 `arc()` 圆点，直径保持原来的 `0.06 * scale * dpr`（660px 画布上约 4.4px）——试过把点压到 2.5px，颗粒太小、鱼形反而组不起来，所以尺寸回到原值，只改形状。绘制按量化颜色分桶、每桶一条 path，一帧几次填充。真机读数：`lit=19398 ratio=0.045 blobs=1190 medianDiam=4.37`。**这条在 1.4.4 被整段回滚**——分桶版把点画成圆头之后，整只鲸鱼读起来像一片圆点云，轮廓不如原版。

- **「子菜单」这个词没人看得懂**。功能一直是好的（实测 `menuOpacity` 0.2 与 0.96 并排截图差异明显），但控件名字叫「子菜单不透明度」，没人知道指的是输入框右下角的 `Select model`。改名为「菜单与弹层不透明度」「菜单点击保持」，README 与 DETAIL 里点明 `Select model` / `Full access` / 会话行的 `⋯` 都是这一族。

- **自检**：`tools/browser-check.cjs` 的桩照着真宿主补上了那层不透明侧栏底（不补的话薄纱滑块永远测不出问题），新增「侧栏底板被清空」与「鲸鱼点阵密度 `lit > 8000`」两条断言，现在 32 项全过。

## 1.4.2

三条都是「玻璃已经能用了，但还没调到位」的观感问题，各对应一个真实的实现缺口。

- **标题条玻璃左右漏边**。会话标题条的玻璃画在 `header::before` 上，原来的 `inset: 6px 16px 0` 比 header 的内层盒窄、也比它的上边缘低，于是圆角之外会露出一小截宿主直角底色。改成 `inset: 4px 13px 0`——左右各多盖 3px、顶部多盖 2px，玻璃卡的边缘整条压在 header 盒外面，看不出接缝。
- **侧栏补上自己的薄纱与模糊度**。1.4.0 里侧栏玻璃板与会话卡共用 `--rill-glass-card` 与 `--rill-blur`，两个滑块一起调，结果侧栏要么太透看不清会话标题、要么整块发灰。现在侧栏有独立的两条：`sideVeil`（默认 0.72，落在可读那一侧）与 `sideBlur`（默认 18px），对应变量 `--rill-side-veil` / `--rill-blur-side`，只影响 `[data-slot="sidebar"]::before`。
- **流体板改成盖在壁纸之上**。原来 `ensureFluidLayer()` 把流体层插在壁纸**之前**，于是「开着流体板」其实意味着「壁纸优先、流体板只在没壁纸时才看得见」，开关的语义是反的。现在流体层挂在壁纸之后（同为负 z-index，DOM 顺序决定先后），**开启 = 在壁纸上一层、覆盖壁纸；关闭 = 露出壁纸**。同时补上 `--rill-fluid-opacity` 的消费——这条变量从 1.4.0 起就在 paint 里写，但 CSS 从来没有引用过，「流体不透明度」是一项死控件；现在 `#rill-fluid-layer` 直接吃它，并带 240ms 过渡。
- **自检同步**：`tools/harness.cjs` 的 glass 变量清单加两条，并新增「流体层必须排在壁纸之后」的断言；`tools/render-settings.cjs` 的玻璃页签从 15 项控到 17 项；`tools/browser-check.cjs` 补四条——侧栏的底色必须不同于会话卡的底色（证明它换了 token）、标题条玻璃卡的 `inset` 确实外扩、流体层带不透明度、流体层在 DOM 里排在壁纸之后。当前 29 项全过。
- **`docs/glass.png` 与 `docs/settings-glass.png` 都换成 1.4.2 的实拍**：前者 1440×900，跑在临时 profile 起的真 web 宿主里走 CDP 截图；后者是玻璃页签的 17 项控件（880×957，徽标 v1.4.2）。

## 1.4.1

这一版修的全是「骨架页看不出、真宿主一跑就露」的问题。1.4.0 的自检跑在自己手搭的宿主骨架上，而骨架里的 `data-dsh-inputbar` / `data-dsh-stats` / `data-dsh-surface` / `data-dsh-add` 这些钩子其实**不是宿主契约**，是社区皮肤 Aqua 在自己的 `seam-stamper.ts` 里运行时盖章出来的。stock DSH 里这四个属性一个都不存在，于是玻璃态在真宿主里半残；用真宿主 + CDP 逐层 bisect 才定位清楚。

- **会话正文在玻璃态下整片糊掉（最严重）**。根因不是 veil，是**接缝带的尺寸算错了**：`startEdges()` 在启动时把 `scroll` / `header` / `dock` 的监听与 `ResizeObserver` 绑在首屏那几个节点上，而打开一个会话会把整棵会话子树换掉——之后所有几何都对着已离屏的旧节点算，`dock.bottom` 读成 0，脚部接缝带被撑到整个中栏高（实测 1160×901，带 `blur(20.4px)`），把正文全糊了。修法：每帧先重新解析节点身份，身份变了就重绑 `scroll` 监听与 `ResizeObserver`；`MutationObserver` 从「只看 body 属性」扩成 `childList + subtree`；两条接缝带各加一道 `GUTTER_MAX = 160` 防呆——量出来的缝比这还大就说明量早了，直接隐藏而不是糊满屏。
- **标题条一直没被标记**。同一个根因：`markChrome()` 只在 body 属性变化时被调用，而换会话属于子树变化。现在有一个共享的 `restamp()`（rAF 合并），子树一变就重跑盖印 + `markChrome()`。
- **自己盖印，不再借 Aqua 的属性名**。新增 `stampHost()`：用结构而非哈希类名找盒子——输入区根 = `div:has(> [data-composer-card])`、加号珠 = `[data-composer-card] button[class*="add"]`、状态栏 = `[data-composer-stat]`、新会话按钮 = `button[class*="newSession"]`，分别打上 `data-rill-inputbar` / `data-rill-add` / `data-rill-stat` / `data-rill-surface`。CSS 全部改吃这几个自有属性。
- **输入卡与状态栏的合并改成按兄弟关系判断**。宿主里 `[data-composer-card]` 与 `[data-composer-dock]` 是**兄弟**（同在 `GRgSLq_root` 下），不是父子，原来那条 `[data-dsh-inputbar] [data-composer-dock]` 永远命不中。现在写作 `div:has(> [data-composer-card]):has(> [data-composer-dock]) > [data-composer-card]::before`，dock 侧的规则不再需要祖先前缀。
- **`docs/glass.png` 换成真宿主实拍**（1440×900，跑在临时 profile 起的 web 宿主里，走真实 DSH 渲染），并在 `tools/browser-check.cjs` 里补三条盖印断言（输入区根 / 加号珠 / 状态栏必须被 `stampHost()` 打上自有属性）——自检的桩表单现在故意不带任何 `data-rill-*`，逼插件自己找。当前 24 项全过。
- **踩坑记录（写进脚本注释）**：CDP 的 `Runtime.evaluate` 里 JS 字符串写 `\\n` 会被转义层吃掉，改用 `String.fromCharCode(10)`；`--port 1719` 是 Chrome 受限端口，会 `net::ERR_UNSAFE_PORT`；headless-shell 无合成器，rAF 必须打桩。

## 1.4.0

- **新增「外观风格」二选一：工业 / 玻璃**，同一份实现里两套皮肤互斥生效。设置页顶部多五个页签（风格 / 配色 / 外观 / 玻璃 / 壁纸），页签选择记在 `localStorage["rill-industrial-skin:panel-tab"]`；配色与壁纸两套共用，切风格不丢配置。玻璃侧的来源是社区皮肤 `dsh-client-ui-aqua`（v2.0.6）的云母玻璃视觉，按功能面重新实现，不引依赖、不加构建步骤。
- **玻璃材质（对应 Aqua 的 A 组）**：`html[data-rill-glass="1"]` 是第二道门控，与 `data-rill-industrial="on"` 叠加。会话区改为一层薄纱 veil（`::before` + `backdrop-filter`），列容器本身不挂 `backdrop-filter`——否则它同时成为 fixed 后代的 containing block 与 backdrop root，子元素的 blur 会全部失效。`--rill-rim` 是统一的玻璃边缘配方（1px 描边 + 左上高光 + 右下暗边 + 上下两段 6px 内阴影，共 5 段），浅底与深底各一套取值。圆角语言按 Aqua：14px 面（菜单/弹窗/气泡/代码块）、10px 控件、24px 输入卡。
- **输入框与状态栏合并成一整块玻璃（A5）**：卡片本体透明，玻璃画在 `::before`（24px 圆角），合并态下卡片只保留上两个圆角、下边描边透明，dock 的 `::before` 接下两个 16px 圆角；状态栏（运行时盖印的 `[data-rill-stat]`）的边框、底色、阴影、blur 全部归零，读作同一块面上的第二行。玻璃不放元素自身也有一层理由：元素自身带 `backdrop-filter` 会困住别的插件挂的 fixed 下拉框。
- **流体板背景（B6/B7/B8/B9）**：WebGL2 两 pass —— quarter-res 的流场注入 + 全分辨率显示 pass（domain-warp 噪声 + `u_swirlIterations` 次旋流迭代 + 三色 `blend_multi`）。色相/深浅按 Aqua 的 `fluid-tones` 公式从 HSL 推三色（`HUE_BASE = 217`），默认 320° / 25%。站点策略照抄 Aqua：触摸设备与 Windows 不注册鼠标 feed（本机就是 Windows，所以流体板默认只做自走，交互靠按钮涟漪）。30fps、dpr 上限 1.5、`prefers-reduced-motion` 只渲一帧。
- **粒子鲸鱼（D22）**：60×60 离屏采样本插件自己的鲸鱼 path 取亮度图，5×5 邻域去孤立点、3×3 邻域算边缘系数，逐粒子按 Aqua 的公式（`assembly` 三次缓出、尾摆、`lighter` 混合、双光源 `vLight`、`shimmer`）绘制，30fps。
- **鼠标辉光（D25）**：给新会话按钮 / 加号珠 / 输入卡（运行时盖印的 `[data-rill-surface]` / `[data-rill-add]`）挂一层 `z-index:-1` 的 radial 渐变，`pointermove` 用 rAF 合并，document 级事件委托。
- **边缘淡出与接缝模糊带（C20/C21）**：四个 fixed 层。接缝带只做 blur、不填充、不加 mask；`--rill-scroll-lift` 由 `scrollport.top - header.top` 的增量收敛得到（`|delta| < 1` 时跳过，避免和 ResizeObserver 打架），滚动口据此让出 `margin-top` 交叠到标题条下方。z 层级：transcript 7 层之上是 seam/fade（7），玻璃面 8。
- **子菜单点击保持（C19）**：`[aria-haspopup="true"][aria-expanded]` 的 opener 在「hover 刚打开」那一刻被 arm，随后在 capture 阶段吞掉第一次 click，避免子菜单刚展开就被收起。
- **子菜单/弹窗玻璃（C18/A4）**：`[role="menu"|"listbox"|"tooltip"]` 用 `--rill-glass-menu`（不透明度可调，默认 96%）+ 14px 圆角 + rim + blur；`[role="dialog"|"alert"]` 用页面档模糊。侧栏里开着 dialog 时侧栏自身的 `::before` 关掉 blur——否则 fixed 遮罩会被侧栏的 backdrop 重新锚定到列宽。
- **玻璃侧新增 15 个开关/滑块**（1.4.2 追加侧栏薄纱与侧栏模糊度，共 17 项）：磨砂度、会话薄纱、会话模糊度、页面模糊度、子菜单不透明度、边缘淡出、接缝模糊、流体板、流体色调、流体深浅、流体不透明度、交互涟漪、粒子鲸鱼、鼠标辉光、子菜单点击保持。只在玻璃风格下生效；工业风格时值照存，切过去立刻生效。
- **每个滑块旁边多一个数字框**：滑块与数字框共用同一个 `commit`，不存本地 state，所以不会出现两个控件的值互相追着改的问题；数字框按 `min/max` 收口，非法输入回退到当前值。
- **直角重置与玻璃圆角的关系要显式处理**：工业侧原来那条 `html[...] *, *::before, *::after { border-radius: 0 !important }` 会把玻璃的 14/24px 圆角全灭。现在两条重置都收窄成 `html[...]:not([data-rill-glass]) *`，`text-shadow: none` 同理（玻璃侧要留 1px 文字光晕）。
- **`#root` 层级分叉**：工业版把 `#root` 抬到 `z-index:2`，盖住固定壁纸层；玻璃版必须把它降回 `position:static`，否则 seam/fade 层没有机会落在 transcript 与玻璃面之间。
- **自检补玻璃面**：`tools/harness.cjs` 现在跑两遍（工业态 / 玻璃态），玻璃态额外断言 29 个 glass 变量、rim 的 5 段、三个挂载层（`#rill-industrial-wall` / `#rill-fluid-layer` / `#rill-whale-holder`）、以及**玻璃段的选择器必须全部带 `data-rill-glass`**（豁免 `#rill-fluid-*` / `#rill-whale-*` / `.rill-*` 自有控件），防以后写漏门控污染工业态。`tools/render-settings.cjs` 逐页签渲染并断言「滑块数 == 数字框数」。
- **真浏览器验过，且沉淀成脚本**：新增 `tools/browser-check.cjs` —— 自动找 Playwright 的 `chrome-headless-shell`（或读 `RILL_CHROME`），把真插件 boot 进手搭的宿主骨架，逐条读 `getComputedStyle(el, '::before')` 的真值，再验四个行为面（辉光跟指针、hover 打开的子菜单不被首次点击收起、接缝带在空 gutter 时隐藏、鲸鱼真画出像素）。当前 21 项全过。读数示例：玻璃态 sidebar `rgba(33,45,62,0.5)` / 14px / `blur(18px) saturate(1.04)`，composer 24px，dock 下两角 16px，stats 全透明；鲸鱼 486×486 / 重像素 14678；scrollport `margin-top:-46px`。**坑记一笔**：headless-shell 里 `requestAnimationFrame` 永不触发（加 `--run-all-compositor-stages-before-draw` 等开关也无效），所以脚本第一件事就是把 rAF 打桩到 `setTimeout`；流体画布的像素读回全 0 是 `preserveDrawingBuffer:false` 的正常现象，截图里看得见，因此脚本只断言 canvas 存在与尺寸，不断言内容。
- **文档配图换成本版实拍**：`docs/settings.png` 换成五页签版（徽标 1.4.0），新增 `docs/settings-glass.png`（玻璃页签 15 个控件）与 `docs/glass.png`（玻璃态工作区：合并输入区、浮起标题条、流体板背景）。

## 1.3.6

- **修好会话标题条（第 3 次，这次找到了真因）**：前两版都在猜类名。真实情况是——标题条是宿主渲染的 `<header class="an3WzG_header">`，这个哈希类名里**根本没有 `_header_` 这个子串**（`"an3WzG_header".indexOf('_header_') === -1`）。于是 `markChrome()` 里 `[class*="_header_"]` 的候选过滤把它全部筛掉、一个都没标记；CSS 里 `[data-slot="conversation.header"] > [class*="_header_"]` 也一个都没命中。两处同时空转，标题条就只能是透明的。现在改成从槽锚点走到它里面的 `<header>`：CSS 用 `[data-slot="conversation.header"] > header`，JS 用 `header[data-window-drag], [data-conversation-header-leading]` 加 `closest('header')` 兜底，不再依赖任何类名哈希。
- **槽锚点本身不能承载背景**：`scoped-slots.tsx:1319` 的 `ANCHOR_STYLE = { display: 'contents' }`——锚点没有盒子，把 `background-color` 打在 `[data-slot="conversation.header"]` 上永远看不见。这条规则已从填充列表里删掉，注释也改写成这个事实，避免以后又照着它改。
- **透明规则相应收窄**：只清 `[data-slot="conversation.header"] header > *` 与页签条那几个容器（`tabHost` / `tablist` / `data-conversation-tabs`）以及 `conversation.session.header` 及其子层，不再用能匹配到填充层自己的通配。
- **自检补回归断言**：`tools/harness.cjs` 现在会检查最终 CSS 里没有 `[class*="_header_"]`、并且必须含 `[data-slot="conversation.header"] > header`，否则直接失败。这个 bug 让标题条消失过两次，不能只靠肉眼。
- **文档配图换成本版实机截图**：`docs/preview.png`（深色壁纸下的工作区）与 `docs/settings.png`（设置页，七套配色齐全、徽标 1.3.6）都换成本版实拍；此前那张设置页截图还停在 v1.2.1 的五套色板。

## 1.3.5

- **会话标题条恢复成一整块不透明台面**：1.3.4 为了让页签条不出现第二条杠，把 `_header_` 一律刷成透明，结果把承载填充的那一层也清掉了，整条标题带露出壁纸。现在填充只落在**一个盒子**上（`conversation.header` 槽锚点 + 它下面那个 `_header_`），页签条、`tabHost`、`tablist`、`conversation.session.header` 及其子层才是透明的那些。
- **`markChrome()` 改为按"谁装着页签条"选靶子**：原来取"高度 ≤100 且最短的那个 `_header_`"，会挑中带子里某个工具行而不是带子本身，标记打错位置时填充也就落错位置。现在优先 `querySelector('[data-conversation-tabs], [role="tablist"]')` 命中的那个（阈值同时放宽到 220，给标题行 + 页签条留够高度）。
- 标题条底部细线改用 `--rill-line`，与纸上其他分栏线同族。

## 1.3.4

- **深羊皮橙减淡 30%**：`plate` 由 `#9C5F1E` / `#965A1B` 提到 `#BA8F62` / `#B68C5F`（向白混 30%），块上文字从奶白反过来改回墨色 `#261E12`——减淡后白字只剩 2.9:1，墨字 5.63:1 / 5.41:1。观感从"深色板"变成"同一张纸上压出来的一道浅赭印"。
- **会话标题条并成一条**：标题行与视图页签原本各画各的底色（页签条的 `_tabHost_` 自带一层），读起来是上下两条杠。现在只有整条标题条本体承载填充与纸纤维，内部所有层（标题行、页签条、`[role="tablist"]`、`[data-conversation-tabs]`）一律透明，`> :not([data-rill-chrome])` 保证不会把打了标记的整条自己也清掉。
- **标题条带上与左侧栏同源的纸纤维**（`--rill-paper-tex`），其余六套配色该变量为 `none`，无变化。
- **修 `--dsw-alias-label-dimmed` 指错**：它被误接到 `--rill-plate`（会变成一块橙底），改回 `--rill-ink-3`；它其实是个文字色 token。

## 1.3.3

- **接入 20 个之前没管的"浅起面" token**：新会话按钮、右上「费用明细」chip、卡片、菜单、气泡、浮层底这些位置原先直接吃宿主的中性灰（`--dsw-static-neutral-bluish-750/800`，即 `#43454A` / `#353638`），在暖纸上就是一块冷灰板。现在赭笺下它们统一指向新变量 `--rill-plate`（深羊皮橙）与 `--rill-surface/-2`，其余六套配色一个 token 都不动（`--rill-plate` 解析为 `transparent`）。
- **深羊皮橙成为"选中/主按钮"的实心底色**：`plate` 深色档 `#9C5F1E`、浅色档 `#965A1B`，配奶白字 `#FDF9EC`（4.90:1 / 5.33:1）。侧栏的选中行、新会话按钮、费用 chip 三处都用它，和 1.3.2 的赭橙 `#C6842E` 分两层——浅的那层做强调描边与选区，深的那层做实心底。
- **工作区文件夹与会话行改为实心高亮**：原先 hover/选中走 `--dsw-alias-interactive-bg-hover`（18% accent 淡洗），在纸上几乎看不见。现在 `projectRow` / `sessionRow` / `panelRow` / `panelEntry` 的 hover、`menuOpen`、`_selected` 全部是深羊皮橙实心块，块内文字（含图标与后代）一并翻成奶白，避免墨字压在深底上。
- **选中行左侧 3px 描边改用 `accent2`**：底色已经变深，再用深赭 `#7A582A` 描边会糊在一起。
- 文档：`--rill-plate` / `--rill-plate-ink` 进变量表与配色段；自检脚本新增两条断言（非 `PLATED` 配色 `--rill-plate` 必须是 `transparent`、`PLATED` 配色必须是声明的深橙 + 奶白字）。

## 1.3.2

- **配色退回 1.3.0 的暖纸版**：灰砂纸那一版整屏读作灰板，太冷；纸色回到深色档 `bg #F0DEB2 / side #E8D19E / surf #F8ECCE / surf2 #DBC088`，浅色档 `#FAF4E1 / #F4EBD3 / #FDF9EC / #E3D5B4`，文字仍是墨色（`#261E12 / #221B10`）。
- **高亮从炭黑改成土黄偏橙**：1.3.1 的选中行是炭黑实心块，而这一版的文字恰好也是墨色——深灰底盖深灰字，选中项的标题完全看不见。现在 `accent2` 是赭橙 `#C6842E / #CE8C34`，选中行是整条赭橙实心配左侧深赭描边 `#7A582A`，墨色字压在上面 5.28:1 / 5.82:1，既在纸的色系里又读得清。发送键同步吃这个色。
- **正文的选区与代码段高亮保持浅土黄**：`--rill-code-selected` 在纸类配色下改为由 `accent2` 向纸色混 0.26 得到（约 `#E2C484`），墨色字压上去 9.8:1；另给 `::selection` 显式声明，不依赖宿主的默认蓝。
- **去掉页底方格纸**：上一版在 `html` 上压了 32px 制图网格（`--rill-page-tex`），这一版随手感一起撤掉——纸就是纸，壁纸透过来就是原图，没有任何叠加层。变量一并删除。
- **纸纤维染色回到暖棕**（`rgba(118,86,42,·)` / `rgba(255,250,234,·)`），灰纸时代的中性灰在暖纸上会显脏。
- 保留 1.3.1 的两处纯修复：壁纸前的雾层（`centerAlpha` 下限归零 + `layerAlpha` 保卡片底）与 18 个 `markdown-/menu-/toast-/tooltip-/scrollbar-` token 的接管——它们跟配色取向无关，黑块到哪一版都是黑块。
- 对比度实测（墨色）：深色档 6.28–8.17:1（最差 surf2 5.04），浅色档 7.90–11.30:1；选中行墨字 5.28 / 5.82；浅土黄选区墨字 9.76 / 10.55。

## 1.3.0

- 新增第七套配色 **赭笺 / `parchment`（Ochre Folio）**：从一张羊皮纸参考图取色后低饱和化，深色档是旧纸 `bg #F0DEB2 / side #E8D19E / surf #F8ECCE / surf2 #DBC088`，浅色档是新纸 `#FAF4E1 / #F4EBD3 / #FDF9EC / #E3D5B4`，强调色 `#7A582A / #8A6A34`，火漆红 `#963A26 / #A8462C`。
- **首个翻转文字色与外观档的配色**：新增可选的 `ink` 与 `scheme` 字段，未声明的调色板保持纯白文字、观感与 1.2.5 完全一致；`parchment` 声明墨色（`#261E12 / #221B10`）并把 `color-scheme` 切到 `light`，因为它在两种外观下都是浅色纸面，白字对比度不到 3:1，原生控件也只有跟着切才不会半白半黑。停用时 `unpaint()` 一并清掉 `color-scheme`。
- **纸纤维纹理**：左侧栏与右侧栏叠一层运行时生成的 192×192 无缝瓦片（`--rill-paper-tex`）——三团不规则斑块 + 细杂点 + 断纤维三层，按「纹理强度」实时合成，带 alpha 所以不挡侧栏不透明度滑块。只有声明 `paper` 的配色会生成，其余配色解析为 `none`。
- 设置页新增「纸张纹理 / paper」分组（仅赭笺可见）：纹理强度 0–100%，滑块内部乘 1.15 再封顶——默认 70% 的颗粒度与参考纸基本一致（每通道标准差 4.2 对 4.4），往右更旧。
- 赭笺下的浅色系控件（按钮、分段控件、输入框、壁纸缩略图、滚动条）换成墨色淡洗——白洗在纸上会消失。
- `locale/*`、README 配色表与自检说明、`docs/DETAIL.md`、`tools/*` 断言同步到七套配色。

## 1.2.5

- 暮紫换回**第一版取色**：底色保留画面原本的靛蓝（色相 231–234°），只有强调色偏紫（253°）。1.2.4 那版把底色也推到 252°，实际用起来会觉得整块屏幕都发紫，故退回。
- 深色 `bg #12162E / side #0C0F22 / surf #262E50 / surf2 #343E66`，浅色 `#3A3660 / #302C52 / #484272 / #585086`；强调色 `#A294D4 / #BAB0E4`，青绿 `#6EBEBA / #8CD0CA`。
- 深色底在取色原值（`#0E1023`）基础上抬了两档：原值下中栏与左右侧栏几乎同黑，分区看不出来；抬到 `#12162E` 后中栏比侧栏亮一档，色相不变。
- `accent2` 机制与其余五套配色不变。

## 1.2.4

- 新增第六套配色 **暮紫 / `violet`（Dusk Violet）**：从《鸣潮》启动画面取色后低饱和化，色相 252°（现有「深蓝」在 210–216°，故两者不再雷同）；深色 `bg #201C3E / side #16132C / surf #2E2857 / surf2 #3E3672`，浅色 `#383062 / #2C2550 / #463C78 / #5A4E94`，强调色 `#9C8DD6 / #C4B8EE`。
- 新增 `accent2` 概念：可点控件专用色。`violet` 声明青绿（深 `#6CC2BC` / 浅 `#8CD0CA`），只作用于发送键与焦点环；**其余五套主题未声明，`accent2` 回退为 `accent` 原值，观感与 1.2.3 完全一致**。
- 发送键新增 `--rill-key-ink`：声明了 `accent2` 的主题用深色箭头（浅底青绿上白字对比不足），其余仍为白色。
- `locale/zh.json`、`locale/en.json`、README 配色表、`docs/DETAIL.md` 变量表同步。

## 1.2.3

- 安装说明改为**登记成 profile 的 link 依赖**（`pnpm add "link:<源码路径>"`）：只建 junction 只写 `dsh.profile.bundles` 的话，插件能加载，但插件页面会把它判成内置插件、没有卸载和更新入口——插件页读的是 profile `dependencies`，`bundles` 只决定加载。
- `docs/DETAIL.md` 第 1 节补「为什么必须是 link 依赖」与两处状态错位的说明；第 2 节槽位契约修正为实际实现：`inject: ['slots']`、`name` 必须是槽键、遮蔽用 `priority: -1`、list 槽必带 `id`，并补上此前漏掉的 `sidebar.brand.name`。
- README 增「卸载」小节，写明「停用外观」与「正式卸载」是两回事。

## 1.2.2

- README 增加设置页截图 `docs/settings.png`（891×579，71 KB），排在实机图之后，标注五套配色与四区滑块。

## 1.2.1

- README 首图换成实机截图 `docs/preview.png`（1600×952，528 KB），删除手绘的 `docs/preview.svg`。

## 1.2.0

- **包名改为 `dsh-rill-industrial-skin`**（与生态内 `dsh-purge` / `dsh-cost-meter` 等保持一致）：`package.json` 的 `name`、`lib/index.js` 的 `name`、`cordis.patch.yml` 的 `id`/`name`、`lib/client.js` 的模块 id 与 `PKG` 常量一起改；仓库地址同步为 `weilifox/dsh-Rill-industrial-skin`。
- 升级提示：profile 的 `node_modules` 目录名与 `dsh.profile.bundles` 里的条目要一起换成新名，旧名需移除，否则会重复加载。
- **存储键故意保留 `rill-industrial-skin:settings:v1`**，改名后老用户的主题、壁纸、各滑块设置不会丢。

版本号双写于 `package.json` 与 `lib/client.js` 的 `const VERSION`，设置页徽标显示后者——升级后若徽标没变，说明页面还在跑旧模块，`Ctrl+R` 刷新即可。

## 1.1.4

- 设置页标题改为「Rill工业风皮肤」（`lib/client.js`、`locale/zh.json`、README、docs 同步）。
- 清理开发期副产：profile 内的临时备份与热重载注释、Temp 里的临时脚本；自检脚本迁入 `tools/` 并改为相对路径。
- 文档补齐四个分区变量（`--rill-a-*`）与自检说明。

## 1.1.3

- 修：拖动壁纸滑块时，会话标题条那条带子跟着变色。此前给标题条的子层写了 `> * { background: transparent }`，透明后露出中栏底色；改为标记元素、slot 锚点、锚点内 `_header_` 后代与锚点子层**全部实心上色**。

## 1.1.2

- 会话标题条的 `_header_` 命中阈值收紧到 ≤100px，并让锚点自身也上色（引入 1.1.3 要修的问题）。

## 1.1.1

- `markChrome()` 改为在 slot 锚点内按高度挑**最小**的 `_header_` 元素打 `data-rill-chrome="1"`，CSS 不再使用宽通配。
- 底栏补 `[data-shell-bottom]` 与子层透明；发送键选择器扩展并强制方形尺寸与居中。

## 1.1.0

- 不透明度拆成四个独立滑块：左侧栏 / 右侧栏 / 底栏 / 会话标题条（`alphaSide` / `alphaRight` / `alphaBottom` / `alphaHeader`）。
- 共享层级底色（`--rill-field` / `--rill-surface`）改由中栏 alpha 派生，侧栏滑块不再影响中栏。

## 1.0.10

- 修：设置页整块空白。删除诊断块时连带删掉了 `pct` / `px` 两个格式化函数，组件渲染抛 `ReferenceError`。
- 新增 `tools/render-settings.cjs`：真执行 SettingsPage 的自检，补上静态桩测试的盲区。

## 1.0.9

- 会话标题条改用 `data-rill-chrome="1"` 精确标记；设置页文案精简（去掉状态提示行、"诊断遮挡层"按钮与 localStorage 字样）；壁纸不透明度滑块方向改为「越往右越清楚」。

## 1.0.8

- 修：壁纸被整窗底色挡死。`.frame` 保持不透明的标题条色，同时把 `[class*="frame"]` 的背景清透明，让壁纸层透出来。

## 1.0.7

- 标题栏（`.frame::before`）单独使用 `--rill-title`，恒 100% 不透明。
- 右侧栏、底栏、会话标题条划入侧栏 alpha。

## 1.0.6

- 首次分区：中栏 `--rill-center` 只听壁纸不透明度，侧栏 `--rill-side` 听工作区不透明度；壁纸模糊改为 X＋Y 双向。

## 1.0.5

- **关键修复**：`--dsw-alias-*` 由宿主声明在 `body` 上，此前只覆盖 `html` 导致配色完全没生效。映射同时写到 `html[data-rill-industrial="on"] body`。

## 1.0.4

- 品牌字号 12px → 14px；新增「诊断遮挡层」按钮（后于 1.0.9 移除）。

## 1.0.3

- 壁纸从 `body::before` 负 z 伪元素改为真实固定图层 `#rill-industrial-wall`（`z-index:1`），`#root` 抬到 `z-index:2`。

## 1.0.2

- 字标并入 `sidebar.brand.mark`（`sidebar.brand.name` 槽容器极窄，会把文字压到 0 宽）。
- 壁纸缩略图缩到 74×46；新增不透明画布 `--rill-canvas`。

## 1.0.1

- 新增皮肤启用开关；壁纸改为 canvas 压缩管线（长边 1920 / JPEG 0.82 / 超 2.5 MB 逐级降质），修复大图静默失败。
- 鲸鱼改用宿主 favicon 的官方 path；文案 `DEEPSEEK HARNESS`，去掉会把它藏掉的 76px 容器断点。
- 侧栏 hover / 选中改吃强调色，文字仍恒白。

## 1.0.0

- 首发：全直角、深蓝工作区、白字、五套低饱和配色、壁纸、毛玻璃对话框、凸起发送键、扫描质感。
