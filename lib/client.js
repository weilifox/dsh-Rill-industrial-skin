/**
 * dsh-rill-industrial-skin — browser half.
 *
 * Industrial-electronics skin for DeepSeek Harness.
 *
 *   · workspace chrome : deep blue, fully rectilinear, adjustable opacity
 *   · type             : white, always — except the two paper palettes
 *                        (赭笺 / 曙绯), which flip it to ink so it stays readable
 *   · brand            : whale glyph + rectilinear DEEPSEEK wordmark, top-left
 *   · appearance       : follows the light / dark system preference
 *   · wallpaper        : user image, adjustable opacity and blur
 *   · conversation     : right-angle frosted glass, adjustable opacity
 *   · send key         : raised square button with a real pressed state
 *   · palettes         : 黛蓝 / 宋青 / 橙青 / 深蓝 / 粉霞 / 暮紫 / 赭笺 / 曙绯
 *   · glass theme      : mica glass — veil, rim recipe, merge composer+dock,
 *                        fluid plate, particle whale, cursor glow, seam bands
 *   · style switch     : industrial (rectilinear) or glass, one build, both live
 *
 * Everything is plain DOM + React: one injected <style>, a handful of CSS
 * variables, two slot registrations. Settings live in localStorage so the
 * bundle never couples to a particular DSH release's config plane.
 */
window.__ModuleLoader__.load({
  id: 'dsh-rill-industrial-skin',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /* ────────────────────────────────────────────────────────────── constants */

    const PKG = 'dsh-rill-industrial-skin';
    const CSS_ID = 'skin';
    const ROOT_ATTR = 'data-rill-industrial';
    const WALL_ID = 'rill-industrial-wall';
  const CHROME_ATTR = 'data-rill-chrome';
    /** Stamped on <html> only while the glass style is active. */
    const GLASS_ATTR = 'data-rill-glass';
    // 存储键故意不跟随包名：改名后老用户的主题/壁纸设置不会丢
    const STORE_KEY = 'rill-industrial-skin:settings:v1';
    // 两种外观共用同一套配色、壁纸和设置存储，只换表面材质。
    const STYLE_INDUSTRIAL = 'industrial';
    const STYLE_GLASS = 'glass';
    const VERSION = '1.5.1';

    /**
     * Palettes are authored as RGB triples so every derived shade (hover,
     * edge, wash) can be computed instead of hand-tuned. `bg` is the workspace
     * field, `side` the rails, `surf`/`surf2` the raised panels.
     *
     * `light` is not a pale tint: the skin keeps white type in both
     * appearances, so the light appearance uses a mid-dark field (L≈45%) and
     * only lifts the surfaces — that is what keeps contrast above 4.5:1.
     */
    const THEMES = {
      indigo: {
        name: '黛蓝',
        en: 'Indigo',
        accent: { dark: [138, 168, 214], light: [178, 203, 238] },
        dark: { bg: [15, 22, 34], side: [11, 17, 27], surf: [24, 34, 48], surf2: [33, 45, 62] },
        light: { bg: [51, 68, 92], side: [43, 58, 80], surf: [62, 81, 108], surf2: [76, 97, 128] },
      },
      celadon: {
        name: '宋青',
        en: 'Celadon',
        accent: { dark: [124, 190, 176], light: [162, 214, 202] },
        dark: { bg: [12, 30, 33], side: [9, 23, 26], surf: [20, 42, 45], surf2: [28, 55, 59] },
        light: { bg: [42, 76, 78], side: [35, 65, 67], surf: [53, 92, 94], surf2: [66, 110, 112] },
      },
      tealorange: {
        name: '橙青',
        en: 'Teal & Orange',
        accent: { dark: [226, 158, 92], light: [240, 180, 118] },
        dark: { bg: [10, 30, 32], side: [8, 23, 25], surf: [18, 43, 45], surf2: [26, 56, 58] },
        light: { bg: [35, 78, 80], side: [29, 67, 69], surf: [45, 95, 97], surf2: [58, 113, 115] },
      },
      deepblue: {
        name: '深蓝',
        en: 'Deep Blue',
        accent: { dark: [116, 154, 226], light: [152, 184, 244] },
        dark: { bg: [9, 16, 30], side: [6, 12, 24], surf: [17, 27, 47], surf2: [25, 38, 62] },
        light: { bg: [38, 56, 92], side: [31, 47, 79], surf: [47, 68, 107], surf2: [60, 84, 127] },
      },
      rose: {
        name: '粉霞',
        en: 'Rose Haze',
        accent: { dark: [216, 150, 174], light: [236, 178, 198] },
        dark: { bg: [30, 18, 30], side: [23, 13, 23], surf: [44, 27, 43], surf2: [57, 36, 55] },
        light: { bg: [88, 54, 74], side: [76, 45, 64], surf: [104, 66, 88], surf2: [122, 80, 104] },
      },
      /* Sampled straight from the Wuthering Waves splash and only desaturated:
         the ground keeps the painting's indigo (hue 234), the type colour is the
         figure's lavender (hue 253), accent2 is the "进入游戏" teal. This is the
         first cut — the ground stays blue and only the accents lean violet. */
      violet: {
        name: '暮紫',
        en: 'Dusk Violet',
        accent: { dark: [162, 148, 212], light: [186, 176, 228] },
        accent2: { dark: [110, 190, 186], light: [140, 208, 202] },
        dark: { bg: [18, 22, 46], side: [12, 15, 34], surf: [38, 46, 80], surf2: [52, 62, 102] },
        light: { bg: [58, 54, 96], side: [48, 44, 82], surf: [72, 66, 114], surf2: [88, 80, 134] },
      },
      /* Parchment is the only palette that flips the type to dark ink — white
         type on paper cannot be made readable without wrecking the hue. Both
         appearances stay paper: the dark one keeps the warmer old-paper stock
         (#F0DEB2), the light one a paler new-paper stock (#FAF4E1), so switching
         appearance reads as "a different sheet", not "a different theme".
         `paper` seeds the fibre tile, `scheme` keeps native form controls
         light, `keyInk` keeps the wax key's glyphs paper-coloured. */
      parchment: {
        name: '赭笺',
        en: 'Ochre Folio',
        // Warm paper stock, ink type, and an ochre-orange signal that doubles as
        // the highlight fill — dark enough to read ink on, light enough to stay
        // in the sheet's own family instead of punching a charcoal hole in it.
        scheme: 'light',
        paper: 20261119,
        accent: { dark: [122, 88, 42], light: [138, 106, 52] },
        accent2: { dark: [198, 132, 46], light: [206, 140, 52] },
        ink: { dark: [38, 30, 18], light: [34, 27, 16] },
        keyInk: '#261e12',
        // The deep plate: the sheet's one dark-ochre fill. Buttons that used to
        // come out neutral grey, and the row that marks "you are here", both
        // take this. Cream glyphs on it clear 4.9:1.
        plate: { dark: [186, 143, 98], light: [182, 140, 95] },
        plateInk: '#261e12',
        // Fibre = [dark strand, light strand]; the tile derives the rest.
        fibre: { dark: [118, 86, 42], light: [255, 250, 234] },
        // Ink wash for the shell controls; the tint of the whole sheet.
        wash: '60, 44, 22',
        dark: { bg: [240, 222, 178], side: [232, 209, 158], surf: [248, 236, 206], surf2: [219, 192, 136] },
        light: { bg: [250, 244, 225], side: [244, 235, 211], surf: [253, 249, 236], surf2: [227, 213, 180] },
      },
      /* Sunrise Rose — the second paper palette. The first cut read the
         reference's cream→coral band as peach; the shipped sheet is now
         sampled off the rose-quartz reference instead: the canvas is a cool
         pink grey (not apricot), the rail one step deeper, the cards a pink
         near-white, and the one saturated thing is a rose key (#f37c98 in the
         reference). It reuses the whole parchment machinery (fibre tile, ink
         type, one solid plate), so the only values that had to be re-picked
         are the fill behind the send key and the fibre/wash tints: brown
         fibres and an ochre ink wash on a rose sheet read as dirt. */
      sunrise: {
        name: '曙绯',
        en: 'Sunrise Rose',
        scheme: 'light',
        paper: 20261204,
        // The board's dial is absolute (value + 217 = hue), and its stock 320
        // resolves to the teal the glass theme wears. 131 lands on 348° — the
        // reference's own rose — and only applies while the dial still sits on
        // the global default.
        fluidHue: 131,
        accent: { dark: [166, 62, 92], light: [178, 72, 100] },
        accent2: { dark: [238, 114, 146], light: [234, 108, 141] },
        ink: { dark: [36, 18, 24], light: [28, 14, 19] },
        keyInk: '#241218',
        plate: { dark: [240, 126, 152], light: [236, 120, 147] },
        plateInk: '#241218',
        // Fibre = [dark strand, light strand]; the tile derives the rest.
        fibre: { dark: [176, 104, 118], light: [255, 246, 246] },
        // Ink wash for the paper-sheet controls: rose-ink, not warm brown.
        wash: '74, 30, 42',
        dark: { bg: [242, 230, 230], side: [237, 205, 203], surf: [254, 243, 243], surf2: [233, 203, 205] },
        light: { bg: [247, 238, 238], side: [242, 216, 215], surf: [255, 250, 250], surf2: [238, 213, 215] },
      },
    };

    const THEME_ORDER = ['indigo', 'celadon', 'tealorange', 'deepblue', 'rose', 'violet', 'parchment', 'sunrise'];

    const DEFAULTS = {
      theme: 'indigo',
      enabled: true,
      mode: 'auto', // auto | light | dark
      surfaceAlpha: 0.9, // legacy single dial (kept for stored settings)
      alphaSide: 0.9, // left rail
      alphaRight: 0.9, // right rail
      alphaBottom: 0.9, // bottom strip
      alphaHeader: 1, // conversation header strip
      glassAlpha: 0.55, // conversation card opacity
      glassBlur: 18, // conversation card blur (px)
      wallpaper: '', // data URL | http(s) URL | CSS gradient
      wallpaperOpacity: 0.6,
      wallpaperBlur: 6,
      scanlines: true,
      paperGrain: 0.7, // paper palettes only: fibre strength
      hideOnDrag: true, // hide the settings panel while a slider is held
      dimSheet: true, // the host dims the page behind a modal; off lifts that wash

      style: STYLE_INDUSTRIAL, // industrial | glass
      // Fluid board (glass only)
      fluid: true,
      fluidHue: 320, // 0..360, 217 is the neutral blue of the original board
      fluidDepth: 25, // 0..100
      fluidOpacity: 0.55, // 0..1
      ripples: true,
      // Decorations (glass only)
      whale: true,
      spotlight: true,
      menuHold: true,
      // Glass material (glass only)
      frost: 1, // 0..1 薄纱浓度
      veil: 0.34, // 0..1 会话区薄纱
      blurChat: 14, // px
      blurPages: 14, // px
      menuOpacity: 0.96, // 0..1 menu and popover opacity
      sideVeil: 0.72, // 0..1 侧栏薄纱
      sideBlur: 18, // px 侧栏模糊度
      edgeFade: true,
      seams: true,
    };

    /* ──────────────────────────────────────────────────────────── small utils */

    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const tri = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const triA = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const mix = (a, b, t) => [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
    const shade = (c, k) => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)];

    function readStore() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        if (!raw) return { ...DEFAULTS };
        const parsed = JSON.parse(raw);
        return { ...DEFAULTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
      } catch {
        return { ...DEFAULTS };
      }
    }

    function writeStore(patch) {
      const next = { ...readStore(), ...patch };
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        /* quota / private mode: keep the live look, drop persistence */
      }
      return next;
    }

    /** `auto` defers to the host marker; explicit values win over it. */
    function resolveMode(settings) {
      if (settings.mode === 'light' || settings.mode === 'dark') return settings.mode;
      const body = document.body;
      const html = document.documentElement;
      const isDark =
        body.hasAttribute('data-ds-dark-theme') ||
        html.hasAttribute('data-ds-dark-theme') ||
        body.classList.contains('dark') ||
        document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) return 'dark';
      // No host marker at all: fall back to the OS preference.
      const bodyBg = getComputedStyle(body).backgroundColor;
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(bodyBg || '');
      if (m) {
        const lum = (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255;
        return lum < 0.5 ? 'dark' : 'light';
      }
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    }

    /* ────────────────────────────────────────────────────────────── stylesheet */

    const CSS = `
/* ══════════════════════════════════════════════════════════════════════════
   dsh-rill-industrial-skin
   Every rule is gated on html[${ROOT_ATTR}="on"], so disabling the plugin
   (or a host that never loads it) leaves the stock theme untouched.
   ══════════════════════════════════════════════════════════════════════════ */

html[${ROOT_ATTR}="on"] {
  color-scheme: dark;
  background-color: var(--rill-canvas, var(--rill-bg)) !important;
  /* The canvas carries the wallpaper as well as the fixed layer: the canvas is
     painted first no matter what stacking context the shell builds, so a
     translucent chrome cannot hide the image from here. */


  /* ── type: constant white, never palette-derived ───────────────────── */
  --rill-ink: #ffffff;
  --rill-ink-2: rgba(255, 255, 255, 0.72);
  --rill-ink-3: rgba(255, 255, 255, 0.46);

  /* ── DSH alias tokens: structure ───────────────────────────────────── */
  --dsw-alias-bg-base: var(--rill-bg) !important;
  --dsw-alias-bg-layer-1: var(--rill-field) !important;
  --dsw-alias-bg-layer-2: var(--rill-surface) !important;
  --dsw-alias-bg-overlay: var(--rill-surface-2) !important;
  --dsw-alias-border-l1: var(--rill-line) !important;
  --dsw-alias-border-l2: var(--rill-line-strong) !important;
  --dsw-alias-brand-primary: var(--rill-accent) !important;
  --dsw-specific-sidebar-fill: var(--rill-side) !important;
  --dsw-specific-input-major: var(--rill-surface-2) !important;
  --dsw-input-solid: var(--rill-surface-2) !important;

  /* ── DSH alias tokens: text (pinned white) ─────────────────────────── */
  --dsw-alias-label-primary: var(--rill-ink) !important;
  --dsw-alias-label-secondary: var(--rill-ink-2) !important;
  --dsw-alias-label-tertiary: var(--rill-ink-3) !important;
  --dsw-alias-state-idle-primary: var(--rill-ink-3) !important;
  --dsw-alias-state-idle-secondary: var(--rill-ink-3) !important;

  /* ── DSH alias tokens: interaction ─────────────────────────────────── */
  --dsw-alias-button-primary-fill: var(--rill-accent) !important;
  --dsw-alias-button-primary-hover: var(--rill-accent-strong) !important;
  --dsw-alias-button-info-fill: var(--rill-surface-2) !important;
  --dsw-alias-button-info-hover: var(--rill-accent) !important;
  /* markdown + popovers: the stock values are dark-palette greys, so on a
     light sheet every code chip came out near-black. */
  --dsw-alias-markdown-inline-code: var(--rill-code-bg) !important;
  --dsw-alias-markdown-code-block: var(--rill-code-block) !important;
  --dsw-alias-markdown-code-block-banner: var(--rill-code-banner) !important;
  --dsw-alias-markdown-code-segment-selected: var(--rill-code-selected) !important;
  --dsw-alias-markdown-code-segment-unselected: var(--rill-code-unselected) !important;
  --dsw-alias-markdown-tag: var(--rill-code-bg) !important;
  --dsw-alias-markdown-citation: var(--rill-code-bg) !important;
  --dsw-alias-turn-trigger-bg: var(--rill-code-block) !important;
  --dsw-alias-turn-trigger-bg-hover: var(--rill-accent-wash) !important;
  --dsw-specific-menu: var(--rill-menu-surface) !important;
  --dsw-alias-menu-group-header-fill: var(--rill-menu-surface) !important;
  --dsw-specific-selector: var(--rill-menu-surface) !important;
  --dsw-alias-toast-bg: var(--rill-code-block) !important;
  --dsw-alias-tooltip-bg: var(--rill-code-block) !important;
  --dsw-alias-scrollbar-bg-l1: var(--rill-line-strong) !important;
  --dsw-alias-scrollbar-bg-l2: var(--rill-line-strong) !important;
  --dsw-alias-scrollbar-hover-l1: var(--rill-accent) !important;
  --dsw-alias-scrollbar-hover-l2: var(--rill-accent) !important;
  --dsw-alias-interactive-bg-hover: var(--rill-accent-wash, rgba(255, 255, 255, 0.09)) !important;
  --dsw-alias-interactive-bg-active: var(--rill-accent-soft, rgba(255, 255, 255, 0.16)) !important;
  --dsw-specific-sidebar-nav-item-active: var(--rill-accent-wash, rgba(255, 255, 255, 0.1)) !important;
}

/* The design platform declares every --dsw-alias-* token on **body**, not on
   :root. Declaring ours only on html therefore never wins: body re-declares the
   token and the whole subtree inherits body's value, which is why the palette
   silently did nothing. The mapping is applied on body as well, with the same
   !important, so html[data-rill-industrial] body outranks body[data-ds-dark-theme]. */
html[${ROOT_ATTR}="on"] body {
  --dsw-alias-bg-base: var(--rill-bg) !important;
  --dsw-alias-bg-layer-1: var(--rill-field) !important;
  --dsw-alias-bg-layer-2: var(--rill-surface) !important;
  --dsw-alias-bg-overlay: var(--rill-surface-2) !important;
  --dsw-alias-border-l1: var(--rill-line) !important;
  --dsw-alias-border-l2: var(--rill-line-strong) !important;
  --dsw-alias-brand-primary: var(--rill-accent) !important;
  --dsw-specific-sidebar-fill: var(--rill-side) !important;
  --dsw-specific-input-major: var(--rill-surface-2) !important;
  --dsw-input-solid: var(--rill-surface-2) !important;
  --dsw-alias-label-primary: var(--rill-ink) !important;
  --dsw-alias-label-secondary: var(--rill-ink-2) !important;
  --dsw-alias-label-tertiary: var(--rill-ink-3) !important;
  --dsw-alias-state-idle-primary: var(--rill-ink-3) !important;
  --dsw-alias-state-idle-secondary: var(--rill-ink-3) !important;
  --dsw-alias-button-primary-fill: var(--rill-accent) !important;
  --dsw-alias-button-primary-hover: var(--rill-accent-strong) !important;
  --dsw-alias-button-info-fill: var(--rill-surface-2) !important;
  --dsw-alias-button-info-hover: var(--rill-accent) !important;
  /* markdown + popovers: the stock values are dark-palette greys, so on a
     light sheet every code chip came out near-black. */
  --dsw-alias-markdown-inline-code: var(--rill-code-bg) !important;
  --dsw-alias-markdown-code-block: var(--rill-code-block) !important;
  --dsw-alias-markdown-code-block-banner: var(--rill-code-banner) !important;
  --dsw-alias-markdown-code-segment-selected: var(--rill-code-selected) !important;
  --dsw-alias-markdown-code-segment-unselected: var(--rill-code-unselected) !important;
  --dsw-alias-markdown-tag: var(--rill-code-bg) !important;
  --dsw-alias-markdown-citation: var(--rill-code-bg) !important;
  --dsw-alias-turn-trigger-bg: var(--rill-code-block) !important;
  --dsw-alias-turn-trigger-bg-hover: var(--rill-accent-wash) !important;
  --dsw-specific-menu: var(--rill-menu-surface) !important;
  --dsw-alias-menu-group-header-fill: var(--rill-menu-surface) !important;
  --dsw-specific-selector: var(--rill-menu-surface) !important;
  --dsw-alias-toast-bg: var(--rill-code-block) !important;
  --dsw-alias-tooltip-bg: var(--rill-code-block) !important;
  --dsw-alias-scrollbar-bg-l1: var(--rill-line-strong) !important;
  --dsw-alias-scrollbar-bg-l2: var(--rill-line-strong) !important;
  --dsw-alias-scrollbar-hover-l1: var(--rill-accent) !important;
  --dsw-alias-scrollbar-hover-l2: var(--rill-accent) !important;
  --dsw-alias-interactive-bg-hover: var(--rill-accent-wash, rgba(255, 255, 255, 0.09)) !important;
  --dsw-alias-interactive-bg-active: var(--rill-accent-soft, rgba(255, 255, 255, 0.16)) !important;
  --dsw-specific-sidebar-nav-item-active: var(--rill-accent-wash, rgba(255, 255, 255, 0.1)) !important;
}

/* The stock dark palette paints a dozen "raised surface" tokens with
   neutral-bluish-750/800 — #43454A and #353638 — which on a warm sheet read as
   slabs of cold grey: the New Session button, the cost chip, menus, cards.
   Scoped to the paper palettes and declared on body (where the platform
   declares them), so everyone else keeps the host's own values. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] body {
  --dsw-alias-button-elevated-fill: var(--rill-plate) !important;
  --dsw-alias-button-floating-fill: var(--rill-surface) !important;
  --dsw-alias-button-floating-hover: var(--rill-surface-2) !important;
  --dsw-alias-button-ghost-active-fill: var(--rill-plate) !important;
  --dsw-alias-button-ghost-active-hover: var(--rill-plate) !important;
  --dsw-alias-button-primary-dimmed: var(--rill-plate) !important;
  --dsw-alias-bg-layer-3: var(--rill-surface) !important;
  --dsw-alias-bg-module-platform: var(--rill-surface) !important;
  --dsw-alias-bg-multi-select: var(--rill-plate) !important;
  --dsw-alias-bg-skeleton: var(--rill-line) !important;
  --dsw-alias-card-fill: var(--rill-surface) !important;
  --dsw-alias-card-fill-hover: var(--rill-surface-2) !important;
  --dsw-alias-hovercard-bg: var(--rill-menu-surface) !important;
  --dsw-alias-interactive-bg-hover-solid: var(--rill-accent-wash) !important;
  --dsw-alias-markdown-placeholder: var(--rill-code-unselected) !important;
  --dsw-specific-bubble: var(--rill-plate) !important;
  --dsw-specific-bubble-highlight: var(--rill-plate) !important;
  --dsw-specific-tip: var(--rill-menu-surface) !important;
  --dsw-specific-sidebar-nav-item-active-accent: var(--rill-plate) !important;
  --dsw-alias-label-dimmed: var(--rill-ink-3) !important;
}

/* ── right angles, everywhere ───────────────────────────────────────────
   Explicit reset instead of a blanket \`all: unset\`: the industrial look is
   about chrome, not about discarding the host's own layout engine. */
html[${ROOT_ATTR}="on"]:not([${GLASS_ATTR}]) *,
html[${ROOT_ATTR}="on"]:not([${GLASS_ATTR}]) *::before,
html[${ROOT_ATTR}="on"]:not([${GLASS_ATTR}]) *::after {
  border-radius: 0 !important;
}
html[${ROOT_ATTR}="on"]:not([${GLASS_ATTR}]) * {
  text-shadow: none !important;
}

/* ── wallpaper: its own fixed layer, independent of any host background ── */
html[${ROOT_ATTR}="on"] body {
  background-color: transparent !important;
  background-image: none !important;
}
/* The wallpaper is a real fixed element rather than a body pseudo-element:
   a negative-z pseudo can end up behind a stacking context the shell created,
   which is exactly how "I picked a wallpaper and nothing happened" happens.
   Sitting at z-index 1 with the app root lifted to 2 keeps it above the canvas
   and below every piece of chrome, whatever the shell paints. */
#${WALL_ID} {
  position: fixed;
  inset: -8px;
  z-index: 1;
  pointer-events: none;
  background-position: center center;
  background-size: cover;
  background-repeat: no-repeat;
  transition: opacity 240ms ease, filter 240ms ease;
}
html[${ROOT_ATTR}="on"] #root {
  position: relative;
  z-index: 2;
}
/* instrument-panel grain, painted into the wallpaper layer so it can never
   seal the image off */
#${WALL_ID}[data-grain="1"] {
  background-blend-mode: normal, overlay, normal;
}

/* ── rails ─────────────────────────────────────────────────────────────── */
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] {
  background-color: var(--rill-a-side) !important;
  border-right: 1px solid var(--rill-line-strong) !important;
}
html[${ROOT_ATTR}="on"] [data-slot="rightbar"] {
  background-color: var(--rill-a-right) !important;
  border-left: 1px solid var(--rill-line-strong) !important;
}
html[${ROOT_ATTR}="on"] [data-slot="main"] {
  background-color: transparent !important;
}

/* ── paper fibre (赭笺 / 曙绯) ───────────────────────────────────────────
   A background-image rather than a pseudo-element: the rails are React-
   rendered, so a node injected into the tree can be wiped on the next render,
   while a background survives. Every other palette resolves --rill-paper-tex
   to none and therefore paints nothing. */
html[${ROOT_ATTR}="on"] [data-slot="sidebar"],
html[${ROOT_ATTR}="on"] [class*="sidebarCol"],
html[${ROOT_ATTR}="on"] [data-slot="rightbar"],
html[${ROOT_ATTR}="on"] [class*="rightbarCol"] {
  background-image: var(--rill-paper-tex, none) !important;
  background-repeat: repeat !important;
  background-position: 0 0 !important;
}
/* On paper the stock white washes vanish; swap them for ink washes so buttons
   and the wallpaper thumbnail keep an edge. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] .rill-btn,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] .rill-seg button,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] .rill-text {
  background-color: rgba(var(--rill-wash, 60, 44, 22), 0.07) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] .rill-wall-preview {
  background-color: rgba(var(--rill-wash, 60, 44, 22), 0.12) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] ::-webkit-scrollbar-track {
  background: rgba(var(--rill-wash, 60, 44, 22), 0.1) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] ::-webkit-scrollbar-thumb {
  border-color: rgba(var(--rill-wash, 60, 44, 22), 0.2) !important;
}
/* ── 赭笺 · the one highlight ──────────────────────────────────────────────
   The sheet has exactly one saturated thing in it: the ochre-orange plate that
   marks whatever is selected. It is a fill, not a tint, so the row reads as a
   physical tab — and it stays in the sheet's own hue family, so the ink type on
   top keeps 5.3:1 instead of the 1.6:1 charcoal gave before. Scoped to the
   paper palettes; everyone else keeps their accent wash. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [aria-current="page"],
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [data-active="true"],
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="panelEntryActive"],
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="_selected"] {
  background-image: none !important;
  background-color: var(--rill-plate) !important;
  color: var(--rill-plate-ink) !important;
  box-shadow: inset 3px 0 0 0 var(--rill-accent2) !important;
}
/* Every glyph inside a plate-filled row has to move off ink too — the host sets
   label-primary on the children, not on the row. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="_selected"] *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [aria-current="page"] *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [data-active="true"] * {
  color: var(--rill-plate-ink) !important;
}
/* The two raised buttons that used to be neutral grey slabs. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] button[class*="newSession"] {
  background-image: none !important;
  background-color: var(--rill-plate) !important;
  border-color: var(--rill-plate) !important;
  color: var(--rill-plate-ink) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] button[class*="newSession"] * {
  color: var(--rill-plate-ink) !important;
}
/* Folder rows and session rows light up in the same plate on hover — the
   workspace tree is where you point at things all day, so it takes the fill
   rather than a 18% wash that  disappears on paper. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="projectRow"]:hover,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="sessionRow"]:hover,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="panelRow"]:hover,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="panelEntry"]:hover,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="menuOpen"] {
  background-image: none !important;
  background-color: var(--rill-plate) !important;
  color: var(--rill-plate-ink) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="projectRow"]:hover *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="sessionRow"]:hover *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="panelRow"]:hover *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="panelEntry"]:hover *,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [data-slot="sidebar"] [class*="menuOpen"] * {
  color: var(--rill-plate-ink) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] .cm-btn,
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] [class*="cm-stat-entry"] {
  background-image: none !important;
  background-color: var(--rill-plate) !important;
  border-color: var(--rill-plate) !important;
  color: var(--rill-plate-ink) !important;
}
/* Text highlight stays a light earthy yellow — the same hue as the plate, one
   step lighter, so selected prose reads as a highlighter stroke and never as a
   dark block. */
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] ::selection {
  background-color: var(--rill-code-selected) !important;
  color: var(--rill-ink) !important;
}
html[${ROOT_ATTR}="on"][${ROOT_ATTR}-paper="1"] ::-moz-selection {
  background-color: var(--rill-code-selected) !important;
  color: var(--rill-ink) !important;
}

/* The centre column is the only region the wallpaper slider drives. */
html[${ROOT_ATTR}="on"] [class*="centerCol"] {
  background-color: var(--rill-center) !important;
}
/* Rails and the bottom strip follow the workspace-opacity slider instead. */
html[${ROOT_ATTR}="on"] [class*="sidebarCol"] {
  background-color: var(--rill-a-side) !important;
}
html[${ROOT_ATTR}="on"] [class*="rightbarCol"] {
  background-color: var(--rill-a-right) !important;
}
/* The bottom strip spans every column (grid-column: 1 / -1), so it must never
   share a dial with the centre column — it has its own. */
html[${ROOT_ATTR}="on"] [class*="bottomRow"],
html[${ROOT_ATTR}="on"] [data-shell-bottom] {
  background-color: var(--rill-a-bottom) !important;
}
/* The strip's own content paints the stock bg-base fill on top of the row, so
   the dial looked dead; hand the fill back to the row. */
html[${ROOT_ATTR}="on"] [data-shell-bottom] > * {
  background-color: transparent !important;
}
/* Title bar (the Windows caption strip, drawn by the shell as .frame::before):
   always fully opaque and only following the palette. It must not inherit the
   sidebar token, or the sidebar would go opaque with it. */
html[${ROOT_ATTR}="on"][data-windows-titlebar] [class*="frame"]::before {
  background-color: var(--rill-title) !important;
  background-image: none !important;
}
/* The frame itself must stay clear: it sits in front of the wallpaper layer, so
   an opaque frame hides the image and flattens every region alpha into one
   colour — which reads as "the sliders do nothing". */
html[${ROOT_ATTR}="on"] [class*="frame"] {
  background-color: transparent !important;
}

/* Conversation header (session title + the view tabs), painted as ONE band.
   The slot anchor the host renders around this slot is display:contents, so it
   has no box and can never carry a background; the band is the <header>
   element the component renders INSIDE that anchor. Its class hash is not a
   probe either (it reads an3WzG_header, with no _header_ substring at all), so
   the selector walks from the anchor to its element child. Everything below
   the header — the view-tab strip on its own _tabHost_ surface and the nested
   conversation.session.header slot — is cleared instead, so the band reads as
   one opaque sheet from the title row down to the tabs. */
html[${ROOT_ATTR}="on"] [${CHROME_ATTR}="1"],
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] > header,
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] header[data-window-drag] {
  background-color: var(--rill-a-header) !important;
  background-image: var(--rill-paper-tex, none) !important;
  background-repeat: repeat !important;
  background-position: 0 0 !important;
  border-bottom-color: var(--rill-line) !important;
}
/* The title row and the tab strip live inside that one box; neither may carry
   a surface of its own (the strip's _tabHost_ does, which is what used to read
   as a second bar). */
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] header > *,
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] [class*="tabHost"],
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] [role="tablist"],
html[${ROOT_ATTR}="on"] [data-slot="conversation.header"] [data-conversation-tabs],
html[${ROOT_ATTR}="on"] [data-slot="conversation.session.header"],
html[${ROOT_ATTR}="on"] [data-slot="conversation.session.header"] > * {
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

/* ── sidebar rows: the palette reaches the buttons, the type stays white ── */
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] button,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] a,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [role="button"] {
  transition: background-color 140ms ease, box-shadow 140ms ease;
}
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] button:hover,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] a:hover,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [role="button"]:hover {
  background-color: var(--rill-accent-wash) !important;
}
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [aria-current="page"],
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [data-active="true"] {
  background-color: var(--rill-accent-wash) !important;
  box-shadow: inset 3px 0 0 0 var(--rill-accent) !important;
}
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] svg {
  color: inherit;
}
/* work-area rows sit in the same rail; give them the accent edge too */
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [role="treeitem"]:hover,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] li:hover {
  background-color: var(--rill-accent-wash) !important;
}
/* CSS-module class names are hashed but keep their suffix, so a substring
   match reaches the shell's own row/footer wrappers without hard-coding a hash */
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [class*="panelEntry"]:hover,
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [class*="panelEntryActive"] {
  background-color: var(--rill-accent-wash) !important;
}
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [class*="footerActions"] {
  border-top: 1px solid var(--rill-line, rgba(255, 255, 255, 0.12));
}
html[${ROOT_ATTR}="on"] [data-slot="sidebar"] [class*="footerActions"] button:hover {
  background-color: var(--rill-accent-wash) !important;
}
html[${ROOT_ATTR}="on"] [data-conversation-content],
html[${ROOT_ATTR}="on"] [data-chat-flow] {
  background-color: transparent !important;
}

/* ── conversation stage: right-angle frosted glass ─────────────────────── */
html[${ROOT_ATTR}="on"] [data-composer-card] {
  background-color: rgba(var(--rill-glass-rgb, 20, 30, 44), var(--rill-glass-alpha, 0.55)) !important;
  -webkit-backdrop-filter: blur(var(--rill-glass-blur, 18px)) saturate(1.4);
  backdrop-filter: blur(var(--rill-glass-blur, 18px)) saturate(1.4);
  border: 1px solid var(--rill-line-strong) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.09),
    0 14px 30px rgba(0, 0, 0, 0.44) !important;
  transition: background-color 200ms ease, border-color 200ms ease;
}
html[${ROOT_ATTR}="on"] [data-composer-input] {
  background-color: transparent !important;
}
html[${ROOT_ATTR}="on"] :is([role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]) {
  background-color: rgba(var(--rill-glass-rgb, 20, 30, 44), calc(var(--rill-glass-alpha, 0.55) + 0.2)) !important;
  -webkit-backdrop-filter: blur(var(--rill-glass-blur, 18px)) saturate(1.3);
  backdrop-filter: blur(var(--rill-glass-blur, 18px)) saturate(1.3);
  border: 1px solid var(--rill-line-strong) !important;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.5) !important;
}

/* ── the send key: a raised square that physically presses in ──────────── */
html[${ROOT_ATTR}="on"] [data-composer-card] button[type="submit"],
html[${ROOT_ATTR}="on"] [data-slot="conversation.input.right"] > button,
html[${ROOT_ATTR}="on"] [data-composer-card] [class*="send" i],
html[${ROOT_ATTR}="on"] [data-composer-card] [aria-label*="发送"],
html[${ROOT_ATTR}="on"] [data-composer-card] button[aria-label*="Send" i],
html[${ROOT_ATTR}="on"] [data-rill-key="send"] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  min-width: 30px !important;
  min-height: 30px !important;
  background-color: var(--rill-accent2) !important;
  background-image: linear-gradient(180deg, var(--rill-accent2-raise) 0%, var(--rill-accent2-strong) 100%) !important;
  color: var(--rill-key-ink, #ffffff) !important;
  border: 1px solid var(--rill-accent2-edge) !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    inset 0 -2px 0 rgba(0, 0, 0, 0.26),
    0 2px 0 var(--rill-accent2-edge),
    0 5px 11px rgba(0, 0, 0, 0.45) !important;
  transform: translateY(-1px);
  transition: transform 80ms ease, box-shadow 80ms ease, filter 140ms ease;
}
html[${ROOT_ATTR}="on"] [data-composer-card] button[type="submit"]:hover {
  filter: brightness(1.08);
  transform: translateY(-2px);
}
html[${ROOT_ATTR}="on"] [data-composer-card] button[type="submit"]:active,
html[${ROOT_ATTR}="on"] [data-rill-key="send"][data-pressed="1"] {
  transform: translateY(1px);
  filter: brightness(0.94);
  box-shadow:
    inset 0 2px 7px rgba(0, 0, 0, 0.55),
    0 0 0 var(--rill-accent2-edge) !important;
}
html[${ROOT_ATTR}="on"] [data-composer-card] button[type="submit"]:disabled {
  filter: grayscale(0.7) brightness(0.7);
  transform: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 1px 0 rgba(0, 0, 0, 0.4) !important;
}

/* ── form controls ─────────────────────────────────────────────────────── */
html[${ROOT_ATTR}="on"] :is(input, textarea, select) {
  color: var(--rill-ink) !important;
  -webkit-text-fill-color: var(--rill-ink) !important;
  caret-color: var(--rill-accent) !important;
  border-color: var(--rill-line-strong) !important;
  background-clip: padding-box;
}
html[${ROOT_ATTR}="on"] :is(input, textarea)::placeholder {
  color: var(--rill-ink-3) !important;
  -webkit-text-fill-color: var(--rill-ink-3) !important;
  opacity: 1;
}
html[${ROOT_ATTR}="on"] :focus-visible {
  outline: 2px solid var(--rill-accent2) !important;
  outline-offset: 2px;
}

/* ── scroll rails ──────────────────────────────────────────────────────── */
html[${ROOT_ATTR}="on"] ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}
html[${ROOT_ATTR}="on"] ::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.24);
}
html[${ROOT_ATTR}="on"] ::-webkit-scrollbar-thumb {
  background: var(--rill-accent-soft);
  border: 1px solid rgba(255, 255, 255, 0.16);
}

/* ══ brand: whale mark (own slot) + rectilinear wordmark (own slot) ══════
   The sidebar renders sidebar.brand.mark and sidebar.brand.name as two
   independent single slots, and the collapsed rail renders the mark slot
   alone — hence two components rather than one lockup. */
.rill-mark {
  display: block;
  color: var(--rill-accent, #8aa8d6);
}
.rill-mark svg {
  display: block;
  width: 100%;
  height: 100%;
}
/* brand lockup: glyph + two-line rectilinear wordmark, one unshrinkable unit */
.rill-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: none;
  min-width: max-content;
  max-width: none;
  user-select: none;
}
.rill-brand__glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--rill-accent, #8aa8d6);
}
.rill-brand__glyph > svg {
  display: block;
  width: 100%;
  height: 100%;
}
.rill-brand__word {
  font-family: Bahnschrift, "DIN Alternate", "DIN Condensed", "Segoe UI Semibold",
    ui-sans-serif, system-ui, sans-serif;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  white-space: nowrap;
  flex: none;
  min-width: max-content;
  color: var(--rill-ink, #fff);
}
.rill-brand__word em {
  font-style: normal;
  color: var(--rill-accent, #8aa8d6);
}
/* The collapsed rail only has room for the glyph. */
html[${ROOT_ATTR}="on"] [class*="collapsed"] .rill-brand__word,
html[${ROOT_ATTR}="on"] [data-collapsed] .rill-brand__word {
  display: none !important;
}
.rill-name-is-empty {
  display: none !important;
}

/* ── settings page bits ─────────────────────────────────────────────────── */

.rill-wall-preview {
  width: 74px;
  height: 46px;
  margin-top: 6px;
  background-color: rgba(0, 0, 0, 0.35);
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  border: 1px solid var(--rill-line-strong, rgba(255, 255, 255, 0.2));
}
.rill-btn[data-on='1'] {
  background-color: var(--rill-accent-wash, rgba(120, 150, 200, 0.18));
  border-color: var(--rill-accent, #8aa8d6);
  color: var(--rill-ink, #fff);
}
.rill-btn[data-on='0'] {
  opacity: 0.72;
}

/* ══ settings page ═══════════════════════════════════════════════════════ */
.rill-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px 22px 28px;
  max-width: 780px;
  color: var(--rill-ink, #fff);
  font-family: Bahnschrift, "Segoe UI", ui-sans-serif, system-ui, sans-serif;
  font-size: 13px;
  line-height: 1.55;
}
.rill-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.rill-page__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
}
.rill-page__title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.26em;
  text-transform: uppercase;
}
.rill-page__sub {
  margin-top: 5px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--rill-ink-3, rgba(255, 255, 255, 0.46));
  text-transform: uppercase;
}
.rill-page__badge {
  flex: 0 0 auto;
  padding: 4px 8px;
  border: 1px solid var(--rill-accent, #8aa8d6);
  color: var(--rill-accent, #8aa8d6);
  font-family: ui-monospace, Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.14em;
}
.rill-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rill-group__label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--rill-ink-2, rgba(255, 255, 255, 0.72));
}
.rill-group__label::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--rill-line, rgba(255, 255, 255, 0.14));
}

/* palette picker */
.rill-swatches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(104px, 1fr));
  gap: 8px;
}
.rill-swatch {
  position: relative;
  display: block;
  padding: 7px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
  color: var(--rill-ink-2, rgba(255, 255, 255, 0.72));
  font-size: 11px;
  letter-spacing: 0.08em;
  text-align: left;
  cursor: pointer;
  transition: border-color 150ms ease, background 150ms ease, color 150ms ease;
}
.rill-swatch:hover {
  border-color: var(--rill-accent, #8aa8d6);
}
.rill-swatch[data-on="1"] {
  border-color: var(--rill-accent, #8aa8d6);
  background: rgba(255, 255, 255, 0.09);
  color: var(--rill-ink, #fff);
}
.rill-swatch[data-on="1"]::after {
  content: "";
  position: absolute;
  top: 5px;
  right: 5px;
  width: 6px;
  height: 6px;
  background: var(--rill-accent, #8aa8d6);
}
.rill-swatch__bar {
  display: flex;
  height: 16px;
  margin-bottom: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.rill-swatch__bar i {
  flex: 1;
}
.rill-swatch__name {
  display: block;
  font-weight: 600;
}
.rill-swatch__en {
  display: block;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.1em;
  opacity: 0.6;
  text-transform: uppercase;
}

/* rows / sliders */
.rill-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rill-row__name {
  flex: 0 0 116px;
  font-size: 11px;
  color: var(--rill-ink-2, rgba(255, 255, 255, 0.72));
}
.rill-row__val {
  flex: 0 0 52px;
  text-align: right;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11px;
  color: var(--rill-accent, #8aa8d6);
}
.rill-range {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 16px;
  background: transparent;
  cursor: pointer;
}
.rill-range::-webkit-slider-runnable-track {
  height: 4px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
}
.rill-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 10px;
  height: 16px;
  margin-top: -7px;
  background: var(--rill-accent, #8aa8d6);
  border: 1px solid var(--rill-accent-edge, #5a6f90);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.5);
}
.rill-range::-moz-range-track {
  height: 4px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
}
.rill-range::-moz-range-thumb {
  width: 10px;
  height: 16px;
  background: var(--rill-accent, #8aa8d6);
  border: 1px solid var(--rill-accent-edge, #5a6f90);
}

/* Blind drag: a slider is the one control whose effect you cannot judge from
   inside the dialog that holds it. While one is held, the panel drops to zero
   opacity so the page behind is unobstructed, and comes back on release.
   Only opacity changes — the box, the pointer target and the thumb all stay
   exactly where they were, so the drag itself is never interrupted. */
[role='dialog'][data-rill-blind='1'] {
  opacity: 0 !important;
  transition: opacity 90ms linear;
}

/* segmented control */
.rill-seg {
  display: flex;
  flex: 1;
  min-width: 0;
  border: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
}
.rill-seg button {
  flex: 1;
  min-width: 0;
  padding: 6px 4px;
  background: transparent;
  border: 0;
  border-right: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
  color: var(--rill-ink-2, rgba(255, 255, 255, 0.72));
  font-family: inherit;
  font-size: 11px;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}
.rill-seg button:last-child {
  border-right: 0;
}
.rill-seg button:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--rill-ink, #fff);
}
.rill-seg button[data-on="1"] {
  background: var(--rill-accent, #8aa8d6);
  color: #ffffff;
}

/* text + buttons */
.rill-text {
  flex: 1;
  min-width: 0;
  padding: 7px 9px;
  background: rgba(0, 0, 0, 0.38);
  border: 1px solid var(--rill-line, rgba(255, 255, 255, 0.14));
  color: #ffffff;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11px;
}
.rill-text::placeholder {
  color: var(--rill-ink-3, rgba(255, 255, 255, 0.46));
}
.rill-btn {
  flex: 0 0 auto;
  padding: 7px 13px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--rill-line-strong, rgba(255, 255, 255, 0.24));
  color: var(--rill-ink, #fff);
  font-family: inherit;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 140ms ease, background 140ms ease;
}
.rill-btn:hover {
  border-color: var(--rill-accent, #8aa8d6);
  background: rgba(255, 255, 255, 0.09);
}
.rill-btn:active {
  background: rgba(0, 0, 0, 0.5);
}
.rill-hint {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 10px;
  line-height: 1.6;
  color: var(--rill-ink-3, rgba(255, 255, 255, 0.46));
}
.rill-hint[data-warn="1"] {
  color: #ffb27a;
}

/* ══════════════════════════════════════════════════════════════════════════
   GLASS THEME
   ──────────────────────────────────────────────────────────────────────────
   Everything here only applies while <html> carries data-rill-glass, which
   paint() sets from settings.style === 'glass'. The industrial sheet above
   stays in the cascade untouched; this one re-dresses the surfaces it needs
   to, and every colour it paints is a custom property written by paint(), so
   palettes, frost and the blur knobs all reach it without touching this text.

   Three rules are load-bearing and must not be "simplified":
     · backdrop-filter never sits on an element that hosts foreign
       position:fixed popups (composer card, header, sidebar column) — it
       would become their containing block and strand them off-screen.
       The glass lives on a ::before layer instead.
     · the scrollport never carries mask-image: a mask turns the scroll
       container into the backdrop root of its sticky composer child, and the
       composer's own blur stops working.
     · a column that has to host a blur layer stays z-index: 0, never
       isolation: isolate — isolation makes it a backdrop root, which kills
       every backdrop-filter underneath it.
   ══════════════════════════════════════════════════════════════════════════ */

html[data-rill-glass] {
  background-color: var(--rill-canvas);
}
html[data-rill-glass] body {
  background-color: transparent !important;
  background-image: none !important;
}
/* Industrial lifts #root above the wallpaper. Glass paints its backdrop on
   negative z-index layers instead, so the app root must stop being a raised
   stacking context — otherwise the page fades and the seam bands could never
   land between the transcript and the glass panes. */
html[data-rill-glass] #root {
  position: static !important;
  z-index: auto !important;
}
html[data-rill-glass] #rill-industrial-wall {
  z-index: -1;
}

/* ── rails and columns: transparent, the backdrop must show through ────── */
html[data-rill-glass] [data-slot="sidebar"],
html[data-rill-glass] [data-slot="rightbar"] {
  background-color: transparent !important;
  border-color: transparent !important;
}
html[data-rill-glass] [data-slot="main"],
html[data-rill-glass] [class*="centerCol"],
html[data-rill-glass] [class*="sidebarCol"],
html[data-rill-glass] [class*="rightbarCol"],
html[data-rill-glass] [class*="bottomRow"],
html[data-rill-glass] [data-shell-bottom],
html[data-rill-glass] [data-shell-bottom] > *,
html[data-rill-glass] [class*="frame"],
html[data-rill-glass] [class*="frame"]::before {
  background-color: transparent !important;
  background-image: none !important;
}
html[data-rill-glass] [class*="page"],
html[data-rill-glass] [class*="pageScroll"],
html[data-rill-glass] [class*="pageContent"] {
  background-color: transparent !important;
}

/* ── C16 · conversation veil ──────────────────────────────────────────────
   The column itself must not carry the blur (it would become the containing
   block for the composer's fixed popups, and the backdrop root for everything
   inside it — the composer card's own blur would then filter an already
   blurred backdrop and read as no effect at all). A ::before sibling paints
   the sheet behind the content instead. */
html[data-rill-glass] [class*="centerCol"] {
  position: relative;
  z-index: 0;
}
html[data-rill-glass] [class*="centerCol"]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: var(--rill-veil);
  backdrop-filter: blur(var(--rill-blur-chat)) saturate(1.04);
  -webkit-backdrop-filter: blur(var(--rill-blur-chat)) saturate(1.04);
}

/* ── C17 · the menu pages get their own blur, and their own slabs ─────────
   Plugin manager / schedules / settings are built from nested slabs that all
   ask for --dsw-alias-bg-base or --dsw-alias-bg-layer-*. Rewriting those four
   tokens ON THE COLUMN catches every descendant, including pages that do not
   exist yet — re-listing host class hashes would go stale on the next release.
   --dsw-alias-bg-overlay is deliberately NOT touched: it is the modal scrim,
   and clearing it would leave dialogs with no dimmer. */
html[data-rill-glass]:has([class*="sidebarCol"] [aria-current="page"]) [class*="centerCol"] {
  --dsw-alias-bg-base: transparent;
  --dsw-alias-bg-layer-1: var(--rill-layer-1);
  --dsw-alias-bg-layer-2: var(--rill-layer-2);
  --dsw-alias-bg-layer-3: var(--rill-layer-3);
}

/* ── sidebar: a floating glass panel ────────────────────────────────────
   The plate hangs on the COLUMN, not on [data-slot="sidebar"]: every slot
   anchor is display:contents, so it has no box and its ::before paints
   nothing. The column is the real 281x900 element the slot lives inside. */
html[data-rill-glass] [class*="sidebarCol"] {
  position: relative;
  z-index: 0;
  /* The sidebar root freezes at its expanded width through an inline style;
     let the content follow the panel instead of overflowing its right edge. */
  width: 100% !important;
}
/* The host paints its own opaque pane inside the column; left alone it sits
   above the plate and swallows the veil, so the dial reads as broken. */
html[data-rill-glass] [data-rill-sheet="1"] {
  background-color: transparent !important;
  background-image: none !important;
}
html[data-rill-glass] [class*="sidebarCol"]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  /* Flush to all four edges and square all four corners: the header card now
     meets this pane along its full top edge, and a rounded corner there leaves
     a wedge-shaped notch where the two pieces should read as one sheet. */
  border-radius: 0;
  background: var(--rill-side-veil);
  box-shadow: var(--rill-rim-edge), 0 10px 34px var(--rill-drop);
  backdrop-filter: blur(var(--rill-blur-side)) saturate(1.04);
  -webkit-backdrop-filter: blur(var(--rill-blur-side)) saturate(1.04);
}

/* ── C18/C19 · menus, dialogs, popovers ─────────────────────────────── */
html[data-rill-glass] body [role="menu"],
html[data-rill-glass] body [role="listbox"],
html[data-rill-glass] body [role="tooltip"] {
  background: var(--rill-glass-menu) !important;
  border: 1px solid var(--rill-edge-line) !important;
  border-radius: 14px !important;
  box-shadow: var(--rill-rim), 0 16px 40px var(--rill-drop) !important;
  backdrop-filter: blur(var(--rill-blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--rill-blur)) saturate(1.2);
}
html[data-rill-glass] body [role="tooltip"],
html[data-rill-glass] body [role="menuitem"] {
  border-radius: 10px !important;
}
html[data-rill-glass] body [role="dialog"],
html[data-rill-glass] body [role="alert"] {
  background: var(--rill-glass-card) !important;
  border: 1px solid var(--rill-edge-line) !important;
  border-radius: 14px !important;
  box-shadow: var(--rill-rim), 0 28px 64px var(--rill-drop) !important;
  backdrop-filter: blur(var(--rill-blur-pages)) saturate(1.04);
  -webkit-backdrop-filter: blur(var(--rill-blur-pages)) saturate(1.04);
}
/* A sidebar that blurs would re-anchor a dialog's fixed scrim into the 254px
   column (the panel traps at the column width instead of its designed 800px),
   so the sheet gives up its blur for as long as a dialog is open inside it. */
html[data-rill-glass] [class*="sidebarCol"]:has([role="dialog"])::before {
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

/* ── A1 · floating chrome: the header becomes a detached glass card ────── */
html[data-rill-glass] [data-phase="active"] header[data-rill-chrome="1"] {
  position: relative;
  z-index: 8;
  background: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
}
html[data-rill-glass] [data-phase="active"] header[data-rill-chrome="1"]::before {
  content: '';
  position: absolute;
  /* Flush left (against the sidebar plate) and flush top (against the window
     edge); only the right side floats, so only it keeps a rounded corner. */
  inset: 0 13px 0 0;
  z-index: -1;
  border-radius: 0 14px 14px 0;
  background: var(--rill-glass-card);
  /* No border box: a stroke on the sides that meet the window edge or the
     sidebar plate reads as a seam between two pieces of glass, and a stroke on
     the right would double up with the rim below. */
  box-shadow: var(--rill-rim-edge), 0 8px 28px var(--rill-drop);
  backdrop-filter: blur(var(--rill-blur)) saturate(1.04);
  -webkit-backdrop-filter: blur(var(--rill-blur)) saturate(1.04);
}
html[data-rill-glass] [data-phase="active"] header[data-rill-chrome="1"] > *,
html[data-rill-glass] [data-slot="conversation.header"] > header > *,
html[data-rill-glass] [class*="tabHost"],
html[data-rill-glass] [role="tablist"],
html[data-rill-glass] [data-conversation-tabs],
html[data-rill-glass] [data-slot="conversation.session.header"] {
  background: transparent !important;
  background-image: none !important;
}
/* The floating header breaks the code block banner's sticky anchor, so the
   banner stays on its block and scrolls with it instead of sliding over the
   card. */
html[data-rill-glass] [class*="banner"] {
  position: static !important;
}

/* ── C21 · the scrollport's top edge tracks the live header box ───────── */
html[data-rill-glass] [data-phase="active"] [data-conversation-scroll] {
  margin-top: calc(-1 * var(--rill-scroll-lift, 95px));
  padding-top: calc(var(--rill-scroll-lift, 95px) + 12px);
}

/* ── A1/A4/A5 · composer card, fused with the stats dock ────────────── */
html[data-rill-glass] [data-composer-card] {
  position: relative;
  z-index: 8;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  border-radius: 24px !important;
}
html[data-rill-glass] [data-composer-card]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 24px;
  background: var(--rill-glass-card);
  border: 1px solid var(--rill-edge-line);
  box-shadow: var(--rill-rim), 0 10px 36px var(--rill-drop);
  backdrop-filter: blur(var(--rill-blur)) saturate(1.4);
  -webkit-backdrop-filter: blur(var(--rill-blur)) saturate(1.4);
}
/* The stock card paints a decorative shine; on glass it reads as a stray
   dashed box inside the input area. */
html[data-rill-glass] [data-composer-card]::after {
  display: none !important;
}
/* Fused piece: the card gives up its bottom corners and its shadow, the dock
   takes them, so the two rows end in one soft curve instead of two pills with
   a strip of bare transcript between them. */
html[data-rill-glass] div:has(> [data-composer-card]):has(> [data-composer-dock])
  > [data-composer-card]::before {
  border-radius: 24px 24px 0 0;
  border-bottom-color: transparent;
  box-shadow: var(--rill-rim);
}
html[data-rill-glass] [data-composer-dock] {
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  width: calc(var(--dsh-chat-content-width, 100%) + 32px);
  max-width: 100%;
  margin: 0 auto;
  padding: 4px 16px 6px;
}
html[data-rill-glass] [data-composer-dock]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border: 1px solid var(--rill-edge-line);
  border-top-color: var(--rill-edge-faint);
  border-radius: 0 0 16px 16px;
  background: var(--rill-glass-card);
  box-shadow: var(--rill-rim), 0 10px 36px var(--rill-drop);
  backdrop-filter: blur(var(--rill-blur)) saturate(1.4);
  -webkit-backdrop-filter: blur(var(--rill-blur)) saturate(1.4);
}
html[data-rill-glass] [data-rill-stat] {
  position: relative;
  z-index: 2;
  box-sizing: border-box;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
html[data-rill-glass] [data-composer-card] textarea::placeholder,
html[data-rill-glass] [data-composer-card] [contenteditable]::before {
  color: var(--rill-placeholder);
}

/* ── raised beads: new-chat button, attach plus ───────────────────────── */
html[data-rill-glass] [data-rill-surface] {
  background: var(--rill-glass-surface) !important;
  border: 1px solid var(--rill-edge-line) !important;
  border-radius: 14px !important;
  box-shadow: var(--rill-rim) !important;
  backdrop-filter: blur(var(--rill-blur));
  -webkit-backdrop-filter: blur(var(--rill-blur));
}
html[data-rill-glass] [data-rill-add] {
  background: var(--rill-glass-add) !important;
  border: 1px solid var(--rill-edge-line) !important;
  border-radius: 10px !important;
  box-shadow: var(--rill-rim) !important;
  backdrop-filter: blur(var(--rill-blur));
  -webkit-backdrop-filter: blur(var(--rill-blur));
}

/* ── bubbles and block family ────────────────────────────────────────── */
html[data-rill-glass] [class*="bubble"] {
  border-radius: 14px !important;
  border: 1px solid var(--rill-edge-faint) !important;
  background: var(--rill-glass-bubble) !important;
  backdrop-filter: blur(var(--rill-blur));
  -webkit-backdrop-filter: blur(var(--rill-blur));
}
html[data-rill-glass] [class*="block"] {
  border-radius: 14px !important;
  --dsl-code-block-border-radius: 14px;
  --dsl-diff-radius: 14px;
  --dsl-read-radius: 14px;
  --dsl-terminal-radius: 14px;
  --dsl-web-radius: 14px;
  --dsl-search-radius: 14px;
}
html[data-rill-glass] [data-rill-trajectory] {
  margin: 8px 16px 12px;
  width: calc(100% - 32px);
  height: calc(100% - 20px);
  border: 1px solid var(--rill-edge-line);
  border-radius: 20px;
  background: var(--rill-glass-card);
  box-shadow: var(--rill-rim), 0 10px 34px var(--rill-drop);
  backdrop-filter: blur(var(--rill-blur));
  -webkit-backdrop-filter: blur(var(--rill-blur));
  overflow: hidden;
}

/* ── sidebar rows: selection is a jelly block, not a filled row ───────── */
html[data-rill-glass] [role="treeitem"][aria-selected="true"],
html[data-rill-glass] [class*="sidebarCol"] [aria-current="page"] {
  position: relative;
  background: transparent !important;
  border-radius: 10px !important;
  transform-origin: left center;
  transform: scale(1.012);
  box-shadow:
    inset 2px 0 0 var(--rill-accent),
    inset 0 1px 0 var(--rill-jelly-top),
    inset 0 -1px 0 var(--rill-jelly-bottom),
    0 2px 10px -2px var(--rill-drop);
  animation: rill-jelly 0.46s cubic-bezier(0.22, 1.4, 0.36, 1);
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}
html[data-rill-glass] [role="treeitem"][aria-selected="true"]::before,
html[data-rill-glass] [class*="sidebarCol"] [aria-current="page"]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(
    120deg,
    var(--rill-jelly-hi) 0%,
    var(--rill-jelly-lo) 62%,
    transparent 100%
  );
}
@keyframes rill-jelly {
  0% { transform: scale(0.97); }
  55% { transform: scale(1.024); }
  100% { transform: scale(1.012); }
}
html[data-rill-glass] [role="treeitem"]:hover,
html[data-rill-glass] [class*="sidebarCol"] [aria-current="page"]:hover {
  background-color: var(--rill-jelly-hover) !important;
}

/* ── C20 · page edge fades ────────────────────────────────────────────── */
html[data-rill-glass] [data-rill-fade] {
  position: fixed;
  left: 0;
  right: 0;
  height: 13px;
  z-index: 7;
  pointer-events: none;
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  background: var(--rill-fade-veil);
}
html[data-rill-glass] [data-rill-fade="top"] {
  top: 0;
  -webkit-mask-image: linear-gradient(180deg, black 0%, transparent 100%);
  mask-image: linear-gradient(180deg, black 0%, transparent 100%);
}
html[data-rill-glass] [data-rill-fade="bottom"] {
  bottom: 0;
  -webkit-mask-image: linear-gradient(0deg, black 0%, transparent 100%);
  mask-image: linear-gradient(0deg, black 0%, transparent 100%);
}

/* ── C21 · seam bands: blur only, no fill, no ramp ───────────────────────
   The two gutters between the page boundary and the floating chrome. They
   belong to nobody: the transcript scrolls past, the glass starts at their
   inner edge. A plain blur over exactly that strip is all they need — an
   earlier tinted band read as a bright slab lying on the transcript. */
html[data-rill-glass] [data-rill-seam] {
  display: none;
}
html[data-rill-glass] [data-rill-seam][data-on] {
  display: block;
  position: fixed;
  z-index: 7;
  pointer-events: none;
  backdrop-filter: blur(calc(6px + var(--rill-blur) * 0.8)) saturate(1.04);
  -webkit-backdrop-filter: blur(calc(6px + var(--rill-blur) * 0.8)) saturate(1.04);
}

/* ── D25 · cursor spotlight ────────────────────────────────────────────── */
html[data-rill-glass] [data-rill-spot] {
  position: relative;
  isolation: isolate;
}
html[data-rill-glass] [data-rill-glow] {
  display: none;
}
html[data-rill-glass] [data-rill-spot][data-spot-on] [data-rill-glow] {
  display: block;
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
  opacity: 1;
}
html[data-rill-glass] [data-composer-card][data-rill-spot] [data-rill-glow] {
  border-radius: 24px;
}

/* ── backdrop layers: fluid board and the particle whale ─────────────── */
#rill-fluid-layer {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  opacity: var(--rill-fluid-opacity, 1);
  transition: opacity 240ms ease;
}
#rill-fluid-layer::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(760px 420px at 50% -8%, var(--rill-fluid-glow), transparent 70%),
    radial-gradient(900px 420px at 50% 108%, var(--rill-fluid-glow-2), transparent 70%);
}
#rill-fluid-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
#rill-whale-holder {
  position: fixed;
  z-index: -1;
  pointer-events: none;
  display: block;
}

/* ── type: a 1px halo, the closest CSS gets to frosting near the glyphs ── */
html[data-rill-glass] [data-conversation-scroll] {
  text-shadow: 0 0 1px var(--rill-halo);
}
html[data-rill-glass] :focus-visible {
  outline: 2px solid var(--rill-focus);
  outline-offset: 1px;
}
html[data-rill-glass] ::selection {
  background: var(--rill-select);
}

/* ── panel: tabbed glass control surface (F37/F39/F40) ───────────────── */
.rill-tabs {
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--rill-line);
  margin: 0 0 14px;
}
.rill-tab {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--rill-ink-3);
  font: inherit;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding: 7px 10px 8px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: color 120ms ease, border-color 120ms ease;
}
.rill-tab:hover {
  color: var(--rill-ink-2);
}
.rill-tab[data-on="1"] {
  color: var(--rill-accent);
  border-bottom-color: var(--rill-accent);
}
.rill-num {
  flex: 0 0 56px;
  box-sizing: border-box;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11px;
  padding: 3px 5px;
  text-align: right;
  color: var(--rill-ink);
  background: var(--rill-field);
  border: 1px solid var(--rill-line-strong);
  border-radius: 3px;
}
.rill-num:focus {
  outline: none;
  border-color: var(--rill-accent);
}
.rill-panel-body {
  padding: 2px 0 10px;
}
.rill-tabbody {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.rill-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
  cursor: pointer;
  font-size: 12px;
  color: var(--rill-ink-2);
}
.rill-toggle__dot {
  flex: 0 0 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--rill-line-strong);
  box-shadow: inset 0 0 0 1px var(--rill-line-strong);
}
.rill-toggle__dot[data-on="1"] {
  background: var(--rill-accent);
  box-shadow: 0 0 6px var(--rill-accent-soft);
}
.rill-toggle[data-on="1"] {
  color: var(--rill-ink);
}

`;

    function injectCss() {
      const existing = document.querySelector(`style[data-plugin="${PKG}"]`);
      if (existing) return;
      const tag = document.createElement('style');
      tag.dataset.plugin = PKG;
      tag.dataset.pluginCss = CSS_ID;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }

    /* ──────────────────────────────────────────────────────────────── painting */

    /**
     * Push one settings object into CSS variables on <html>.
     *
     * Deliberately narrow: only structure and interaction tokens are written.
     * No rule here sets `color` except the ones that pin it to white, which is
     * what keeps "palette never changes the type" true by construction.
     */
    /* ── paper fibre ──────────────────────────────────────────────────────
       Generated as a small tile at runtime instead of shipping a PNG: a few KB
       as a data URL, scales with the strength dial, and carries alpha so the
       per-rail opacity slider still shows through underneath.

       Three layers, none of them regular: irregular mottling (each patch is
       three offset discs, so nothing reads as a stamped circle), fine speckle,
       and short broken fibre strands. A strict vertical comb of full-height
       lines was the first attempt and read as woven cloth rather than paper.

       Seams are hidden by stamping every motif at nine offsets, one tile to
       each side; the strand walker wraps its coordinates instead. */
    let paperCacheKey = '';
    let paperCacheUrl = '';
    function paperTile(seed, strength, fibre) {
      // The strand tint is the palette's own: warm brown on the ochre sheet,
      // rose-brown on the rose one. The tile is cached per seed+strength+tint.
      const darkF = (fibre && fibre.dark) || [118, 86, 42];
      const lightF = (fibre && fibre.light) || [255, 250, 234];
      const key = seed + ':' + strength.toFixed(2) + ':' + darkF.join(',') + '/' + lightF.join(',');
      if (key === paperCacheKey) return paperCacheUrl;
      // The slider is 0–100%. Three per-layer gain constants set how loud each
      // layer gets at 100%; together they land around sd≈5.5 per channel at the
      // default 70%, against sd≈4.4 on the reference sheet — soft paper, not
      // sandpaper, with the top of the dial allowed to go further.
      strength = Math.min(1, strength * 1.15);
      const S = 192;
      try {
        const cv = document.createElement('canvas');
        cv.width = S;
        cv.height = S;
        const g = cv.getContext('2d');
        if (!g) throw new Error('no 2d context');
        let st = (seed >>> 0) || 1;
        const rnd = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296;
        const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
        const tint = (a) => (rnd() < 0.53 ? rgba(darkF, a) : rgba(lightF, a));
        const disc = (x, y, r, fill) => {
          g.fillStyle = fill;
          for (const dx of [-S, 0, S]) {
            for (const dy of [-S, 0, S]) {
              g.beginPath();
              g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
              g.fill();
            }
          }
        };
        // 1. mottling — the cloudy unevenness of hand-made paper
        for (let i = 0; i < 260; i++) {
          const cx = rnd() * S;
          const cy = rnd() * S;
          const r = 5 + rnd() * 13;
          const a = ((0.012 + rnd() * 0.022) * strength * 2.4).toFixed(3);
          for (let k = 0; k < 3; k++) {
            disc(
              cx + (rnd() - 0.5) * r * 1.1,
              cy + (rnd() - 0.5) * r * 1.1,
              r * (0.55 + rnd() * 0.5),
              tint(a)
            );
          }
        }
        // 2. speckle — the 杂色 that only shows up close
        for (let i = 0; i < 1400; i++) {
          const a = ((0.04 + rnd() * 0.1) * strength * 4.2).toFixed(3);
          g.fillStyle = rnd() < 0.5 ? rgba(shade(darkF, 0.85), a) : rgba(lightF, a);
          g.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1, rnd() < 0.18 ? 2 : 1);
        }
        // 3. fibre — short strands with an occasional kink, wrapped at the edge
        for (let i = 0; i < 220; i++) {
          const a = ((0.02 + rnd() * 0.04) * strength * 4.6).toFixed(3);
          g.fillStyle = rnd() < 0.5 ? rgba(shade(darkF, 1.02), a) : rgba(lightF, a);
          let x = Math.floor(rnd() * S);
          let y = Math.floor(rnd() * S);
          const len = 6 + Math.floor(rnd() * 26);
          for (let k = 0; k < len; k++) {
            g.fillRect(x, y, 1, 1);
            y = (y + 1) % S;
            if (rnd() < 0.12) x = (x + 1) % S;
          }
        }
        paperCacheUrl = cv.toDataURL('image/png');
      } catch {
        paperCacheUrl = '';
      }
      paperCacheKey = key;
      return paperCacheUrl;
    }

    /**
     * Push one settings object into CSS variables on <html>.
     *
     * Deliberately narrow: only structure and interaction tokens are written.
     * No rule here sets `color` except the ones that pin it to white, which is
     * what keeps "palette never changes the type" true by construction — the
     * one exception is a palette that declares `ink`, which is a deliberate
     * design choice for paper, not a leak.
     */
    // Set by startPlainSheet; paint() re-runs it so flipping the switch takes
    // effect on the panel that is already open.
    let scrimMarker = null;

    function paint(settings) {
      const root = document.documentElement;
      const theme = THEMES[settings.theme] ? settings.theme : DEFAULTS.theme;
      const mode = resolveMode(settings);
      const palette = THEMES[theme];
      const tone = mode === 'light' ? palette.light : palette.dark;
      const accent = mode === 'light' ? palette.accent.light : palette.accent.dark;

      const alpha = clamp(Number(settings.surfaceAlpha) || 0, 0.25, 1);

      // Master switch: "off" hands the page back to the stock appearance.
      if (settings.enabled === false) {
        unpaint();
        return;
      }

      root.setAttribute(ROOT_ATTR, 'on');
      root.setAttribute(`${ROOT_ATTR}-theme`, theme);
      root.setAttribute(`${ROOT_ATTR}-mode`, mode);
      // Glass re-dresses the same shell rather than replacing it: the palette,
      // the wallpaper and the alpha dials all still apply.
      if (settings.style === STYLE_GLASS) root.setAttribute(GLASS_ATTR, '1');
      else root.removeAttribute(GLASS_ATTR);
      // Paper palettes (赭笺 / 曙绯) share one gate — fibre tile, ink type, solid
      // plate, ink-wash controls. Stamped from the palette itself so no CSS rule
      // has to enumerate theme keys and the next paper sheet needs no selector
      // work at all.
      if (palette.paper) root.setAttribute(`${ROOT_ATTR}-paper`, '1');
      else root.removeAttribute(`${ROOT_ATTR}-paper`);

      const set = (k, v) => root.style.setProperty(k, v);

      // Two independent dials, two independent regions:
      //   the four alpha* dials → sidebar / right bar / bottom strip / header
      //   wallpaperOpacity     → the centre column only, as "how much wallpaper
      //                          shows through the conversation field"
      // The title bar is always opaque and only follows the palette.
      const wall = String(settings.wallpaper || '').trim();
      const paper = clamp(Number(settings.wallpaperOpacity) || 0, 0, 1);
      // 0 has to mean 0. A pale tint held at a floor still fogs a bright
      // wallpaper, which reads as "there is a layer in front of my image" —
      // invisible on the dark palettes, obvious on a light one. The floor now
      // applies only to the cards inside the column, never to the column.
      const centerAlpha = clamp(1 - paper, 0, 1);
      const layerAlpha = Math.max(centerAlpha, 0.34);

      // The canvas must stay opaque (it is what shows through every translucent
      // chrome layer). `bg` is the chrome tint and follows the opacity slider, so
      // a wallpaper behind the shell is actually visible instead of being covered
      // by a solid paint on the frame.
      set('--rill-canvas', tri(shade(tone.bg, 0.58)));
      set('--rill-bg', triA(tone.bg, centerAlpha));
      set('--rill-center', triA(tone.bg, centerAlpha));
      const aSide = clamp(Number(settings.alphaSide ?? alpha) || 0, 0, 1);
      const aRight = clamp(Number(settings.alphaRight ?? alpha) || 0, 0, 1);
      const aBottom = clamp(Number(settings.alphaBottom ?? alpha) || 0, 0, 1);
      const aHeader = clamp(Number(settings.alphaHeader ?? 1) || 0, 0, 1);
      set('--rill-side', triA(tone.side, alpha));
      set('--rill-a-side', triA(tone.side, aSide));
      set('--rill-a-right', triA(tone.side, aRight));
      set('--rill-a-bottom', triA(tone.side, aBottom));
      set('--rill-a-header', triA(tone.side, aHeader));
      set('--rill-title', tri(tone.side));
      // Centre-column copies: the wallpaper slider owns the middle, so every
      // layer inside it must be derived from centreAlpha instead of the
      // workspace alpha — otherwise the workspace slider leaks into the centre.
      set('--rill-center-1', triA(mix(tone.surf, tone.bg, 0.45), layerAlpha));
      set('--rill-center-2', triA(tone.surf, layerAlpha));
      set('--rill-center-3', triA(tone.surf2, layerAlpha));
      set('--rill-field', triA(mix(tone.surf, tone.bg, 0.45), layerAlpha));
      set('--rill-surface', triA(tone.surf, layerAlpha));
      set('--rill-surface-2', triA(tone.surf2, layerAlpha));

      // Ink: only a palette that declares `ink` flips the type colour. White
      // stays the default so the other six palettes are byte-identical.
      const ink = palette.ink
        ? (mode === 'light' ? palette.ink.light : palette.ink.dark)
        : [255, 255, 255];
      set('--rill-ink', tri(ink));
      set('--rill-ink-2', triA(ink, 0.72));
      // Tertiary type: white keeps .46 (4.6:1 on the dark chrome), but ink at
      // .46 lands at 2.7:1 on paper — under the 3:1 floor for large type — so
      // inked palettes get a denser tertiary that matches the others' range.
      set('--rill-ink-3', triA(ink, palette.ink ? 0.62 : 0.46));
      root.style.colorScheme = palette.scheme || 'dark';
      // The canvas is what shows through every translucent chrome layer. Paper
      // must stay paper here; the stock rule darkens bg to 58%, which would put
      // a muddy brown behind the whole sheet.
      if (palette.ink) set('--rill-canvas', tri(tone.bg));
      // Hairlines follow the ink, so they read as hairlines on paper too.
      set('--rill-line', triA(ink, 0.1 + 0.1 * alpha));
      set('--rill-line-strong', triA(ink, 0.18 + 0.14 * alpha));

      // Accent family, derived so every palette keeps the same relationships.
      set('--rill-accent', tri(accent));
      set('--rill-accent-raise', tri(mix(accent, [255, 255, 255], 0.28)));
      set('--rill-accent-strong', tri(shade(accent, 0.8)));
      set('--rill-accent-edge', tri(shade(accent, 0.52)));
      set('--rill-accent-soft', triA(accent, 0.72));
      set('--rill-accent-wash', triA(accent, 0.18));

      // accent2 — the "you can press this" colour. Palettes that do not declare
      // one fall back to accent, so their look is byte-identical to before.
      const accent2 = palette.accent2
        ? (mode === 'light' ? palette.accent2.light : palette.accent2.dark)
        : accent;
      set('--rill-accent2', tri(accent2));
      set('--rill-accent2-raise', tri(mix(accent2, [255, 255, 255], 0.28)));
      set('--rill-accent2-strong', tri(shade(accent2, 0.8)));
      set('--rill-accent2-edge', tri(shade(accent2, 0.52)));
      // A declared accent2 is light enough to need dark glyphs on top, unless
      // the palette ships its own key glyph colour (both paper sheets want ink).
      set('--rill-key-ink', palette.keyInk || (palette.accent2 ? '#0d1420' : '#ffffff'));

      // Markdown and popover surfaces. The stock values are neutral greys from
      // the DARK palette, so on a light sheet an inline-code chip or a fenced
      // block turned into a near-black slab. Derived from the palette instead:
      // a chip is the sheet one step darker, a fence one more, a menu is the
      // panel itself.
      set('--rill-code-bg', tri(mix(tone.bg, ink, palette.ink ? 0.1 : 0.16)));
      set('--rill-code-block', tri(mix(tone.bg, ink, palette.ink ? 0.055 : 0.1)));
      set('--rill-code-banner', tri(mix(tone.bg, ink, palette.ink ? 0.13 : 0.18)));
      // On paper the "selected" tint is the accent2 plate lightened into the
      // sheet — a highlighter stroke, not a block. Elsewhere accent2 may be a
      // wholly different hue (暮紫 teal), so those keep the accent.
      set(
        '--rill-code-selected',
        tri(mix(tone.bg, palette.ink && palette.accent2 ? accent2 : accent, palette.ink ? 0.26 : 0.24))
      );
      set('--rill-code-unselected', tri(mix(tone.bg, ink, palette.ink ? 0.14 : 0.22)));
      // Deep plate: palettes that declare one get a solid dark fill for the
      // "selected / primary button" surfaces; the rest keep the host's own
      // neutral, so nothing changes for them.
      if (palette.plate) {
        const plate = mode === 'light' ? palette.plate.light : palette.plate.dark;
        set('--rill-plate', tri(plate));
        set('--rill-plate-ink', palette.plateInk || '#ffffff');
      } else {
        set('--rill-plate', 'transparent');
        set('--rill-plate-ink', tri(ink));
      }
      set('--rill-menu-surface', triA(mix(tone.surf, tone.bg, 0.18), 0.97));

      // Paper fibre: only palettes that declare `paper` get a tile at all, so
      // the other six keep a plain surface and pay nothing for this.
      if (palette.paper) {
        const strength = clamp(Number(settings.paperGrain ?? 0.7), 0, 1);
        const url = strength > 0.01 ? paperTile(palette.paper, strength, palette.fibre) : '';
        set('--rill-paper-tex', url ? 'url("' + url + '")' : 'none');
        // Ink wash behind the sheet's grey controls. It has to follow the paper:
        // the warm brown that suits the ochre sheet reads as dirt on the rose
        // one, so each paper palette declares its own triplet.
        set('--rill-wash', palette.wash || '60, 44, 22');
      } else {
        set('--rill-paper-tex', 'none');
        set('--rill-wash', '60, 44, 22');
      }

      // Frosted glass for the conversation card.
      set('--rill-glass-rgb', tone.surf.join(','));
      set('--rill-glass-alpha', String(clamp(Number(settings.glassAlpha) || 0, 0.08, 1)));
      set('--rill-glass-blur', `${clamp(Number(settings.glassBlur) || 0, 0, 40)}px`);

      // ── glass tokens ──────────────────────────────────────────────────
      // The pale palettes and the dark ones need opposite contrast: on a pale
      // field the glass is a white sheet with a navy contour, on a dark field a
      // tinted sheet with a white highlight. Every value below follows from
      // that one switch, so a new palette needs no glass-specific tuning.
      const fieldLum = (tone.bg[0] * 0.299 + tone.bg[1] * 0.587 + tone.bg[2] * 0.114) / 255;
      const paleGlass = fieldLum > 0.5;
      // Pure white glass over a tinted sheet reads as a hole punched through
      // the paper — the plate stops looking like a plate. A third of the
      // palette's own second surface keeps the same contrast and the same
      // family; on a dark palette it is still tone.surf2 untouched.
      const sheet = paleGlass ? mix([255, 255, 255], tone.surf2, 0.34) : tone.surf2;
      const frostK = clamp(Number(settings.frost ?? 1), 0, 1);
      const cardA = (paleGlass ? 0.46 : 0.5) * frostK;
      const menuA = clamp(Number(settings.menuOpacity ?? 0.96), 0, 1);
      const veilA = clamp(Number(settings.veil ?? 0.34), 0, 1);
      const blurMain = clamp(Number(settings.glassBlur) || 14, 0, 40);
      const blurChat = clamp(Number(settings.blurChat ?? 14), 0, 40);
      const blurPages = clamp(Number(settings.blurPages ?? 14), 0, 40);
      const sideVeilA = clamp(Number(settings.sideVeil ?? 0.72), 0, 1);
      const blurSide = clamp(Number(settings.sideBlur ?? 18), 0, 40);
      const accent2tone = palette.accent2
        ? mode === 'light'
          ? palette.accent2.light
          : palette.accent2.dark
        : accent;

      set('--rill-blur', `${blurMain}px`);
      set('--rill-blur-chat', `${blurChat}px`);
      set('--rill-blur-pages', `${blurPages}px`);
      set('--rill-blur-side', `${blurSide}px`);
      set('--rill-side-veil', triA(sheet, sideVeilA));

      set('--rill-glass-card', triA(sheet, cardA));
      set('--rill-glass-menu', triA(paleGlass ? sheet : mix(tone.surf, tone.bg, 0.3), menuA));
      set('--rill-glass-surface', triA(sheet, 0.62 * frostK));
      set('--rill-glass-add', triA(sheet, 0.42 * frostK));
      set('--rill-glass-bubble', triA(sheet, (paleGlass ? 0.5 : 0.42) * frostK));

      // Rim: a 1px contour plus four directional insets. The contour colour is
      // the palette's own hairline; the highlight is always white because that
      // is what reads as a bevel, and the shade is always cold because that is
      // what reads as depth.
      const edgeHi = paleGlass ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.24)';
      const shadeA = paleGlass ? '19,45,83' : '0,8,18';
      const shadeB = paleGlass ? '19,45,83' : '0,6,14';
      set('--rill-edge', edgeHi);
      set('--rill-edge-line', paleGlass ? 'rgba(19,45,83,0.26)' : triA(ink, 0.3));
      set('--rill-edge-faint', paleGlass ? 'rgba(19,45,83,0.12)' : triA(ink, 0.14));
      set(
        '--rill-rim',
        [
          `inset 0 0 0 1px ${edgeHi}`,
          paleGlass ? 'inset 1px 1px 0 rgba(255,255,255,0.32)' : 'inset 1px 1px 0 rgba(255,255,255,0.14)',
          `inset -1px -1px 0 rgba(${shadeA},0.38)`,
          paleGlass
            ? 'inset 0 2px 6px -3px rgba(255,255,255,0.5)'
            : `inset 0 2px 6px -3px ${triA(accent, 0.26)}`,
          `inset 0 -2px 6px -3px rgba(${shadeB},0.42)`,
        ].join(', ')
      );
      // Plates that sit flush against the window edge or against another plate
      // must not draw the full 1px outline: two abutting outlines read as a
      // doubled seam. This variant keeps only the edge that faces content.
      set('--rill-rim-edge', `inset -1px 0 0 ${edgeHi}`);
      set('--rill-drop', paleGlass ? 'rgba(19,45,83,0.16)' : 'rgba(2,6,14,0.5)');
      set('--rill-veil', triA(paleGlass ? sheet : tone.bg, veilA));

      // The menu pages are built from nested slabs that all ask for the host's
      // own surface tokens; rewriting those four is what makes the page read as
      // one pane of glass instead of a stack of opaque cards.
      set('--rill-layer-1', paleGlass ? 'rgba(255,255,255,0.26)' : triA(tone.surf, 0.44));
      set('--rill-layer-2', paleGlass ? 'rgba(255,255,255,0.36)' : triA(tone.surf, 0.56));
      set('--rill-layer-3', paleGlass ? 'rgba(255,255,255,0.46)' : triA(tone.surf, 0.68));

      set('--rill-jelly-hi', paleGlass ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.12)');
      set('--rill-jelly-lo', paleGlass ? 'rgba(19,45,83,0.10)' : 'rgba(0,0,0,0.30)');
      set('--rill-jelly-top', paleGlass ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.12)');
      set('--rill-jelly-bottom', paleGlass ? 'rgba(19,45,83,0.10)' : 'rgba(0,0,0,0.30)');
      set('--rill-jelly-hover', triA(sheet, paleGlass ? 0.3 : 0.2));

      set('--rill-fade-veil', paleGlass ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)');
      set('--rill-spot-color', triA(accent, 0.17));
      set('--rill-fluid-glow', triA(accent, 0.2));
      set('--rill-fluid-glow-2', triA(accent2tone, 0.13));
      set('--rill-fluid-opacity', String(clamp(Number(settings.fluidOpacity ?? 0.55), 0, 1)));
      set('--rill-halo', paleGlass ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.4)');
      set('--rill-focus', triA(accent, 0.85));
      set('--rill-select', triA(accent, 0.35));
      set('--rill-placeholder', paleGlass ? 'rgba(55,64,84,0.5)' : triA(ink, 0.52));

      // Wallpaper layer.
      paintWallpaper(wall, settings);

      // Background engines follow the painted tokens, never their own copies.
      applyGlassRuntime(settings, mode);

      if (scrimMarker) scrimMarker(settings);
    }

    /**
     * The wallpaper lives in its own fixed element so nothing in the shell can
     * paint over it: z-index 1 with the app root lifted to 2 keeps it above the
     * canvas and below every piece of chrome.
     */
    function paintWallpaper(wall, settings) {
      if (!document.body) return;
      let node = document.getElementById(WALL_ID);
      if (!node) {
        node = document.createElement('div');
        node.id = WALL_ID;
        node.setAttribute('aria-hidden', 'true');
        document.body.appendChild(node);
      }
      const blur = clamp(Number(settings.wallpaperBlur) || 0, 0, 40);
      node.dataset.grain = settings.scanlines ? '1' : '0';
      if (!wall) {
        node.style.display = 'none';
        node.style.backgroundImage = 'none';
        return;
      }
      const grain = settings.scanlines
        ? 'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 1px, rgba(0,0,0,0) 1px 3px), repeating-linear-gradient(90deg, rgba(255,255,255,0.02) 0 1px, rgba(0,0,0,0) 1px 72px),'
        : '';
      node.style.display = 'block';
      node.style.backgroundImage = grain + ' url("' + String(wall).replace(/"/g, '%22') + '")';
      node.style.opacity = '1';
      // blur() is isotropic: X and Y soften together.
      node.style.filter = blur ? 'blur(' + blur + 'px)' : 'none';
    }

    /**
     * Tag the conversation header band (session title + the 对话/轨迹/上下文
     * tabs) so it can follow the workspace-opacity slider instead of the
     * wallpaper. It has no stable class, but the slot anchors inside it do.
     */
    function markChrome() {
      if (!document.body || typeof document.querySelectorAll !== 'function') return;
      const chosen = [];
      let scopes;
      try {
        scopes = document.querySelectorAll('[data-slot="conversation.header"], [data-slot="main.conversation"]');
      } catch (error) {
        return;
      }
      for (let i = 0; i < scopes.length; i += 1) {
        const scope = scopes[i];
        // The band is the <header> the component renders inside the slot
        // anchor. The anchor is display:contents (no box, cannot hold a
        // background) and the class hash carries no stable _header_
        // substring (it reads an3WzG_header), so neither is a usable probe:
        // walk to the element the component actually renders instead.
        let head = null;
        try {
          head = scope.querySelector('header[data-window-drag], [data-conversation-header-leading]');
        } catch (error) {
          head = null;
        }
        if (head && head.tagName !== 'HEADER' && typeof head.closest === 'function') {
          head = head.closest('header') || null;
        }
        if (!head) continue;
        const rect = typeof head.getBoundingClientRect === 'function' ? head.getBoundingClientRect() : null;
        // A band tall enough to hold the message list is a container, not the
        // header: ignore it and keep looking.
        if (!rect || rect.height <= 0 || rect.height > 220) continue;
        if (chosen.indexOf(head) === -1) chosen.push(head);
      }
      if (typeof document.querySelectorAll === 'function') {
        const marked = document.querySelectorAll('[' + CHROME_ATTR + ']');
        for (let i = 0; i < marked.length; i += 1) {
          if (chosen.indexOf(marked[i]) === -1) marked[i].removeAttribute(CHROME_ATTR);
        }
      }
      for (let i = 0; i < chosen.length; i += 1) chosen[i].setAttribute(CHROME_ATTR, '1');
    }

    function unpaint() {
      const root = document.documentElement;
      root.removeAttribute(ROOT_ATTR);
      root.removeAttribute(`${ROOT_ATTR}-theme`);
      root.removeAttribute(`${ROOT_ATTR}-mode`);
      root.removeAttribute(GLASS_ATTR);
      root.removeAttribute(`${ROOT_ATTR}-paper`);
      teardownGlass();
      // The paper palette flips the native control scheme; hand it back.
      root.style.colorScheme = '';
      const wallNode = document.getElementById(WALL_ID);
      if (wallNode) wallNode.style.display = 'none';
    }

    /** Persist + repaint in one step; the single write path for every control. */
    function update(patch) {
      const next = writeStore(patch);
      paint(next);
      return next;
    }

    /* ────────────────────────────────────────────────────────────────── brand */

    /**
     * The official DeepSeek Harness mark, taken verbatim from the web frontend's
     * own favicon (dsh-web-frontend/dist/favicon.svg, viewBox 0 0 50 50) so the
     * brand cell shows the whale DeepSeek actually ships, not a look-alike.
     */
    const DSH_MARK_D =
      'M48.8354 10.0479C48.3232 9.79199 48.1025 10.2798 47.8032 10.5278C47.7007 10.6079 47.6143 10.7119 47.5273 10.8076C46.7793 11.624 45.9048 12.1597 44.7622 12.0957C43.0923 12 41.666 12.5356 40.4058 13.8398C40.1377 12.2319 39.2476 11.272 37.8926 10.6558C37.1836 10.3359 36.4668 10.0156 35.9702 9.31982C35.6235 8.82373 35.5293 8.27197 35.356 7.72754C35.2456 7.3999 35.1353 7.06396 34.7651 7.00781C34.3633 6.94385 34.2056 7.2876 34.0479 7.57568C33.418 8.75195 33.1733 10.0479 33.1973 11.3599C33.2524 14.312 34.4736 16.6641 36.8999 18.3359C37.1758 18.5278 37.2466 18.7197 37.1597 19C36.9946 19.5757 36.7974 20.1357 36.624 20.7119C36.5137 21.0801 36.3486 21.1597 35.9624 21C34.6309 20.4321 33.481 19.5918 32.4644 18.5757C30.7393 16.8721 29.1792 14.9917 27.2334 13.52C26.7764 13.1758 26.3193 12.856 25.8467 12.5518C23.8618 10.584 26.1069 8.96777 26.627 8.77588C27.1704 8.57568 26.8159 7.8877 25.0591 7.896C23.3022 7.90381 21.6953 8.50391 19.647 9.30371C19.3477 9.42383 19.0322 9.51172 18.7095 9.58398C16.8501 9.22363 14.9199 9.14355 12.9033 9.37598C9.10596 9.80762 6.07275 11.6396 3.84326 14.7681C1.16455 18.5278 0.53418 22.7998 1.30664 27.2559C2.11768 31.9521 4.46582 35.8398 8.07373 38.8799C11.8159 42.0322 16.1255 43.5762 21.041 43.2803C24.0269 43.104 27.3516 42.6963 31.1016 39.4561C32.0469 39.936 33.0396 40.1279 34.686 40.272C35.9546 40.3921 37.1758 40.208 38.1211 40.0078C39.6021 39.688 39.4995 38.2881 38.9639 38.0322C34.623 35.9678 35.5762 36.8081 34.71 36.1279C36.9155 33.4639 40.2402 30.6958 41.54 21.728C41.6426 21.0161 41.5557 20.5679 41.54 19.9917C41.5322 19.6396 41.6108 19.5039 42.0049 19.4639C43.0923 19.3359 44.1479 19.0317 45.1167 18.4878C47.9292 16.9199 49.064 14.3438 49.3315 11.2559C49.3711 10.7837 49.3237 10.2959 48.8354 10.0479ZM24.3262 37.8398C20.1196 34.4639 18.0791 33.3521 17.2358 33.3999C16.4482 33.4482 16.5898 34.3682 16.7632 34.9678C16.9443 35.5601 17.1812 35.9683 17.5117 36.4878C17.7402 36.832 17.8979 37.3442 17.2832 37.728C15.9282 38.584 13.5728 37.4399 13.4624 37.3838C10.7207 35.7358 8.42822 33.5601 6.81348 30.584C5.25342 27.7197 4.34766 24.6479 4.19775 21.3677C4.1582 20.5757 4.38672 20.2959 5.15869 20.1519C6.17529 19.96 7.22314 19.9199 8.23926 20.0718C12.5327 20.7119 16.1885 22.6719 19.2529 25.7759C21.002 27.5439 22.3252 29.6558 23.6885 31.7202C25.1377 33.9121 26.6978 36 28.6831 37.7119C29.3843 38.312 29.9434 38.7681 30.479 39.104C28.8643 39.2881 26.1699 39.3281 24.3262 37.8398ZM26.3433 24.6001C26.3433 24.248 26.6191 23.9678 26.9658 23.9678C27.0444 23.9678 27.1152 23.9839 27.1782 24.0078C27.2651 24.04 27.3438 24.0879 27.4067 24.1602C27.5171 24.272 27.5801 24.4321 27.5801 24.6001C27.5801 24.9521 27.3042 25.2319 26.9575 25.2319C26.6108 25.2319 26.3433 24.9521 26.3433 24.6001ZM32.6064 27.8799C32.2046 28.0479 31.8027 28.1919 31.4165 28.208C30.8179 28.2397 30.1641 27.9922 29.8096 27.688C29.2583 27.2158 28.8643 26.9521 28.6987 26.1279C28.6279 25.7759 28.6675 25.2319 28.7305 24.9199C28.8721 24.248 28.7144 23.8159 28.2495 23.4238C27.8716 23.104 27.3911 23.0161 26.8633 23.0161C26.666 23.0161 26.4849 22.9277 26.3511 22.856C26.1304 22.7441 25.9492 22.4639 26.1226 22.1201C26.1777 22.0078 26.4458 21.7358 26.5088 21.688C27.2256 21.272 28.0527 21.4077 28.8169 21.7197C29.5259 22.0161 30.0615 22.5601 30.834 23.3281C31.6216 24.2559 31.7632 24.5117 32.2124 25.208C32.5669 25.752 32.8901 26.312 33.1104 26.9521C33.2446 27.3521 33.0713 27.6802 32.6064 27.8799Z';

    function WhaleGlyph() {
      return h(
        'svg',
        {
          viewBox: '0 0 50 50',
          xmlns: 'http://www.w3.org/2000/svg',
          'aria-hidden': 'true',
          focusable: 'false',
          fill: 'currentColor',
        },
        h('path', { d: DSH_MARK_D, fill: 'currentColor', fillRule: 'nonzero' })
      );
    }

    /**
     * The mark occupant. `sidebar.brand.mark` is a `single` slot that supplies
     * `size` (requested square edge in px) and is also what the collapsed rail
     * renders, so this component is the whale alone and nothing else.
     */
    function WhaleMark(props) {
      const requested = Number(props && props.size);
      const size = Number.isFinite(requested) && requested > 0 ? requested : 22;
      /* The wordmark rides the mark occupant on purpose: `sidebar.brand.name`
         sits inside a flex row whose items are allowed to shrink to zero, so a
         name rendered there collapses in a narrow rail. The mark occupant is
         `flex: none`, so glyph + label stay one unshrinkable unit. */
      return h(
        'span',
        { className: 'rill-brand', title: `Rill Industrial Skin v${VERSION}` },
        h(
          'span',
          { className: 'rill-brand__glyph', style: { width: `${size}px`, height: `${size}px` } },
          h(WhaleGlyph)
        ),
        h(
          'span',
          { className: 'rill-brand__word' },
          'DEEPSEEK',
          h('em', null, ' HARNESS')
        )
      );
    }

    /**
     * The name occupant: rectilinear industrial face, tracked wide, split by a
     * rule under it. `DEEP` stays white and `SEEK` takes the accent so the
     * accent reads as the machine's own ink rather than decoration. The
     * occupant owns its own width, hence the container queries.
     */
    function BrandName() {
      /* Intentionally empty: the wordmark ships inside the mark occupant (see
         WhaleMark). Occupying the name slot only shadows the shell's own text so
         it cannot duplicate ours. */
      return h('span', { className: 'rill-name-is-empty' });
    }

    /* ─────────────────────────────────────────────────────────────── settings */

    /** Slider plus (optionally) a number box. Both write through the same
     *  commit, so the two stay in lockstep without any local state. */
    function Row({ name, value, min, max, step, format, numeric, onChange }) {
      const clampTo = (raw) => {
        const n = Number(raw);
        if (!Number.isFinite(n)) return Number(value);
        return Math.min(Number(max), Math.max(Number(min), n));
      };
      return h(
        'label',
        { className: 'rill-row' },
        h('span', { className: 'rill-row__name' }, name),
        h('input', {
          className: 'rill-range',
          type: 'range',
          min,
          max,
          step,
          value,
          onChange: (event) => onChange(Number(event.target.value)),
        }),
        numeric
          ? h('input', {
              className: 'rill-num',
              type: 'number',
              min,
              max,
              step,
              value: Math.round(Number(value || 0) * 1000) / 1000,
              onChange: (event) => onChange(clampTo(event.target.value)),
            })
          : null,
        h('span', { className: 'rill-row__val' }, format(value))
      );
    }

    function Group({ label, children }) {
      return h(
        'section',
        { className: 'rill-group' },
        h('div', { className: 'rill-group__label' }, label),
        children
      );
    }

    function SettingsPage() {
      const [settings, setSettings] = React.useState(() => readStore());
      const [notice, setNotice] = React.useState('');
      const fileRef = React.useRef(null);

      /** Single funnel: every control writes through `update` and re-reads. */
      const commit = React.useCallback((patch) => {
        setSettings(update(patch));
      }, []);

      /** Slider read-outs. They lived beside the diagnostics block that was
       *  removed in 1.0.9 — which took them with it and blanked the page. */
      const pct = (v) => `${Math.round(Number(v || 0) * 100)}%`;
      const px = (v) => `${Math.round(Number(v || 0))}px`;

      const pickWallpaper = (file) => {
        if (!file) return;
        if (!/^image\//.test(file.type)) {
          setNotice('只接受图片文件。');
          return;
        }
        setNotice('正在处理图片…');
        const finish = (dataUrl, note) => {
          const next = update({ wallpaper: dataUrl });
          setSettings(next);
          const persisted = window.localStorage.getItem(STORE_KEY) !== null;
          setNotice(
            persisted
              ? `${note} · 已保存`
              : `${note} · 但本地存储装不下，刷新后会丢（图再小一点）`
          );
        };
        const reader = new FileReader();
        reader.onerror = () => setNotice('读取图片失败。');
        reader.onload = () => {
          const src = String(reader.result || '');
          if (/^data:image\/svg/.test(src) && src.length < 900000) {
            finish(src, 'SVG 壁纸');
            return;
          }
          const img = new window.Image();
          img.onerror = () => finish(src, '无法解码，按原图使用');
          img.onload = () => {
            const maxEdge = 1920;
            const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
            canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              finish(src, '无法压缩，按原图使用');
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            let quality = 0.82;
            let out = canvas.toDataURL('image/jpeg', quality);
            while (out.length > 2500000 && quality > 0.42) {
              quality -= 0.12;
              out = canvas.toDataURL('image/jpeg', quality);
            }
            finish(out, `壁纸 ${canvas.width}×${canvas.height} · ${Math.round(out.length / 1024)} KB`);
          };
          img.src = src;
        };
        reader.readAsDataURL(file);
      };

      const TABS = [
        ['style', '风格'],
        ['palette', '配色'],
        ['appearance', '外观'],
        ['glass', '玻璃'],
        ['wallpaper', '壁纸'],
      ];
      const [tab, setTab] = React.useState(() => {
        try {
          const saved = window.localStorage.getItem(TAB_KEY);
          return TABS.some((entry) => entry[0] === saved) ? saved : 'style';
        } catch (error) {
          return 'style';
        }
      });
      const pickTab = (value) => {
        setTab(value);
        try {
          window.localStorage.setItem(TAB_KEY, value);
        } catch (error) {
          /* private mode: the tab still works for this session */
        }
      };
      const glassOn = settings.style === STYLE_GLASS;

      return h(
        'div',
        { className: 'rill-page' },
        h(
          'header',
          { className: 'rill-page__head' },
          h(
            'div',
            null,
            h('div', { className: 'rill-page__title' }, 'Rill Industrial'),
            h(
              'div',
              { className: 'rill-page__sub' },
              'industrial electronics · rectilinear · mica glass'
            )
          ),
          h('span', { className: 'rill-page__badge' }, `v${VERSION}`)
        ),

        h(
          Group,
          { label: '开关 / switch' },
          h(
            'div',
            { className: 'rill-row' },
            h(
              'button',
              {
                className: 'rill-btn',
                type: 'button',
                'data-on': settings.enabled === false ? '0' : '1',
                onClick: () => commit({ enabled: settings.enabled === false }),
              },
              settings.enabled === false ? '皮肤已停用 · 点此启用' : '皮肤已启用 · 点此停用'
            ),
            settings.enabled === false
              ? h('span', { className: 'rill-hint' }, '当前是原生外观，设置仍保留。')
              : null
          )
        ),

        h(
          'div',
          { className: 'rill-tabs' },
          TABS.map(([key, label]) =>
            h(
              'button',
              {
                key,
                type: 'button',
                className: 'rill-tab',
                'data-on': tab === key ? '1' : '0',
                onClick: () => pickTab(key),
              },
              label
            )
          )
        ),

        tab === 'style'
          ? h(
              Group,
              { label: '风格 / style' },
              h(
                'div',
                { className: 'rill-row' },
                h('span', { className: 'rill-row__name' }, '外观风格'),
                h(
                  'div',
                  { className: 'rill-seg' },
                  [
                    [STYLE_INDUSTRIAL, '工业'],
                    [STYLE_GLASS, '玻璃'],
                  ].map(([value, label]) =>
                    h(
                      'button',
                      {
                        key: value,
                        type: 'button',
                        'data-on': settings.style === value ? '1' : '0',
                        onClick: () => commit({ style: value }),
                      },
                      label
                    )
                  )
                )
              ),
              h(
                'div',
                { className: 'rill-hint' },
                '工业是原有的直角硬边外观；玻璃是云母玻璃复刻，配色与壁纸两套共用。'
              )
            )
          : null,

        tab === 'palette'
          ? h(
              Group,
              { label: '主题配色 / palette' },
              h(
                'div',
                { className: 'rill-swatches' },
                THEME_ORDER.map((key) => {
                  const t = THEMES[key];
                  const d = t.dark;
                  return h(
                    'button',
                    {
                      key,
                      type: 'button',
                      className: 'rill-swatch',
                      'data-on': settings.theme === key ? '1' : '0',
                      onClick: () => commit({ theme: key }),
                    },
                    h(
                      'span',
                      { className: 'rill-swatch__bar' },
                      h('i', { style: { background: tri(d.bg) } }),
                      h('i', { style: { background: tri(d.surf) } }),
                      h('i', { style: { background: tri(d.surf2) } }),
                      h('i', { style: { background: tri(t.accent.dark) } }),
                      // Fifth stripe only where the palette declares its own
                      // interaction colour, so the swatch shows what you get.
                      t.accent2 ? h('i', { style: { background: tri(t.accent2.dark) } }) : null
                    ),
                    h('span', { className: 'rill-swatch__name' }, t.name),
                    h('span', { className: 'rill-swatch__en' }, t.en)
                  );
                })
              ),
              h(
                'div',
                { className: 'rill-hint' },
                '配色只改写结构色与强调色；赭笺与曙绯是纸，文字会翻成墨色。'
              )
            )
          : null,

        tab === 'appearance'
          ? h(
              'div',
              { className: 'rill-stack' },
              h(
                Group,
                { label: '外观 / appearance' },
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '明暗跟随'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      ['auto', '跟随系统'],
                      ['light', '浅色'],
                      ['dark', '深色'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: value,
                          type: 'button',
                          'data-on': settings.mode === value ? '1' : '0',
                          onClick: () => commit({ mode: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                glassOn
                  ? h(
                      'div',
                      { className: 'rill-hint' },
                      '玻璃主题下四栏不透明度改用下面的玻璃参数，这几条只在工业风格生效。'
                    )
                  : null,
                h(Row, {
                  name: '左侧栏不透明度',
                  value: settings.alphaSide,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ alphaSide: v }),
                }),
                h(Row, {
                  name: '右侧栏不透明度',
                  value: settings.alphaRight,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ alphaRight: v }),
                }),
                h(Row, {
                  name: '底栏不透明度',
                  value: settings.alphaBottom,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ alphaBottom: v }),
                }),
                h(Row, {
                  name: '会话标题条不透明度',
                  value: settings.alphaHeader,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ alphaHeader: v }),
                }),
                h(Row, {
                  name: '对话框透明度',
                  value: settings.glassAlpha,
                  min: 0.08,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ glassAlpha: v }),
                }),
                h(Row, {
                  name: '对话框模糊度',
                  value: settings.glassBlur,
                  min: 0,
                  max: 40,
                  step: 1,
                  format: px,
                  numeric: true,
                  onChange: (v) => commit({ glassBlur: v }),
                }),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '扫描质感'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.scanlines === value ? '1' : '0',
                          onClick: () => commit({ scanlines: value }),
                        },
                        label
                      )
                    )
                  )
                )
              ),
              h(
                Group,
                { label: '交互 / interaction' },
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '拖动滑块时隐藏面板'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': (settings.hideOnDrag !== false) === value ? '1' : '0',
                          onClick: () => commit({ hideOnDrag: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-hint' },
                  '按住滑块时整块设置面板让到一边，好让你看清背后的变化；松手立刻回来。'
                ),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '压暗设置背景'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': (settings.dimSheet !== false) === value ? '1' : '0',
                          onClick: () => commit({ dimSheet: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-hint' },
                  '开启时设置页背后压一层暗；关掉就与平时一模一样，调色时看到的才是真实亮度。'
                )
              ),
              THEMES[settings.theme] && THEMES[settings.theme].paper
                ? h(
                    Group,
                    { label: '纸张纹理 / paper' },
                    h(Row, {
                      name: '纹理强度',
                      value: settings.paperGrain,
                      min: 0,
                      max: 1,
                      step: 0.05,
                      format: pct,
                      numeric: true,
                      onChange: (v) => commit({ paperGrain: v }),
                    }),
                    h(
                      'div',
                      { className: 'rill-hint' },
                      '只在纸系配色（赭笺 / 曙绯）下出现：0 是干净纸面，100 是最粗糙的旧纸。'
                    )
                  )
                : null
            )
          : null,

        tab === 'glass'
          ? h(
              'div',
              { className: 'rill-tabbody' },
              glassOn
                ? null
                : h(
                    'div',
                    { className: 'rill-hint' },
                    '当前是工业风格，这些参数先存着；切到玻璃后立刻生效。'
                  ),
              h(
                Group,
                { label: '玻璃材质 / glass' },
                h(Row, {
                  name: '磨砂度',
                  value: settings.frost,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ frost: v }),
                }),
                h(Row, {
                  name: '会话薄纱',
                  value: settings.veil,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ veil: v }),
                }),
                h(Row, {
                  name: '会话模糊度',
                  value: settings.blurChat,
                  min: 0,
                  max: 40,
                  step: 1,
                  format: px,
                  numeric: true,
                  onChange: (v) => commit({ blurChat: v }),
                }),
                h(Row, {
                  name: '页面模糊度',
                  value: settings.blurPages,
                  min: 0,
                  max: 40,
                  step: 1,
                  format: px,
                  numeric: true,
                  onChange: (v) => commit({ blurPages: v }),
                }),
                h(Row, {
                  name: '菜单与弹层不透明度',
                  value: settings.menuOpacity,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ menuOpacity: v }),
                }),
                h(Row, {
                  name: '侧栏薄纱',
                  value: settings.sideVeil,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ sideVeil: v }),
                }),
                h(Row, {
                  name: '侧栏模糊度',
                  value: settings.sideBlur,
                  min: 0,
                  max: 40,
                  step: 1,
                  format: px,
                  numeric: true,
                  onChange: (v) => commit({ sideBlur: v }),
                }),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '边缘淡出'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.edgeFade === value ? '1' : '0',
                          onClick: () => commit({ edgeFade: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '接缝模糊'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.seams === value ? '1' : '0',
                          onClick: () => commit({ seams: value }),
                        },
                        label
                      )
                    )
                  )
                )
              ),
              h(
                Group,
                { label: '流体背景 / fluid' },
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '流体板'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.fluid === value ? '1' : '0',
                          onClick: () => commit({ fluid: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(Row, {
                  name: '流体色调',
                  value: settings.fluidHue,
                  min: 0,
                  max: 360,
                  step: 1,
                  format: (v) => `${Math.round(Number(v || 0))}°`,
                  numeric: true,
                  onChange: (v) => commit({ fluidHue: v }),
                }),
                h(Row, {
                  name: '流体深浅',
                  value: settings.fluidDepth,
                  min: 0,
                  max: 100,
                  step: 1,
                  format: (v) => `${Math.round(Number(v || 0))}`,
                  numeric: true,
                  onChange: (v) => commit({ fluidDepth: v }),
                }),
                h(Row, {
                  name: '流体不透明度',
                  value: settings.fluidOpacity,
                  min: 0,
                  max: 1,
                  step: 0.01,
                  format: pct,
                  numeric: true,
                  onChange: (v) => commit({ fluidOpacity: v }),
                }),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '交互涟漪'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.ripples === value ? '1' : '0',
                          onClick: () => commit({ ripples: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-hint' },
                  '流体板画在壁纸之上，关掉它才露出自己的图。'
                )
              ),
              h(
                Group,
                { label: '装饰 / decor' },
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '粒子鲸鱼'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.whale === value ? '1' : '0',
                          onClick: () => commit({ whale: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '鼠标辉光'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.spotlight === value ? '1' : '0',
                          onClick: () => commit({ spotlight: value }),
                        },
                        label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'rill-row' },
                  h('span', { className: 'rill-row__name' }, '菜单点击保持'),
                  h(
                    'div',
                    { className: 'rill-seg' },
                    [
                      [true, '开启'],
                      [false, '关闭'],
                    ].map(([value, label]) =>
                      h(
                        'button',
                        {
                          key: String(value),
                          type: 'button',
                          'data-on': settings.menuHold === value ? '1' : '0',
                          onClick: () => commit({ menuHold: value }),
                        },
                        label
                      )
                    )
                  )
                )
              )
            )
          : null,

        tab === 'wallpaper'
          ? h(
              Group,
              { label: '壁纸 / wallpaper' },
              h(
                'div',
                { className: 'rill-row' },
                h('input', {
                  className: 'rill-text',
                  type: 'text',
                  spellCheck: false,
                  placeholder: '粘贴图片地址，或选择本地文件',
                  value: settings.wallpaper.startsWith('data:') ? '' : settings.wallpaper,
                  onChange: (event) => commit({ wallpaper: event.target.value.trim() }),
                }),
                h(
                  'button',
                  {
                    className: 'rill-btn',
                    type: 'button',
                    onClick: () => (fileRef.current ? fileRef.current.click() : null),
                  },
                  '选择文件'
                ),
                h('input', {
                  ref: fileRef,
                  type: 'file',
                  accept: 'image/*',
                  style: { display: 'none' },
                  onChange: (event) => pickWallpaper(event.target.files && event.target.files[0]),
                }),
                h(
                  'button',
                  {
                    className: 'rill-btn',
                    type: 'button',
                    onClick: () => {
                      commit({ wallpaper: '' });
                      setNotice('壁纸已清除。');
                    },
                  },
                  '清除'
                )
              ),
              settings.wallpaper
                ? h('div', {
                    className: 'rill-wall-preview',
                    title: '当前壁纸预览',
                    style: {
                      backgroundImage: `url("${String(settings.wallpaper).replace(/"/g, '%22')}")`,
                    },
                  })
                : h(
                    'div',
                    { className: 'rill-hint' },
                    '还没有壁纸。选一张本地图片即可（会自动压缩后保存）。'
                  ),
              h(Row, {
                name: '壁纸不透明度',
                value: 1 - Number(settings.wallpaperOpacity || 0),
                min: 0,
                max: 1,
                step: 0.01,
                format: pct,
                numeric: true,
                onChange: (v) => commit({ wallpaperOpacity: 1 - v }),
              }),
              h(Row, {
                name: '壁纸模糊度',
                value: settings.wallpaperBlur,
                min: 0,
                max: 40,
                step: 1,
                format: px,
                numeric: true,
                onChange: (v) => commit({ wallpaperBlur: v }),
              }),
              notice ? h('div', { className: 'rill-hint', 'data-warn': '1' }, notice) : null
            )
          : null,

        h(
          'div',
          { className: 'rill-row' },
          h(
            'button',
            {
              className: 'rill-btn',
              type: 'button',
              onClick: () => {
                commit({ ...DEFAULTS });
                setNotice('已恢复出厂设置。');
              },
            },
            '恢复默认'
          ),
          h('div', { className: 'rill-hint' }, '设置只存在本机，不上传。')
        )
      );
    }

    /* ══════════════════════════════════════════════════════════ glass runtime */

    const FLUID_LAYER_ID = 'rill-fluid-layer';
    const FLUID_ID = 'rill-fluid-canvas';
    const WHALE_ID = 'rill-whale-holder';
    const FADE_ATTR = 'data-rill-fade';
    const SEAM_ATTR = 'data-rill-seam';
    const SPOT_ATTR = 'data-rill-spot';
    const GLOW_ATTR = 'data-rill-glow';
    const LIFT_VAR = '--rill-scroll-lift';
    const TAB_KEY = 'rill-industrial-skin:panel-tab';
    const HUE_BASE = 217;

    const reducedMotion = () =>
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;

    /* ── fluid tones ─────────────────────────────────────────────────────────
     One hue dial, one depth dial, three stops: the deep colour, the mid wash
     and the pale highlight. Kept as HSL ramps so a single number walks the
     whole board from inky to almost-white without a palette table. */
    function hslTri(h, s, l) {
      const hh = ((h % 360) + 360) % 360;
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
      const m = l - c / 2;
      let r = 0;
      let g = 0;
      let b = 0;
      if (hh < 60) [r, g, b] = [c, x, 0];
      else if (hh < 120) [r, g, b] = [x, c, 0];
      else if (hh < 180) [r, g, b] = [0, c, x];
      else if (hh < 240) [r, g, b] = [0, x, c];
      else if (hh < 300) [r, g, b] = [x, 0, c];
      else [r, g, b] = [c, 0, x];
      return [r + m, g + m, b + m];
    }

    function fluidTones(hue, depth, mode) {
      const h = ((Number(hue) || 0) + HUE_BASE) % 360;
      const d = clamp((Number(depth) || 0) / 100, 0, 1);
      const ramp = (deep, mid, pale) =>
        d < 0.5 ? deep + (mid - deep) * (d / 0.5) : mid + (pale - mid) * ((d - 0.5) / 0.5);
      if (mode === 'light') {
        return {
          color1: hslTri(h, 1, ramp(0.27, 0.45, 0.9)),
          color2: hslTri(h, 0.55, 0.86),
          color3: hslTri(h, 0.25, 0.955),
        };
      }
      return {
        color1: hslTri(h, 0.85, ramp(0, 0.46, 0.62)),
        color2: hslTri(h, 0.9, ramp(0, 0.305, 0.45)),
        color3: hslTri(h, 0.5, ramp(0, 0.075, 0.1)),
      };
    }

    /* ── fluid shader ────────────────────────────────────────────────────────
     WebGL2, two passes: a quarter-resolution flow field that decays and takes
     a pointer brush, sampled by a full-resolution domain-warped noise pass.
     Verbatim maths; the wiring here keeps the 30fps throttle and the 1.5x
     pixel-ratio cap so an idle skin costs about as much as a still image. */
    const VERT_SRC = `#version 300 es
in vec4 a_position;
out vec2 vUv;
void main() {
  vUv = a_position.xy * 0.5 + 0.5;
  gl_Position = a_position;
}
`;

    const FLOW_SRC = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D u_prev;
uniform vec2 u_mouse;
uniform vec2 u_velocity;
uniform float u_brushRadius;
uniform float u_brushStrength;
uniform float u_decay;
out vec4 fragColor;
void main() {
  vec4 prev = texture(u_prev, vUv);
  prev.r *= u_decay;
  prev.gb = mix(vec2(0.5), prev.gb, u_decay);
  float dist = distance(vUv, u_mouse);
  float influence = exp(-dist * dist / (u_brushRadius * u_brushRadius * 0.5));
  influence = max(0.0, influence - 0.01);
  float speed = length(u_velocity);
  float presenceStrength = u_brushStrength * 0.3;
  float velBonus = min(speed * 3.0, 0.7) * u_brushStrength;
  float totalStrength = presenceStrength + velBonus;
  prev.r = max(prev.r, influence * totalStrength);
  float blendAmt = influence * min(totalStrength, 0.4) * 0.3;
  prev.g = mix(prev.g, clamp(u_velocity.x * 2.0 + 0.5, 0.0, 1.0), blendAmt);
  prev.b = mix(prev.b, clamp(u_velocity.y * 2.0 + 0.5, 0.0, 1.0), blendAmt);
  fragColor = prev;
}
`;

    const DISPLAY_SRC = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;
uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1, u_color2, u_color3;
uniform float u_colorCount;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;
uniform vec2 u_offset;
uniform sampler2D u_flowmap;
uniform float u_distortBoost;
uniform float u_noiseBoost;
uniform float u_swirlBoost;
out vec4 fragColor;
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123); }
float noise(vec2 st) {
  vec2 i = floor(st); vec2 f = fract(st);
  float a = random(i), b = random(i + vec2(1,0)), c = random(i + vec2(0,1)), d = random(i + vec2(1,1));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
vec3 blend_multi(float mixer, float softness) {
  float edge = 1.0 - softness;
  vec3 col = u_color1.rgb;
  if (u_colorCount > 1.5) { col = mix(col, u_color2.rgb, smoothstep(0.0 + 0.35*edge, 0.7 - 0.35*edge, mixer)); }
  if (u_colorCount > 2.5) { col = mix(col, u_color3.rgb, smoothstep(0.3 + 0.35*edge, 1.0 - 0.35*edge, mixer)); }
  return col;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float t = .5 * u_time;
  float ns = .0005 + .006 * u_scale;
  uv -= .5; uv *= (ns * u_resolution); uv = rotate(uv, u_rotation * .5 * PI);
  uv /= u_pixelRatio; uv += .5; uv += u_offset;
  vec2 fragUV = gl_FragCoord.xy / u_resolution.xy;
  vec4 flow = texture(u_flowmap, fragUV);
  float influence = flow.r;
  vec2 flowDir = (flow.gb - 0.5) * 2.0;
  float n1 = noise(uv + t), n2 = noise(uv*2. - t);
  float angle = n1 * TWO_PI;
  float totalDistortion = u_distortion + influence * u_distortBoost;
  uv.x += 4. * totalDistortion * n2 * cos(angle);
  uv.y += 4. * totalDistortion * n2 * sin(angle);
  uv += flowDir * influence * 0.15;
  if (influence > 0.001) {
    float localNoise = noise(uv * 2.0 + t * 1.5);
    uv += influence * u_noiseBoost * vec2(cos(localNoise * TWO_PI), sin(localNoise * TWO_PI));
  }
  float iters = ceil(clamp(u_swirlIterations, 1., 30.));
  float swirlAmt = clamp(u_swirl, 0., 2.) + influence * u_swirlBoost;
  for (float i = 1.; i <= 30.0; i++) {
    if (i > iters) break;
    uv.x += swirlAmt / i * cos(t + i*1.5*uv.y);
    uv.y += swirlAmt / i * cos(t + i*1.*uv.x);
  }
  float proportion = clamp(u_proportion, 0., 1.);
  vec2 cuv = uv * (.5 + 3.5 * u_shapeScale);
  float shape = .5 + .5 * sin(cuv.x) * cos(cuv.y);
  float mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  vec3 col = blend_multi(mixer, clamp(u_softness, 0., 1.));
  fragColor = vec4(col, 1.0);
}
`;

    const FLUID_BASE = {
      mouseRadius: 0.22,
      mouseStrength: 1.1,
      decay: 0.96,
      distortBoost: 1.35,
      noiseBoost: 0,
      swirlBoost: 0.45,
      speed: 14,
      distortion: 20,
      swirl: 12,
      swirlIterations: 8,
      scale: 0.5,
      rotation: -5,
      proportion: 50,
      softness: 100,
      shapeScale: 10,
      offsetX: 0,
      offsetY: 65,
    };

    function mountFluid(canvas, tones) {
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'low-power',
      });
      if (!gl) return null;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          console.error('[rill] fluid shader:', gl.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fsFlow = compile(gl.FRAGMENT_SHADER, FLOW_SRC);
      const fsDisplay = compile(gl.FRAGMENT_SHADER, DISPLAY_SRC);
      if (!vs || !fsFlow || !fsDisplay) return null;

      const link = (fs) => {
        const p = gl.createProgram();
        gl.attachShader(p, vs);
        gl.attachShader(p, fs);
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
          console.error('[rill] fluid link:', gl.getProgramInfoLog(p));
          return null;
        }
        return p;
      };
      const flowProgram = link(fsFlow);
      const displayProgram = link(fsDisplay);
      if (!flowProgram || !displayProgram) return null;

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const bindQuad = (program) => {
        const loc = gl.getAttribLocation(program, 'a_position');
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      };

      const makeTarget = (w, h, initial) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (initial) {
          const data = new Uint8Array(w * h * 4);
          for (let i = 0; i < w * h; i += 1) {
            data[i * 4] = 0;
            data[i * 4 + 1] = 128;
            data[i * 4 + 2] = 128;
            data[i * 4 + 3] = 255;
          }
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fbo, w, h };
      };

      const u = (program, name) => gl.getUniformLocation(program, name);
      const flowU = {
        prev: u(flowProgram, 'u_prev'),
        mouse: u(flowProgram, 'u_mouse'),
        velocity: u(flowProgram, 'u_velocity'),
        brushRadius: u(flowProgram, 'u_brushRadius'),
        brushStrength: u(flowProgram, 'u_brushStrength'),
        decay: u(flowProgram, 'u_decay'),
      };
      const dispU = {};
      [
        'u_time', 'u_pixelRatio', 'u_resolution', 'u_scale', 'u_rotation',
        'u_color1', 'u_color2', 'u_color3', 'u_colorCount', 'u_proportion',
        'u_softness', 'u_shapeScale', 'u_distortion', 'u_swirl',
        'u_swirlIterations', 'u_offset', 'u_flowmap', 'u_distortBoost',
        'u_noiseBoost', 'u_swirlBoost',
      ].forEach((name) => { dispU[name] = u(displayProgram, name); });

      let params = { ...FLUID_BASE, hue: 320, depth: 25 };
      let tones3 = tones;
      let width = 1;
      let height = 1;
      let flowW = 1;
      let flowH = 1;
      let read = null;
      let write = null;
      let flip = false;
      let raf = 0;
      let last = 0;
      let started = 0;
      let disposed = false;
      const pointer = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, vx: 0, vy: 0 };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = Math.max(1, Math.round((rect.width || window.innerWidth) * dpr));
        height = Math.max(1, Math.round((rect.height || window.innerHeight) * dpr));
        canvas.width = width;
        canvas.height = height;
        flowW = Math.max(1, Math.round(width / 4));
        flowH = Math.max(1, Math.round(height / 4));
        if (read) {
          gl.deleteTexture(read.tex);
          gl.deleteFramebuffer(read.fbo);
          gl.deleteTexture(write.tex);
          gl.deleteFramebuffer(write.fbo);
        }
        read = makeTarget(flowW, flowH, true);
        write = makeTarget(flowW, flowH, false);
      };

      const asVec4 = (t) => [t[0], t[1], t[2], 1];

      const frame = (now) => {
        if (disposed) return;
        if (now - last < 1000 / 30) {
          raf = requestAnimationFrame(frame);
          return;
        }
        last = now - ((now - last) % (1000 / 30));
        if (!started) started = now;

        // damped follow so an injected wake fades instead of snapping
        pointer.vx *= 0.94;
        pointer.vy *= 0.94;
        pointer.sx += (pointer.x - pointer.sx) * 0.12;
        pointer.sy += (pointer.y - pointer.sy) * 0.12;
        pointer.vx += ((pointer.x - pointer.sx) * 0.5 - pointer.vx) * 0.15;
        pointer.vy += ((pointer.y - pointer.sy) * 0.5 - pointer.vy) * 0.15;

        const src = flip ? write : read;
        const dst = flip ? read : write;
        flip = !flip;

        gl.useProgram(flowProgram);
        bindQuad(flowProgram);
        gl.viewport(0, 0, flowW, flowH);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform1i(flowU.prev, 0);
        gl.uniform2f(flowU.mouse, pointer.sx, pointer.sy);
        gl.uniform2f(flowU.velocity, pointer.vx, pointer.vy);
        gl.uniform1f(flowU.brushRadius, params.mouseRadius);
        gl.uniform1f(flowU.brushStrength, params.mouseStrength);
        gl.uniform1f(flowU.decay, params.decay);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.useProgram(displayProgram);
        bindQuad(displayProgram);
        gl.viewport(0, 0, width, height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const time = ((now - started) * 0.001 * (params.speed / 100));
        gl.uniform1f(dispU.u_time, time);
        gl.uniform1f(dispU.u_pixelRatio, Math.min(window.devicePixelRatio || 1, 1.5));
        gl.uniform2f(dispU.u_resolution, width, height);
        gl.uniform1f(dispU.u_scale, params.scale);
        gl.uniform1f(dispU.u_rotation, params.rotation / 90);
        gl.uniform4fv(dispU.u_color1, asVec4(tones3.color1));
        gl.uniform4fv(dispU.u_color2, asVec4(tones3.color2));
        gl.uniform4fv(dispU.u_color3, asVec4(tones3.color3));
        gl.uniform1f(dispU.u_colorCount, 3);
        gl.uniform1f(dispU.u_proportion, params.proportion / 100);
        gl.uniform1f(dispU.u_softness, params.softness / 100);
        gl.uniform1f(dispU.u_shapeScale, params.shapeScale / 100);
        gl.uniform1f(dispU.u_distortion, params.distortion / 100);
        gl.uniform1f(dispU.u_swirl, params.swirl / 50);
        gl.uniform1f(dispU.u_swirlIterations, params.swirlIterations);
        gl.uniform2f(dispU.u_offset, params.offsetX / 100, params.offsetY / 100);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, dst.tex);
        gl.uniform1i(dispU.u_flowmap, 0);
        gl.uniform1f(dispU.u_distortBoost, params.distortBoost);
        gl.uniform1f(dispU.u_noiseBoost, params.noiseBoost);
        gl.uniform1f(dispU.u_swirlBoost, params.swirlBoost);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        raf = requestAnimationFrame(frame);
      };

      resize();
      if (reducedMotion()) {
        started = performance.now() - 2000;
        last = 0;
        frame(performance.now());
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        raf = requestAnimationFrame(frame);
      }

      const onResize = () => {
        resize();
        if (!raf && !disposed) {
          started = performance.now() - 2000;
          last = 0;
          frame(performance.now());
          cancelAnimationFrame(raf);
          raf = 0;
        }
      };
      window.addEventListener('resize', onResize);

      return {
        /** Re-tint without re-mounting: a hue drag keeps the flow field. */
        setTones(next) {
          tones3 = next;
        },
        /** Distance-damped stir, used by the press and hover ripples. */
        stir(x, y, vx, vy) {
          pointer.x += (x - pointer.x) * 0.35;
          pointer.y += (y - pointer.y) * 0.35;
          pointer.vx += ((vx || 0) - pointer.vx) * 0.3;
          pointer.vy += ((vy || 0) - pointer.vy) * 0.3;
        },
        dispose() {
          disposed = true;
          if (raf) cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
          if (read) {
            gl.deleteTexture(read.tex);
            gl.deleteFramebuffer(read.fbo);
          }
          if (write) {
            gl.deleteTexture(write.tex);
            gl.deleteFramebuffer(write.fbo);
          }
        },
      };
    }

    /* ── particle whale ──────────────────────────────────────────────────────
     The brand mark is rasterised once at 60×60, its lit pixels become particles
     that fly in from a scattered cloud, and every frame a point light plus a
     slow tail sway keep them from reading as a static dot grid. Additive
     blending ('lighter') is what gives the assembly its glow. */
    function mountWhale(holder) {
      const GRID = 60;
      const UNIT = 0.18;
      const LIT_CUT = 0.2;
      const LIGHT_X = 4.5;
      const LIGHT_Y = 5.5;
      const LIGHT_RANGE = 14;
      const SHADE_MIN = 0.2;
      const SHADE_MAX = 0.4 * 2.79;
      const FOLLOW_X = 1.05;
      const LOOSE = 1;
      const MOUSE_RADIUS = 4.9;
      const MOUSE_STRENGTH = 0.8;
      const MOUSE_DECAY = 0.2;
      const MOUSE_DISTORT = 5;
      /* Cursor halo: particles close to the pointer brighten. Radius is in
         world units, where the mark spans roughly +/-5.4, so 2.6 covers about
         a quarter of its width and reads as a local hotspot, not a flash. */
      const MOUSE_GLOW_RADIUS = 2.2;
      const MOUSE_GLOW = 1.9;
      const FPS = 30;
      const WORLD_H = 2 * 18 * Math.tan((50 * Math.PI) / 360);

      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      holder.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      let darkMode = false;
      let particles = [];
      let scale = 1;
      let dpr = 1;
      let raf = 0;
      let last = 0;
      let startedAt = 0;
      let disposed = false;
      const mouseNdc = { x: 0, y: 0 };
      const mouseWorld = { x: 0, y: 0 };
      const pointerWorld = { x: 0, y: 0 };

      const smoothstep = (a, b, t) => {
        const x = clamp((t - a) / (b - a), 0, 1);
        return x * x * (3 - 2 * x);
      };
      const hash = (n) => {
        const v = Math.sin(n * 127.1) * 43758.5453;
        return v - Math.floor(v);
      };

      const positionHost = () => {
        const anchor =
          document.querySelector('[class*="centerCol"]') ||
          document.querySelector('[data-slot="main"]') ||
          document.body;
        const rect = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
        const baseW = rect && rect.width ? rect.width : window.innerWidth;
        const baseH = rect && rect.height ? rect.height : window.innerHeight;
        const size = Math.max(220, Math.min(660, window.innerHeight * 0.76, baseW * 0.8));
        scale = size / (GRID * UNIT);
        const left = (rect ? rect.left : 0) + Math.max(0, (baseW - size) / 2);
        const top = (rect ? rect.top : 0) + Math.max(0, (baseH - size) / 2);
        holder.style.left = `${left}px`;
        holder.style.top = `${top}px`;
        holder.style.width = `${size}px`;
        holder.style.height = `${size}px`;
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.round(size * dpr));
        canvas.height = Math.max(1, Math.round(size * dpr));
      };

      const sample = (img) => {
        const off = document.createElement('canvas');
        off.width = GRID;
        off.height = GRID;
        const c = off.getContext('2d');
        if (!c) return [];
        c.fillStyle = '#000';
        c.fillRect(0, 0, GRID, GRID);
        const fit = Math.min(GRID / img.width, GRID / img.height);
        const w = img.width * fit;
        const h = img.height * fit;
        c.drawImage(img, (GRID - w) / 2, (GRID - h) / 2, w, h);
        const data = c.getImageData(0, 0, GRID, GRID).data;
        const lum = new Float32Array(GRID * GRID);
        for (let i = 0; i < GRID * GRID; i += 1) {
          lum[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
        }
        const brightNear = (x, y) => {
          for (let dy = -2; dy <= 2; dy += 1) {
            for (let dx = -2; dx <= 2; dx += 1) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
              if (lum[ny * GRID + nx] > LIT_CUT) return true;
            }
          }
          return false;
        };
        const out = [];
        for (let e = 0; e < GRID; e += 1) {
          for (let n = 0; n < GRID; n += 1) {
            const a = lum[e * GRID + n];
            if (a <= LIT_CUT || !brightNear(n, e)) continue;
            let edge = 0;
            for (let dy = -1; dy <= 1; dy += 1) {
              for (let dx = -1; dx <= 1; dx += 1) {
                if (dx === 0 && dy === 0) continue;
                const nx = n + dx;
                const ny = e + dy;
                if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) {
                  edge += 1;
                  continue;
                }
                if (lum[ny * GRID + nx] <= LIT_CUT) edge += 1;
              }
            }
            const phi = Math.random() * Math.PI * 2;
            const theta = Math.acos(2 * Math.random() - 1);
            const rad = 3 * (0.4 + 0.6 * Math.random());
            out.push({
              x: (n - GRID / 2) * UNIT,
              y: (GRID / 2 - e) * UNIT,
              edge: edge / 8,
              opacity: 0.55 + 0.45 * Math.min(1, a * 1.4),
              sx: Math.sin(theta) * Math.cos(phi) * rad,
              sy: Math.sin(theta) * Math.sin(phi) * rad,
            });
          }
        }
        return out;
      };

      const draw = (assembly, time) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'lighter';
        const lightX = LIGHT_X + mouseWorld.x * FOLLOW_X;
        const lightY = LIGHT_Y;
        const size = Math.max(1.1, 0.06 * scale * dpr);
        const breathe = 0.15 * Math.sin(0.4 * time);
        const base = darkMode ? [0.75, 0.8, 0.9] : [0.42, 0.44, 0.47];
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          const loose = LOOSE * (0.25 + 0.75 * p.edge) * assembly;
          let px = p.x + hash(i) * 0.05 * loose;
          let py = p.y + hash(i * 1.37 + 7) * 0.05 * loose;
          px += Math.sin(time * 0.5 + i * 0.53) * 0.06 * loose;
          py += Math.cos(time * 0.42 + i * 0.71) * 0.06 * loose;
          const tail = smoothstep(0.5, 4.5, p.x) * LOOSE * assembly;
          py += Math.sin(time * 1.1 - p.x * 0.7) * 0.1 * tail;
          px += Math.cos(time * 0.9 - p.x * 0.55) * 0.06 * tail;
          px = p.sx + (px - p.sx) * assembly;
          py = p.sy + (py - p.sy) * assembly;
          if (assembly > 0.8) {
            const mx = mouseWorld.x;
            const my = mouseWorld.y;
            let dx = px - mx;
            let dy = py - my;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0.0001 && dist < MOUSE_RADIUS) {
              const t = 1 - dist / MOUSE_RADIUS;
              const force = t * t * t * ((assembly - 0.8) * 5) * MOUSE_STRENGTH;
              const angle = Math.sin(i * 0.37 + time * 0.5) * MOUSE_DISTORT;
              dx /= dist;
              dy /= dist;
              px += (dx * Math.cos(angle) - dy * Math.sin(angle)) * force * 2;
              py += (dx * Math.sin(angle) + dy * Math.cos(angle)) * force * 2;
            }
          }
          /* Cursor halo — the only addition on top of 1.4.0. It reads a
             separate pointer position so the original push and light maths
             stay untouched; particles under the pointer get a small bump in
             both alpha and colour, which with lighter blending reads as a
             local glow. */
          const hdx = px - pointerWorld.x;
          const hdy = py - pointerWorld.y;
          const hot = smoothstep(MOUSE_GLOW_RADIUS, 0, Math.sqrt(hdx * hdx + hdy * hdy)) * MOUSE_GLOW * assembly;
          const ldx = px - lightX;
          const ldy = py - lightY;
          const lit = clamp(1 - Math.sqrt(ldx * ldx + ldy * ldy) / LIGHT_RANGE, 0, 1);
          const vLight = SHADE_MIN + SHADE_MAX * lit * lit;
          const rad = Math.sqrt(px * px + py * py);
          const glow = smoothstep(8, 0, rad) * 0.3 * assembly;
          const baseAlpha = 0.45 + 0.3 * assembly;
          const shimmer = Math.sin(time * 1.5 + px * 5 + py * 3) * 0.1 + 0.9;
          const alpha = Math.min(1, p.opacity * (baseAlpha + glow + hot * 0.55) * shimmer * Math.min(vLight, 1));
          if (alpha <= 0.004) continue;
          const r = Math.min(255, Math.round((base[0] * assembly + glow * 0.2 + hot * 0.45) * vLight * 255));
          const g = Math.min(255, Math.round((base[1] * assembly + glow * 0.3 + hot * 0.5) * vLight * 255));
          const b = Math.min(255, Math.round((base[2] * assembly + glow * 0.5 + hot * 0.6) * vLight * 255));
          ctx.fillStyle = "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
          ctx.fillRect(
            canvas.width / dpr / 2 + px * scale - size / 2,
            canvas.height / dpr / 2 - (py + breathe) * scale - size / 2,
            size,
            size
          );
        }
        ctx.globalCompositeOperation = 'source-over';
      };

      const step = (now) => {
        if (disposed) return;
        if (now - last < 1000 / FPS) {
          raf = requestAnimationFrame(step);
          return;
        }
        last = now - ((now - last) % (1000 / FPS));
        positionHost();
        const elapsed = (now - startedAt) / 1000;
        const raw = clamp((elapsed - 0.3) / 2.5, 0, 1);
        const eased = 1 - Math.pow(1 - raw, 3);
        const assembly = smoothstep(0, 1, eased);
        const targetX = (mouseNdc.x * WORLD_H) / 2;
        mouseWorld.x += (targetX - mouseWorld.x) * MOUSE_DECAY;
        mouseWorld.y += (0 - mouseWorld.y) * MOUSE_DECAY;
        draw(assembly, elapsed);
        raf = requestAnimationFrame(step);
      };

      const onMove = (event) => {
        const rect = holder.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mouseNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNdc.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
        pointerWorld.x = (mouseNdc.x * WORLD_H) / 2;
        pointerWorld.y = (mouseNdc.y * WORLD_H) / 2;
      };
      window.addEventListener('pointermove', onMove, { passive: true });

      const onResize = () => positionHost();
      window.addEventListener('resize', onResize);

      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><path fill="#fff" d="' +
        DSH_MARK_D +
        '"/></svg>';
      const img = new Image();
      img.onload = () => {
        particles = sample(img);
        positionHost();
        startedAt = performance.now();
        if (reducedMotion()) {
          draw(1, 2);
          return;
        }
        raf = requestAnimationFrame(step);
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

      return {
        setDark(dark) {
          if (darkMode === dark) return;
          darkMode = dark;
          holder.dataset.scheme = dark ? 'dark' : 'light';
          if (reducedMotion() && particles.length) draw(1, 2);
        },
        dispose() {
          disposed = true;
          if (raf) cancelAnimationFrame(raf);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('resize', onResize);
          if (holder.parentNode) holder.parentNode.removeChild(holder);
        },
      };
    }

    /* ── cursor spotlight (D25) ─────────────────────────────────────────────
     A radial wash painted under the glass, positioned at the pointer. It is a
     child of the surface rather than a document-level layer so it inherits the
     card's radius for free and can never escape its own card. */
    function mountSpotlight() {
      const CANDIDATES = '[data-composer-card], [data-rill-surface], [data-rill-add]';
      let raf = 0;
      let current = null;
      let disposed = false;

      const ensureGlow = (node) => {
        if (!node || node.getAttribute(SPOT_ATTR) === '1') return;
        const glow = document.createElement('div');
        glow.setAttribute(GLOW_ATTR, '1');
        glow.setAttribute('aria-hidden', 'true');
        node.appendChild(glow);
        node.setAttribute(SPOT_ATTR, '1');
        // Only tags nodes that are safe to position: a spot needs a box.
        if (getComputedStyle(node).position === 'static') node.style.position = 'relative';
      };

      const scan = () => {
        if (disposed) return;
        let nodes;
        try {
          nodes = document.querySelectorAll(CANDIDATES);
        } catch (error) {
          return;
        }
        for (let i = 0; i < nodes.length; i += 1) ensureGlow(nodes[i]);
      };

      const paint = (spot, event) => {
        const glow = spot.querySelector(`:scope > [${GLOW_ATTR}]`);
        if (!glow) return;
        const rect = spot.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        glow.style.backgroundImage =
          `radial-gradient(180px at ${x}px ${y}px, var(--rill-spot-color), transparent 70%)`;
      };

      const onMove = (event) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (disposed) return;
          const target = event.target;
          const spot =
            target && target.closest ? target.closest(`[${SPOT_ATTR}]`) : null;
          if (current && current !== spot) current.removeAttribute('data-spot-on');
          current = spot;
          if (!spot) return;
          spot.setAttribute('data-spot-on', '1');
          paint(spot, event);
        });
      };

      const onOut = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const spot = target.closest(`[${SPOT_ATTR}]`);
        if (spot && spot !== current) spot.removeAttribute('data-spot-on');
      };

      scan();
      const keeper = window.setInterval(scan, 1200);
      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerout', onOut, { passive: true });

      return {
        dispose() {
          disposed = true;
          window.clearInterval(keeper);
          if (raf) cancelAnimationFrame(raf);
          document.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerout', onOut);
          const tagged = document.querySelectorAll(`[${SPOT_ATTR}]`);
          for (let i = 0; i < tagged.length; i += 1) {
            const glow = tagged[i].querySelector(`:scope > [${GLOW_ATTR}]`);
            if (glow && glow.parentNode) glow.parentNode.removeChild(glow);
            tagged[i].removeAttribute(SPOT_ATTR);
            tagged[i].removeAttribute('data-spot-on');
          }
        },
      };
    }

    /* ── host stamping ─────────────────────────────────────────────────────
     The shell ships stable data hooks for the conversation and the composer
     card, but not for the boxes around them: the input bar root, the stat
     chips, the new-session button and the plus bead all live on hashed class
     names. Rather than hard-code a hash (they change every release), find each
     box structurally once per pass and tag it with an attribute of our own.
     Every stamp is idempotent and cheap: a handful of querySelector calls,
     coalesced into one animation frame. */
    const STAMP_ATTR = 'data-rill-stamp';
    const SHEET_ATTR = 'data-rill-sheet';

    /* The sidebar column ships an opaque inner pane. Clearing it is what lets
       --rill-side-veil and --rill-blur-side do anything: measured with the pane
       in place, a 0.15 -> 0.98 veil sweep moved one sampled pixel by three
       levels. Match by geometry, not by the hashed class name. */
    function clearSideSheets() {
      const col = document.querySelector('[class*="sidebarCol"]');
      if (!col) return 0;
      const box = col.getBoundingClientRect();
      if (!box.width || !box.height) return 0;
      let marked = 0;
      const all = col.querySelectorAll('div');
      for (let i = 0; i < all.length && i < 80; i += 1) {
        const node = all[i];
        const rect = node.getBoundingClientRect();
        if (rect.width < box.width * 0.7 || rect.height < box.height * 0.7) continue;
        const bg = window.getComputedStyle(node).backgroundColor || '';
        const match = /rgba?\(([^)]+)\)/.exec(bg);
        if (!match) continue;
        const parts = match[1].split(',').map((v) => Number(v.trim()));
        const a = parts.length > 3 ? parts[3] : 1;
        if (!(a > 0.05)) continue;
        if (node.getAttribute(SHEET_ATTR) !== '1') {
          node.setAttribute(SHEET_ATTR, '1');
          marked += 1;
        }
      }
      return marked;
    }

    function stampHost() {
      if (!document.body) return;
      const mark = (node, name) => {
        if (!node) return;
        if (node.getAttribute(STAMP_ATTR) !== name) node.setAttribute(STAMP_ATTR, name);
      };

      // The composer root is the only parent that owns both the card and the
      // dock as direct children.
      let bar = null;
      try {
        bar = document.querySelector('div:has(> [data-composer-card])');
      } catch (error) {
        bar = null;
      }
      if (bar) {
        if (bar.getAttribute('data-rill-inputbar') !== '1') bar.setAttribute('data-rill-inputbar', '1');
        const card = bar.querySelector(':scope > [data-composer-card]');
        const dock = bar.querySelector(':scope > [data-composer-dock]');
        Array.prototype.forEach.call(
          bar.querySelectorAll('[data-composer-stat]'),
          (node) => {
            if (node.getAttribute('data-rill-stat') !== '1') node.setAttribute('data-rill-stat', '1');
          }
        );
        if (card) {
          const plus = card.querySelector('button[class*="add"], [class*="add"][role="button"]');
          if (plus) {
            if (plus.getAttribute('data-rill-add') !== '1') plus.setAttribute('data-rill-add', '1');
            mark(plus, 'add');
          }
        }
        if (dock && dock.parentNode) mark(dock, 'dock');
      clearSideSheets();
      }

      // New-session bead: a <button> whose class hash ends in newSession.
      Array.prototype.forEach.call(
        document.querySelectorAll('button[class*="newSession"]'),
        (node) => {
          if (node.getAttribute('data-rill-surface') !== '1') node.setAttribute('data-rill-surface', '1');
        }
      );

      // Trajectory pane: the composer overlay host doubles as its anchor.
      const overlay = document.querySelector('[data-conversation-composer-overlay]');
      if (overlay) mark(overlay, 'trajectory');
    }

    /* ── edge geometry: page fades and the two seam bands (C20 / C21) ───────
     The floating header and the fused composer leave two bare strips between
     the transcript and the chrome. They get a blur band each, sized to the
     live boxes, plus the scrollport gets a negative top margin so its first
     line starts under the header card instead of behind it. Every write is
     diffed first: the observers fire many times a second during streaming and
     none of them should touch the DOM when the geometry has not moved. */
    function startEdges() {
      if (!document.body) return null;
      const nodes = {};
      const boxes = { top: '', foot: '' };

      const ensure = (key, attr, value, tag) => {
        let node = document.querySelector(`[${attr}="${value}"]`);
        if (!node) {
          node = document.createElement(tag || 'div');
          node.setAttribute(attr, value);
          node.setAttribute('aria-hidden', 'true');
          document.body.appendChild(node);
        }
        nodes[key] = node;
        return node;
      };

      ensure('fadeTop', FADE_ATTR, 'top');
      ensure('fadeBottom', FADE_ATTR, 'bottom');
      ensure('seamTop', SEAM_ATTR, 'top');
      ensure('seamFoot', SEAM_ATTR, 'foot');

      const headerEl = () => document.querySelector('[data-phase="active"] header');
      const scrollEl = () => document.querySelector('[data-phase="active"] [data-conversation-scroll]');
      const columnEl = () =>
        document.querySelector('[class*="centerCol"]') || document.querySelector('[data-slot="main"]');
      const dockEl = () =>
        document.querySelector('[data-composer-dock]') || document.querySelector('[data-rill-inputbar]');

      const px = (v) => {
        const n = parseFloat(v);
        return Number.isFinite(n) ? n : 0;
      };

      const place = (node, box) => {
        if (!node) return;
        if (!box) {
          node.removeAttribute('data-on');
          return;
        }
        if (Math.abs(box.height) < 1) {
          node.removeAttribute('data-on');
          return;
        }
        node.setAttribute('data-on', '1');
        node.style.top = `${box.top}px`;
        node.style.left = `${box.left}px`;
        node.style.width = `${box.width}px`;
        node.style.height = `${box.height}px`;
      };

      const syncLift = () => {
        const scroll = scrollEl();
        const header = headerEl();
        if (!scroll || !header) return;
        const sRect = scroll.getBoundingClientRect();
        const hRect = header.getBoundingClientRect();
        const applied = -px(getComputedStyle(scroll).marginTop);
        const delta = sRect.top - hRect.top;
        if (Math.abs(delta) < 1) return;
        const next = Math.max(0, applied + delta);
        document.documentElement.style.setProperty(LIFT_VAR, `${next}px`);
      };

      const syncSeams = () => {
        const header = headerEl();
        const scroll = scrollEl();
        const column = columnEl();
        const dock = dockEl();
        if (!column) return;
        const cRect = column.getBoundingClientRect();
        const sRect = scroll ? scroll.getBoundingClientRect() : null;
        const hRect = header ? header.getBoundingClientRect() : null;
        const dRect = dock ? dock.getBoundingClientRect() : null;
        const left = sRect ? sRect.left : cRect.left;
        const width = sRect ? sRect.width : cRect.width;
        /* A gutter taller than this cannot be the composer gap: it means the
           dock was measured before layout. Skipping the write keeps the band
           hidden rather than blurring the entire transcript. */
        const GUTTER_MAX = 160;
        const footGap = dRect ? cRect.bottom - dRect.bottom : -1;
        const topGap = hRect ? hRect.top - cRect.top : -1;
        const key = `${cRect.top}|${hRect ? hRect.top : 0}|${dRect ? dRect.bottom : 0}|${cRect.bottom}|${left}|${width}|${topGap}|${footGap}`;
        if (key === boxes.top && key === boxes.foot) return;
        boxes.top = key;
        boxes.foot = key;
        place(
          nodes.seamTop,
          hRect && topGap >= 0 && topGap <= GUTTER_MAX
            ? { top: cRect.top, left, width, height: Math.max(0, topGap) }
            : null
        );
        place(
          nodes.seamFoot,
          dRect && footGap >= 0 && footGap <= GUTTER_MAX
            ? {
                top: dRect.bottom - 1,
                left,
                width,
                height: Math.max(0, footGap + 1),
              }
            : null
        );
      };

      let pending = 0;
      const schedule = (withLift) => {
        if (pending) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          if (withLift) syncLift();
          syncSeams();
        });
      };
      // Mouse-driven geometry changes (typing grows the composer) arrive as
      // childList mutations; rebind there too so the first paint after a
      // session switch is already correct.

      const onScroll = () => schedule(false);
      const onResize = () => schedule(true);
      window.addEventListener('resize', onResize);

      /* The shell swaps the whole conversation subtree when a session opens,
         so a listener or ResizeObserver bound once at startup ends up watching
         detached nodes and the geometry freezes at whatever the previous page
         looked like. Re-bind whenever the identity of the boxes changes. */
      let boundScroll = null;
      let ro = null;
      let roTargets = [];
      const rebind = () => {
        const scroll = scrollEl();
        if (scroll !== boundScroll) {
          if (boundScroll) boundScroll.removeEventListener('scroll', onScroll);
          if (scroll) scroll.addEventListener('scroll', onScroll, { passive: true });
          boundScroll = scroll;
        }
        if (typeof ResizeObserver !== 'function') return;
        const next = [headerEl(), scrollEl(), columnEl(), dockEl()].filter(Boolean);
        const same =
          next.length === roTargets.length && next.every((node, i) => node === roTargets[i]);
        if (same && ro) return;
        if (ro) ro.disconnect();
        ro = new ResizeObserver(() => schedule(true));
        next.forEach((node) => ro.observe(node));
        roTargets = next;
      };
      rebind();

      let mo = null;
      if (typeof MutationObserver === 'function' && document.body) {
        /* childList + subtree matters: opening a session replaces the header,
           the transcript and the composer without touching body attributes. */
        mo = new MutationObserver(() => {
          rebind();
          schedule(true);
        });
        mo.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-phase', 'class'],
        });
      }
      const timers = [120, 400, 900, 1600, 2600, 4000].map((ms) =>
        window.setTimeout(() => schedule(true), ms)
      );
      schedule(true);

      return {
        dispose() {
          if (pending) cancelAnimationFrame(pending);
          if (boundScroll) boundScroll.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onResize);
          if (ro) ro.disconnect();
          if (mo) mo.disconnect();
          timers.forEach((id) => window.clearTimeout(id));
          Object.keys(nodes).forEach((key) => {
            const node = nodes[key];
            if (node && node.parentNode) node.parentNode.removeChild(node);
          });
        },
      };
    }

    /* ── C19 · a clicked submenu stays open ─────────────────────────────────
     Hovering a `aria-haspopup` opener opens the menu; the click that follows
     immediately toggles it shut again, which is why picking an item from a
     hover-opened submenu feels like a double click. Arm on hover-in, disarm on
     click: an armed opener swallows its own click and stays open. */
    /* Blind drag: the settings panel steps aside while a slider is held.
       A slider's effect only exists on the page behind the dialog, so the
       dialog gets out of the way — pointerdown on a range inside any dialog
       drops that dialog to zero opacity, pointerup brings it straight back.
       Only the panel is touched, never the host's overlay, so nothing else on
       screen moves. Deliberately limited to `input[type=range]`: segmented
       buttons, palette cards and number boxes all read fine while you look at
       them, so they keep the panel where it is. */
    function startSliderBlind() {
      const ATTR = 'data-rill-blind';
      // Nothing to hitch onto in a stub document (test harnesses, non-DOM
      // shells) — the feature is inert there rather than fatal.
      if (!document.addEventListener) return { dispose() {} };
      let held = null;
      let watchdog = 0;
      let scrim = [];

      const release = () => {
        if (watchdog) {
          window.clearTimeout(watchdog);
          watchdog = 0;
        }
        if (held && held.hasAttribute(ATTR)) held.removeAttribute(ATTR);
        held = null;
        putScrimBack(scrim);
      };

      // The host dims everything behind a modal with a sibling scrim (a
      // rgba(0,0,0,.24) mask inside the same overlay). Leaving it up would
      // darken exactly the page the slider is being judged against, so the
      // scrim is lifted for as long as the panel is. Siblings are taken
      // structurally rather than by class name: the module hash changes
      // between host builds, the parent/child relation does not.
      const liftScrim = (panel) => {
        const wrap = panel.parentElement;
        if (!wrap) return [];
        return Array.from(wrap.children)
          .filter((node) => node !== panel && node.nodeType === 1)
          .map((node) => {
            const kept = { node, opacity: node.style.opacity, transition: node.style.transition };
            node.style.transition = 'opacity 90ms linear';
            node.style.opacity = '0';
            return kept;
          });
      };

      const putScrimBack = (kept) => {
        for (const item of kept) {
          item.node.style.opacity = item.opacity;
          item.node.style.transition = item.transition;
        }
        kept.length = 0;
      };

      const hold = (panel) => {
        if (!panel || held) return;
        held = panel;
        panel.setAttribute(ATTR, '1');
        scrim = liftScrim(panel);
        // A drag that ends outside the window, or a panel torn out mid-drag,
        // can eat the pointerup — never leave the panel invisible.
        watchdog = window.setTimeout(release, 60000);
      };

      const onDown = (event) => {
        if (event.button !== 0) return;
        if (readStore().hideOnDrag === false) return;
        const target = event.target;
        if (!target || !target.closest) return;
        if (!target.closest('input[type="range"]')) return;
        hold(target.closest('[role="dialog"]'));
      };

      const onKey = (event) => {
        if (event.key === 'Escape') release();
      };

      document.addEventListener('pointerdown', onDown, true);
      window.addEventListener('pointerup', release, true);
      window.addEventListener('pointercancel', release, true);
      window.addEventListener('blur', release);
      document.addEventListener('keydown', onKey, true);

      return {
        dispose() {
          release();
          document.removeEventListener('pointerdown', onDown, true);
          window.removeEventListener('pointerup', release, true);
          window.removeEventListener('pointercancel', release, true);
          window.removeEventListener('blur', release);
          document.removeEventListener('keydown', onKey, true);
        },
      };
    }

    // The wash behind a modal is the host's, not the theme's: it makes the panel
    // read as a floating sheet, but it also tints every colour being judged
    // through it. Off means off for the settings sheet only — the mark is put
    // on the scrim node, and the node is found structurally (a sibling of the
    // panel with a non-transparent background), so no hashed class name is
    // involved and nothing else on the page is touched.
    function startPlainSheet() {
      if (!document.addEventListener || typeof window.MutationObserver !== 'function') return { dispose() {} };
      const ATTR = 'data-rill-scrim';
      const PANEL = '[role="dialog"][data-shortcut-modal="settings"]';
      let marked = [];
      let frame = 0;
      let observer = null;

      const restore = () => {
        for (const item of marked) {
          item.node.removeAttribute(ATTR);
          item.node.style.opacity = item.opacity;
          item.node.style.transition = item.transition;
        }
        marked = [];
      };

      const look = (settings) => {
        const panel = typeof document.querySelector === 'function' ? document.querySelector(PANEL) : null;
        if (!panel || !panel.parentElement || settings.dimSheet !== false) {
          restore();
          return;
        }
        const want = [];
        for (const node of Array.from(panel.parentElement.children)) {
          if (node === panel || node.nodeType !== 1) continue;
          const bg = window.getComputedStyle ? window.getComputedStyle(node).backgroundColor : '';
          // Transparent siblings carry no wash; leave them exactly as they are.
          if (!bg || bg === 'transparent' || /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/.test(bg)) continue;
          want.push(node);
        }
        // Keep whatever is already marked so repeated paints do not fight the
        // stored inline values.
        for (const item of marked.slice()) {
          if (want.indexOf(item.node) >= 0) continue;
          item.node.removeAttribute(ATTR);
          item.node.style.opacity = item.opacity;
          item.node.style.transition = item.transition;
          marked = marked.filter((x) => x !== item);
        }
        for (const node of want) {
          if (marked.some((x) => x.node === node)) continue;
          const kept = { node, opacity: node.style.opacity, transition: node.style.transition };
          node.setAttribute(ATTR, '1');
          node.style.transition = 'opacity 120ms linear';
          node.style.opacity = '0';
          marked.push(kept);
        }
      };

      const schedule = () => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          look(readStore());
        });
      };

      const mark = (settings) => {
        // paint() calls this on every settings change, which is also how the
        // switch reaches a panel that is already open.
        look(settings && settings.dimSheet !== undefined ? settings : readStore());
      };

      if (document.body && typeof window.MutationObserver === 'function') {
        observer = new window.MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
      }
      scrimMarker = mark;

      return {
        dispose() {
          scrimMarker = null;
          if (frame) window.cancelAnimationFrame(frame);
          frame = 0;
          if (observer) observer.disconnect();
          observer = null;
          restore();
        },
      };
    }

    function startSubmenuHold() {
      const HOVER_OPENER = '[aria-haspopup="true"][aria-expanded]';
      const armed = new WeakSet();
      let disposed = false;

      const onOver = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const opener = target.closest(HOVER_OPENER);
        if (!opener) return;
        if (opener.getAttribute('aria-expanded') === 'false') armed.add(opener);
      };

      const onOut = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const opener = target.closest(HOVER_OPENER);
        if (!opener) return;
        const to = event.relatedTarget;
        if (to && opener.contains(to)) return;
        armed.delete(opener);
      };

      const onClick = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const opener = target.closest(HOVER_OPENER);
        if (!opener) return;
        const wasArmed = armed.has(opener);
        armed.delete(opener);
        if (!wasArmed) return;
        if (opener.getAttribute('aria-expanded') === 'true') {
          event.stopPropagation();
          event.preventDefault();
        }
      };

      document.addEventListener('mouseover', onOver, true);
      document.addEventListener('mouseout', onOut, true);
      document.addEventListener('click', onClick, true);

      return {
        dispose() {
          disposed = true;
          document.removeEventListener('mouseover', onOver, true);
          document.removeEventListener('mouseout', onOut, true);
          document.removeEventListener('click', onClick, true);
          void disposed;
        },
      };
    }

    /* ── B9 · ripples: pointer traffic stirs the board ─────────────────────
     Hover stirs gently, a press throws eight outward waves. Throttled per
     element so a row of buttons does not turn into a washing machine. */
    function startRipples(getFluid) {
      let disposed = false;
      const lastStir = new WeakMap();

      const stirButton = (btn, strength) => {
        const fluid = getFluid();
        if (!fluid) return;
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (rect.left + rect.width / 2) / window.innerWidth;
        const y = 1 - (rect.top + rect.height / 2) / window.innerHeight;
        fluid.stir(x, y, 0, 0, strength);
      };

      const onOver = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const btn = target.closest('button, [role="button"], [role="menuitem"]');
        if (!btn) return;
        const now = Date.now();
        const last = lastStir.get(btn) || 0;
        if (now - last < 160) return;
        lastStir.set(btn, now);
        stirButton(btn, 0.04);
      };

      const onClick = (event) => {
        const target = event.target;
        if (!target || !target.closest) return;
        const btn = target.closest('button, [role="button"], [role="menuitem"]');
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const cx = (rect.left + rect.width / 2) / window.innerWidth;
        const cy = 1 - (rect.top + rect.height / 2) / window.innerHeight;
        const start = performance.now();
        const tick = (now) => {
          if (disposed) return;
          const fluid = getFluid();
          const k = Math.min(1, (now - start) / 1500);
          if (!fluid) return;
          const radius = 120 * k * k;
          const strength = 0.05 * (1 - k);
          const spin = 0.4 * k;
          for (let i = 0; i < 8; i += 1) {
            const angle = (Math.PI * 2 * i) / 8 + spin;
            fluid.stir(
              cx + (Math.cos(angle) * radius) / window.innerWidth,
              cy + (Math.sin(angle) * radius) / window.innerHeight,
              Math.cos(angle) * 0.02,
              Math.sin(angle) * 0.02,
              strength
            );
          }
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };

      document.addEventListener('pointerover', onOver, { passive: true });
      document.addEventListener('click', onClick, { passive: true });

      return {
        dispose() {
          disposed = true;
          document.removeEventListener('pointerover', onOver);
          document.removeEventListener('click', onClick);
        },
      };
    }

    /* ── lifecycle: one object decides what is mounted ─────────────────────
     Style, palette and the background knobs all funnel through here. Nothing
     is re-created unless its own switch or key changed, so dragging a hue
     slider re-tints the live board instead of rebuilding the GL context. */
    const glassRuntime = {
      fluid: null,
      fluidKey: '',
      whale: null,
      whaleDark: null,
      spotlight: null,
      edges: null,
      hold: null,
      ripples: null,
    };

    function teardownGlass() {
      ['fluid', 'whale', 'spotlight', 'edges', 'hold', 'ripples'].forEach((key) => {
        const handle = glassRuntime[key];
        if (handle && typeof handle.dispose === 'function') handle.dispose();
        glassRuntime[key] = null;
      });
      glassRuntime.fluidKey = '';
      glassRuntime.whaleDark = null;
      [FLUID_LAYER_ID, WHALE_ID].forEach((id) => {
        const node = document.getElementById(id);
        if (node && node.parentNode) node.parentNode.removeChild(node);
      });
    }

    function ensureFluidLayer() {
      let layer = document.getElementById(FLUID_LAYER_ID);
      if (layer) return layer;
      layer = document.createElement('div');
      layer.id = FLUID_LAYER_ID;
      layer.setAttribute('aria-hidden', 'true');
      const canvas = document.createElement('canvas');
      canvas.id = FLUID_ID;
      canvas.setAttribute('aria-hidden', 'true');
      layer.appendChild(canvas);
      // Above the wallpaper: the board is a foreground wash the user can dial
      // down, and switching it off is what reveals their own image. Both live
      // on negative z-index, so DOM order alone decides which paints first.
      document.body.appendChild(layer);
      return layer;
    }

    function ensureWhaleHolder() {
      let holder = document.getElementById(WHALE_ID);
      if (holder) return holder;
      holder = document.createElement('div');
      holder.id = WHALE_ID;
      holder.setAttribute('aria-hidden', 'true');
      document.body.appendChild(holder);
      return holder;
    }

    function applyGlassRuntime(settings, mode) {
      if (settings.style !== STYLE_GLASS) {
        teardownGlass();
        return;
      }

      const fluidOn = settings.fluid !== false;
      const palette = THEMES[settings.theme] || THEMES[DEFAULTS.theme];
      // A palette may name its own board hue; it only wins while the dial is
      // untouched, so the slider keeps behaving like the absolute value it shows.
      const paletteFluidHue = palette.fluidHue;
      const dialHue = Number(settings.fluidHue);
      const boardHue = paletteFluidHue != null && dialHue === DEFAULTS.fluidHue ? paletteFluidHue : dialHue;
      const tones = fluidTones(boardHue, settings.fluidDepth, mode);
      const fluidKey = `${boardHue}|${settings.fluidDepth}|${mode}|${settings.ripples}`;

      if (!fluidOn) {
        if (glassRuntime.fluid) {
          glassRuntime.fluid.dispose();
          glassRuntime.fluid = null;
          glassRuntime.fluidKey = '';
        }
        const layer = document.getElementById(FLUID_LAYER_ID);
        if (layer) layer.style.display = 'none';
      } else {
        const layer = ensureFluidLayer();
        layer.style.display = 'block';
        if (!glassRuntime.fluid) {
          const canvas = layer.querySelector('canvas');
          glassRuntime.fluid = canvas ? mountFluid(canvas, tones) : null;
          glassRuntime.fluidKey = glassRuntime.fluid ? fluidKey : '';
        } else if (glassRuntime.fluidKey !== fluidKey) {
          glassRuntime.fluid.setTones(tones);
          glassRuntime.fluidKey = fluidKey;
        }
        if (settings.ripples !== false) {
          if (!glassRuntime.ripples) glassRuntime.ripples = startRipples(() => glassRuntime.fluid);
        } else if (glassRuntime.ripples) {
          glassRuntime.ripples.dispose();
          glassRuntime.ripples = null;
        }
      }

      if (settings.whale !== false) {
        if (!glassRuntime.whale) {
          glassRuntime.whale = mountWhale(ensureWhaleHolder());
          glassRuntime.whaleDark = mode;
        }
        if (glassRuntime.whale && glassRuntime.whaleDark !== mode) {
          glassRuntime.whale.setDark(mode === 'dark');
          glassRuntime.whaleDark = mode;
        }
        if (glassRuntime.whale) {
          const holder = document.getElementById(WHALE_ID);
          if (holder) holder.style.display = 'block';
        }
      } else {
        if (glassRuntime.whale) {
          glassRuntime.whale.dispose();
          glassRuntime.whale = null;
          glassRuntime.whaleDark = null;
        }
      }

      if (settings.spotlight !== false) {
        if (!glassRuntime.spotlight) glassRuntime.spotlight = mountSpotlight();
      } else if (glassRuntime.spotlight) {
        glassRuntime.spotlight.dispose();
        glassRuntime.spotlight = null;
      }

      if (settings.menuHold !== false) {
        if (!glassRuntime.hold) glassRuntime.hold = startSubmenuHold();
      } else if (glassRuntime.hold) {
        glassRuntime.hold.dispose();
        glassRuntime.hold = null;
      }

      if (!glassRuntime.edges) glassRuntime.edges = startEdges();
    }

    /* ────────────────────────────────────────────────────────────────── apply */

    /**
     * A skin that installs but draws nothing is indistinguishable from one that
     * never loaded, and the browser half has no other reporting channel. So a
     * thrown error becomes a strip in the page (and window.__RILL_ERROR__)
     * instead of a silent no-op.
     */
    function reportFatal(error) {
      const text = String((error && error.stack) || error);
      window.__RILL_ERROR__ = text;
      console.error(`[${PKG}] apply failed`, error);
      try {
        const strip = document.createElement('div');
        strip.setAttribute('data-rill-fatal', '1');
        strip.textContent = `[${PKG} ${VERSION}] ${String((error && error.message) || error)} (click to dismiss)`;
        Object.assign(strip.style, {
          position: 'fixed',
          left: '0',
          right: '0',
          bottom: '0',
          zIndex: '2147483000',
          padding: '9px 14px',
          font: '12px/1.5 ui-monospace, Consolas, monospace',
          background: '#5a1420',
          color: '#fff',
          borderTop: '2px solid #ff5b6e',
          whiteSpace: 'pre-wrap',
          cursor: 'pointer',
        });
        strip.addEventListener('click', () => strip.remove());
        document.body.append(strip);
      } catch {
        /* the page is beyond help; console already carries the reason */
      }
    }

    /** Wires the skin into the running page. Called once by `apply`. */
    function attach(ctx) {
        /** ctx.effect keeps the teardown tied to the plugin's own lifetime. */
        ctx.effect(() => {
          injectCss();

          let settings = readStore();
          paint(settings);
          stampHost();
          markChrome();

          // The chrome band carries no stable class of its own, so it is found
          // through the slot anchors it contains and tagged at runtime.
          let bridge = 0;
          let bridgeTimer = 0;
          const later =
            typeof window.setTimeout === 'function'
              ? (fn, ms) => window.setTimeout(fn, ms)
              : () => 0;
          const cancelLater =
            typeof window.clearTimeout === 'function'
              ? (id) => window.clearTimeout(id)
              : () => {};
          const stepBridge = () => {
            stampHost();
            markChrome();
            if (++bridge >= 10) {
              cancelLater(bridgeTimer);
              return;
            }
            bridgeTimer = later(stepBridge, 250);
          };
          bridgeTimer = later(stepBridge, 250);

          // Host can flip light/dark at any time; so can the OS in `auto`.
          const repaint = () => {
            settings = readStore();
            paint(settings);
          };

          /* One shared pass for everything that depends on the shell's tree:
             the theme flip (attributes) and the page swap (childList). Opening
             a session replaces the header, so an attribute-only observer left
             the chrome band unmarked on every conversation page. */
          let restampPending = 0;
          const restamp = () => {
            if (restampPending) return;
            restampPending = requestAnimationFrame(() => {
              restampPending = 0;
              stampHost();
              markChrome();
            });
          };
          const observer = new MutationObserver(() => {
            restamp();
            if (settings.mode === 'auto') repaint();
          });
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-ds-dark-theme', 'class', 'style', 'data-theme'],
          });
          observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-ds-dark-theme', 'class', 'data-theme'],
          });

          const mq =
            window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
          const onMq = () => {
            if (settings.mode === 'auto') repaint();
          };
          if (mq && mq.addEventListener) mq.addEventListener('change', onMq);

          // Cross-tab / same-tab writes from the settings page.
          const onStorage = (event) => {
            if (event.key === STORE_KEY) repaint();
          };
          window.addEventListener('storage', onStorage);
          window.addEventListener(`${PKG}:change`, repaint);

          return () => {
            cancelLater(bridgeTimer);
            if (restampPending) cancelAnimationFrame(restampPending);
            observer.disconnect();
            if (mq && mq.removeEventListener) mq.removeEventListener('change', onMq);
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(`${PKG}:change`, repaint);
            unpaint();
            const tag = document.querySelector(`style[data-plugin="${PKG}"]`);
            if (tag) tag.remove();
          };
        }, 'dsh-rill-industrial-skin:paint');

        // Panel-steps-aside while a slider is held (see startSliderBlind).
        ctx.effect(() => {
          const blind = startSliderBlind();
          return () => blind.dispose();
        }, 'dsh-rill-industrial-skin:blind');

        ctx.effect(() => {
          const plain = startPlainSheet();
          return () => plain.dispose();
        }, 'dsh-rill-industrial-skin:plain-sheet');

        // Brand row: the mark and the name are two independent single slots.
        // Registering either one replaces the shell's own fallback (fish mark /
        // build label) for that cell only.
        /* `name` is the SLOT KEY; `id` is our own registrant identity. The shell
           already occupies both brand slots at priority 0 with its fish
           fallback, and the lowest priority renders — so shadow it at -1. */

        ctx.slots.inject('sidebar.brand.mark', () =>
          ctx.slots.register(
            {
              name: 'sidebar.brand.mark',
              id: `${PKG}.brand.mark`,
              registrant: PKG,
              priority: -1,
            },
            WhaleMark
          )
        );

        ctx.slots.inject('sidebar.brand.name', () =>
          ctx.slots.register(
            {
              name: 'sidebar.brand.name',
              id: `${PKG}.brand.name`,
              registrant: PKG,
              priority: -1,
            },
            BrandName
          )
        );

        // Settings page. `name` is the slot key; a list slot needs `id` + label.
        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: `${PKG}.settings`,
              registrant: PKG,
              order: 60,
              label: 'Rill工业风皮肤',
              inject: () => ({ layout: 'fill' }),
            },
            SettingsPage
          )
        );
    }

    return {
      /* `slots` is a cordis *service* name — the only thing inject accepts.
         Slot keys themselves are awaited by name inside `attach`, so no other
         inject is needed and none should be guessed from package names. */
      inject: ['slots'],

      apply(ctx) {
        console.info(`[${PKG}] client ${VERSION} apply`);
        try {
          attach(ctx);
        } catch (error) {
          reportFatal(error);
        }
      },
    };
  },
});
