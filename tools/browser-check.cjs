#!/usr/bin/env node
/**
 * Real-browser regression for the glass style.
 *
 * `harness.cjs` runs the plugin against a stubbed DOM: it can prove the
 * variables are written and the layers are created, but it cannot prove a
 * single pixel is painted. This script boots the *real* client bundle in a
 * real Chromium against a hand-built host skeleton and reads back what the
 * engine actually computed.
 *
 * Two things are worth knowing before editing it:
 *
 * 1. headless-shell never fires requestAnimationFrame — it has no compositor,
 *    and neither `--run-all-compositor-stages-before-draw` nor
 *    `--enable-begin-frame-control` changes that. Every frame-driven feature
 *    (fluid plate, particle whale, cursor glow, seams) silently does nothing
 *    unless rAF is shimmed onto timers first. The page below does that.
 * 2. The fluid canvas reads back as transparent black through
 *    `readPixels`/`getImageData` because the context is created with
 *    `preserveDrawingBuffer: false`. That is expected, not a defect: the
 *    pixels do reach the compositor (they show up in screenshots). So this
 *    script asserts the canvas exists and has the right size, never its
 *    contents.
 *
 * Usage:
 *   node tools/browser-check.cjs                 # find a browser automatically
 *   RILL_CHROME=/path/to/chrome node tools/browser-check.cjs
 *   node tools/browser-check.cjs --keep          # keep the generated page
 */

'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const CLIENT = path.join(ROOT, 'lib', 'client.js');
const KEEP = process.argv.includes('--keep');

/* ─────────────────────────── browser discovery ─────────────────────────── */

function findChrome() {
  if (process.env.RILL_CHROME) return process.env.RILL_CHROME;

  const candidates = [];

  // Playwright keeps a pinned build under the user's cache; take the newest.
  const pwRoot = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright');
  if (fs.existsSync(pwRoot)) {
    for (const dir of fs.readdirSync(pwRoot).sort().reverse()) {
      if (!dir.startsWith('chromium')) continue;
      for (const rel of [
        ['chrome-headless-shell-win64', 'chrome-headless-shell.exe'],
        ['chrome-win', 'chrome.exe'],
      ]) {
        candidates.push(path.join(pwRoot, dir, ...rel));
      }
    }
  }

  // Plain installs, in case the machine has one.
  for (const base of [
    process.env['PROGRAMFILES'] || 'C:/Program Files',
    process.env['PROGRAMFILES(X86)'] || 'C:/Program Files (x86)',
    process.env['LOCALAPPDATA'] || '',
  ]) {
    if (!base) continue;
    candidates.push(path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    candidates.push(path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  }

  return candidates.find((p) => fs.existsSync(p)) || null;
}

/* ──────────────────────────────── the page ─────────────────────────────── */

const clientHref = pathToFileURL(CLIENT).href;

const PAGE = `<!doctype html>
<html data-ds-dark-theme lang="zh"><head><meta charset="utf-8">
<style>
html,body{margin:0;height:100%;font-family:system-ui,sans-serif;background:#0d1319;color:#e6edf6}
#root{height:100%}
</style></head><body>
<div id="root">
 <div class="frame" data-rill-probe="frame" style="height:100%;display:flex;flex-direction:column">
  <div class="bottomRow" data-shell-bottom style="display:flex;flex:1;min-height:0">
   <div class="sidebarCol" style="width:254px;flex:0 0 254px">
    <div data-slot="sidebar" style="display:contents">
     <!-- The host paints its own opaque pane here (real one: div.wtg9ga_root
          .wtg9ga_quietBars, rgba(11,17,27,0.9)). Leaving it in the stub is what
          keeps us honest: without clearing it the veil dial cannot be seen. -->
     <div class="hostPane" style="width:100%;height:100%;background:rgba(11,17,27,0.9)">
     <div class="page" style="padding:10px 8px;height:100%;box-sizing:border-box">
      <div data-rill-surface style="padding:9px 12px;margin-bottom:12px;font-size:12px">新会话</div>
      <div role="treeitem" aria-selected="true" style="padding:8px 10px;font-size:12px">会话 A</div>
     </div>
     </div>
    </div>
   </div>
   <div class="centerCol" data-slot="main" data-phase="active" style="flex:1;min-width:0;display:flex;flex-direction:column;position:relative">
    <div data-slot="conversation.header"><header data-window-drag style="height:46px;display:flex;align-items:center;padding:0 16px;font-size:12px">会话 · 自检</header></div>
    <div data-conversation-scroll style="flex:1;overflow:auto;padding:18px 24px;font-size:13px">
     <div class="bubble" style="padding:10px;margin-bottom:14px">bubble</div>
     <div class="block" style="padding:10px;margin-bottom:14px;font-family:monospace">code</div>
     <div style="height:300px"></div>
    </div>
    <!-- No data-rill-* here on purpose: the shell ships none of them either,
         so the plugin has to find this box by structure and stamp it itself. -->
    <div class="composerRoot" style="padding:0 22px">
     <div data-composer-card style="padding:12px;min-height:88px">
      <div style="display:flex;gap:8px"><button class="GRgSLq_add" style="width:26px;height:26px">+</button><span>问点什么</span></div>
     </div>
     <div class="dock" data-composer-dock style="display:flex">
      <div data-slot="conversation.composer.dock"></div>
      <span data-composer-stat="usage" style="flex:1">32%</span>
     </div>
    </div>
   </div>
   <div class="rightbarCol" data-slot="rightbar" style="width:288px;flex:0 0 288px"><div class="page">右栏</div></div>
  </div>
 </div>
</div>
<pre id="out" style="display:none">pending</pre>
<script>
// headless-shell has no compositor, so rAF never fires. Shim it onto timers:
// same callback contract, same ordering, just driven by setTimeout.
window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
window.cancelAnimationFrame = (id) => clearTimeout(id);
window.__ModuleLoader__ = { load: (d) => { window.__DEF__ = d; } };
window.addEventListener('error', (e) => { window.__ERR__ = (window.__ERR__ || '') + e.message + '; '; });
</script>
<script src="${clientHref}"></script>
<script>
(function () {
  const React = {
    createElement: (t, p, ...k) => ({ type: t, props: p, kids: k }),
    useState: (i) => [typeof i === 'function' ? i() : i, () => {}],
    useRef: () => ({ current: null }),
    useCallback: (f) => f,
    useMemo: (f) => f(),
    useEffect: () => {},
    Fragment: 'F',
  };
  if (!window.__DEF__) { window.__BOOT_ERR__ = 'module did not register'; return; }
  const mod = window.__DEF__.factory((n) => {
    if (n === 'react') return React;
    throw new Error('unexpected require: ' + n);
  });
  const slots = [];
  // Every effect keeps its own disposer, like the real host — a single-slot
  // stub silently drops the paint cleanup once a second effect is registered.
  const ctx = {
    effect(fn) {
      const dispose = fn();
      if (typeof dispose === 'function') (window.__TDS__ = window.__TDS__ || []).push(dispose);
      window.__TD__ = () => { while (window.__TDS__ && window.__TDS__.length) window.__TDS__.pop()(); };
    },
    slots: { inject(s, t) { slots.push(s); t(); }, register(d, c) { return { d, c }; } },
  };
  localStorage.setItem('rill-industrial-skin:settings:v1', JSON.stringify({ style: 'glass' }));
  try { mod.apply(ctx); } catch (e) { window.__BOOT_ERR__ = e.message; }
  window.__SLOTS__ = slots;
})();
</script>
<script>
const out = [];
const log = (s) => out.push(s);
const css = (sel, ps) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, ps || null) : null; };
const px = (v) => Math.round(parseFloat(v) || 0);
const ok = (label, cond, detail) => log((cond ? 'PASS ' : 'FAIL ') + label + (detail ? ' | ' + detail : ''));

setTimeout(() => {
  if (window.__BOOT_ERR__) { log('FAIL boot | ' + window.__BOOT_ERR__); document.getElementById('out').textContent = out.join('\\n'); return; }
  if (window.__ERR__) log('NOTE window errors | ' + window.__ERR__);
  ok('slots registered', window.__SLOTS__.length === 3, window.__SLOTS__.join(','));
  ok('glass gate set', document.documentElement.getAttribute('data-rill-glass') === '1');
  const wallEl = document.getElementById('rill-industrial-wall');
  const fluidEl = document.getElementById('rill-fluid-layer');
  ok('three layers mounted',
    !!wallEl && !!fluidEl && !!document.getElementById('rill-whale-holder'));
  ok('fluid board paints above the wallpaper',
    !!wallEl && !!fluidEl &&
    (wallEl.compareDocumentPosition(fluidEl) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    wallEl && fluidEl ? 'fluid follows wall in DOM' : 'missing layer');

  // --- computed glass surfaces -------------------------------------------
  // The slot anchor is display:contents — it has no box, so a plate hung on it
  // can never paint. Read the plate off the column, which is the real element.
  const side = css('.sidebarCol', '::before');
  const slotBox = (() => {
    const el = document.querySelector('[data-slot="sidebar"]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { display: getComputedStyle(el).display, w: Math.round(r.width) };
  })();
  const veil = css('.centerCol', '::before');
  const card = css('[data-composer-card]', '::before');
  const dock = css('[data-composer-dock]', '::before');
  ok('sidebar plate is glass', /rgba?\\(/.test(side.backgroundColor) && /blur/.test(side.backdropFilter),
    side.backgroundColor + ' r=' + px(side.borderTopRightRadius) + ' f=' + side.backdropFilter);
  // The header card now meets this pane along its whole top edge, so both are
  // square there — a rounded corner would leave a wedge-shaped notch.
  ok('sidebar plate squares off where the header card meets it',
    px(side.borderTopRightRadius) === 0 && px(side.borderBottomRightRadius) === 0,
    'tr=' + px(side.borderTopRightRadius) + ' br=' + px(side.borderBottomRightRadius));
  // The plate must reach every edge of the column: the user reads a floating
  // card with a visible margin as "the glass stops short".
  ok('sidebar plate is flush on all four edges',
    px(side.top) === 0 && px(side.left) === 0 && px(side.right) === 0 && px(side.bottom) === 0,
    'inset=' + px(side.top) + '/' + px(side.right) + '/' + px(side.bottom) + '/' + px(side.left));
  // The sidebar carries its own veil + blur dials, so its sheet must not be the
  // same token the composer card reads.
  ok('sidebar sheet is its own token, not the shared card sheet',
    side.backgroundColor !== card.backgroundColor, side.backgroundColor + ' vs card ' + card.backgroundColor);
  ok('sidebar blurs on its own dial', /blur/.test(side.backdropFilter), side.backdropFilter);
  // Guard the bug that shipped in 1.4.2: the slot anchor has no box, so
  // anything painted on it is invisible no matter what the computed style says.
  ok('slot anchor really is a zero-size wrapper',
    !!slotBox && slotBox.display === 'contents' && slotBox.w === 0,
    slotBox ? 'display=' + slotBox.display + ' w=' + slotBox.w : 'slot missing');
  // Guard the bug that shipped in 1.4.3's first pass: the host paints an opaque
  // pane inside the column, which sits above the plate and swallows the veil.
  const pane = document.querySelector('.hostPane');
  const paneBg = pane ? getComputedStyle(pane).backgroundColor : 'missing';
  ok('host sidebar pane is cleared so the veil shows through',
    !!pane && /rgba?\\([^)]*,\\s*0\\)|transparent/.test(paneBg), paneBg);
  const head = css('[data-rill-chrome="1"]', '::before');
  // 1.4.6: the card reaches the sidebar plate on the left and the window edge
  // on top, so those two insets must be 0 — a margin there shows as a gap.
  ok('header card is flush left and top, only the right side floats',
    px(head.left) === 0 && px(head.top) === 0 && px(head.right) === 13 && px(head.bottom) === 0,
    'inset=' + px(head.top) + '/' + px(head.right) + '/' + px(head.bottom) + '/' + px(head.left));
  // The card draws no border box at all; its only edge is a single right-side
  // inset shadow, so abutting plates never show a doubled 1px seam.
  const insets = (head.boxShadow.match(/inset/g) || []).length;
  ok('header card draws one edge instead of a full outline',
    head.borderTopWidth === '0px' && head.borderRightWidth === '0px' && insets === 1,
    'border=' + head.borderTopWidth + ' insetLayers=' + insets);
  ok('column veil blurs', /blur/.test(veil.backdropFilter),
    veil.backdropFilter + ' bg=' + veil.backgroundColor);
  ok('composer card 24px', px(card.borderTopLeftRadius) === 24 && /blur/.test(card.backdropFilter),
    'r=' + px(card.borderTopLeftRadius) + ' f=' + card.backdropFilter);
  ok('composer card body transparent', /rgba?\\([^)]*,\\s*0\\)|transparent/.test(css('[data-composer-card]').backgroundColor),
    css('[data-composer-card]').backgroundColor);
  ok('dock closes the card (top corners)',
    px(dock.borderTopLeftRadius) === 0 && px(dock.borderBottomLeftRadius) === 16,
    'tl=' + px(dock.borderTopLeftRadius) + ' bl=' + px(dock.borderBottomLeftRadius));
  ok('stats row flattened',
    /rgba?\\([^)]*,\\s*0\\)|transparent/.test(css('[data-rill-stat]').backgroundColor) && css('[data-rill-stat]').backdropFilter === 'none',
    css('[data-rill-stat]').backgroundColor + ' f=' + css('[data-rill-stat]').backdropFilter);
  // The shell does not ship data-dsh-inputbar / -stats / -surface / -add; those
  // come from Aqua's own runtime stamper. So the plugin must stamp them itself.
  ok('composer root stamped', (document.querySelector('.composerRoot') || {}).getAttribute
    ? document.querySelector('.composerRoot').getAttribute('data-rill-inputbar') === '1'
    : false);
  ok('plus bead stamped', !!document.querySelector('button.GRgSLq_add[data-rill-add]'));
  ok('stat chips stamped', document.querySelectorAll('[data-composer-stat][data-rill-stat]').length >= 1);
  ok('bubble rounded', px(css('.bubble').borderTopLeftRadius) === 14, 'r=' + px(css('.bubble').borderTopLeftRadius));
  ok('code block rounded', px(css('.block').borderTopLeftRadius) === 14, 'r=' + px(css('.block').borderTopLeftRadius));
  ok('#root demoted for seam layering',
    css('#root').position === 'static' && (css('#root').zIndex === 'auto' || css('#root').zIndex === ''),
    css('#root').position + '/' + css('#root').zIndex);
  ok('rim recipe has five layers',
    (getComputedStyle(document.documentElement).getPropertyValue('--rill-rim').match(/inset/g) || []).length === 5);

  // --- cursor glow -------------------------------------------------------
  const spot = document.querySelector('[data-composer-card]');
  const rect = spot.getBoundingClientRect();
  spot.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left + 40, clientY: rect.top + 30 }));
  setTimeout(() => {
    // The glow is a direct child of the glass surface; querying deeper picks up
    // the one hanging off the nested [+] bead instead.
    const glow = spot.querySelector(':scope > [data-rill-glow]');
    ok('cursor glow follows the pointer',
      !!glow && spot.getAttribute('data-spot-on') === '1' && getComputedStyle(glow).display === 'block' &&
      getComputedStyle(glow).backgroundImage.includes('radial-gradient'),
      glow ? spot.getAttribute('data-spot-on') + ' ' + getComputedStyle(glow).backgroundImage.slice(0, 40) : 'no glow node');

    // --- blind drag ------------------------------------------------------
    // Pressing a slider is the only gesture that hides the settings panel: the
    // value it changes lives on the page the panel is covering. Built on a
    // throwaway dialog so the real settings screen is never opened here.
    // The host dims the page with a sibling scrim; it has to go too, or the
    // slider is judged against a darkened page.
    const fakeOverlay = document.createElement('div');
    fakeOverlay.setAttribute('role', 'presentation');
    const fakeMask = document.createElement('div');
    fakeMask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.24)';
    fakeOverlay.appendChild(fakeMask);
    const fakeDialog = document.createElement('div');
    fakeDialog.setAttribute('role', 'dialog');
    fakeDialog.style.cssText = 'position:relative;width:200px;height:100px;background:#fff';
    fakeOverlay.appendChild(fakeDialog);
    const fakeSlider = document.createElement('input');
    fakeSlider.type = 'range';
    fakeSlider.min = '0';
    fakeSlider.max = '1';
    fakeSlider.step = '0.01';
    fakeSlider.value = '0.5';
    fakeDialog.appendChild(fakeSlider);
    document.body.appendChild(fakeOverlay);

    fakeSlider.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 51 }));
    const blinded = fakeDialog.getAttribute('data-rill-blind') === '1';
    const scrimLifted = getComputedStyle(fakeMask).opacity === '0';
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 51 }));
    const restored = !fakeDialog.hasAttribute('data-rill-blind') && fakeMask.style.opacity === '';

    const otherTarget = document.createElement('button');
    fakeDialog.appendChild(otherTarget);
    otherTarget.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 52 }));
    const ignored = !fakeDialog.hasAttribute('data-rill-blind');
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 52 }));

    // A drag released outside the window never sends pointerup at all.
    fakeSlider.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 53 }));
    window.dispatchEvent(new Event('blur'));
    const rescued = !fakeDialog.hasAttribute('data-rill-blind');
    fakeOverlay.remove();

    ok('slider press blinds the panel, release restores it', blinded && restored, 'blind=' + blinded + ' restored=' + restored);
    ok('non-slider press leaves the panel alone', ignored);
    ok('the dimming scrim lifts with the panel', scrimLifted);
    ok('window blur rescues a drag released outside', rescued);
    const skinCss = (document.querySelector('style[data-plugin="dsh-rill-industrial-skin"]') || {}).textContent || '';
    const blindRule = skinCss.slice(skinCss.indexOf("[role='dialog'][data-rill-blind='1']"));
    ok('blind rule is in the stylesheet',
      blindRule.indexOf('opacity: 0 !important') > 0 && blindRule.indexOf('opacity: 0 !important') < 160,
      blindRule.slice(0, 40));

    // --- submenu hold ----------------------------------------------------
    const opener = document.createElement('button');
    opener.setAttribute('aria-haspopup', 'true');
    opener.setAttribute('aria-expanded', 'false');
    opener.style.cssText = 'position:fixed;left:400px;top:300px;width:80px;height:24px';
    document.body.appendChild(opener);
    let reached = false;
    opener.addEventListener('click', () => { reached = true; });
    opener.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    opener.setAttribute('aria-expanded', 'true');           // the host re-renders it open
    opener.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    ok('hover-opened submenu survives the first click', reached === false);
    opener.remove();

    // --- edges -----------------------------------------------------------
    const seams = [...document.querySelectorAll('[data-rill-seam]')];
    const fades = [...document.querySelectorAll('[data-rill-fade]')];
    ok('fade bands are 13px', fades.length === 2 && fades.every((n) => px(n.getBoundingClientRect().height) === 13),
      fades.map((n) => px(n.getBoundingClientRect().height)).join(','));
    ok('seams exist and collapse when the gutter is empty',
      seams.length === 2 && seams.some((n) => !n.hasAttribute('data-on')),
      seams.map((n) => n.getAttribute('data-rill-seam') + ':' + (n.hasAttribute('data-on') ? 'on' : 'off')).join(' '));
    const lift = parseFloat(css('[data-conversation-scroll]').marginTop) || 0;
    ok('scroll port overlaps the floating header', lift < 0, 'margin-top=' + Math.round(lift) + 'px');

    // --- canvas surfaces -------------------------------------------------
    const whale = document.querySelector('#rill-whale-holder canvas');
    let lit = 0;
    if (whale) {
      const data = whale.getContext('2d').getImageData(0, 0, whale.width, whale.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 8) lit++;
    }
    ok('particle whale painted', !!whale && lit > 500, whale ? whale.width + 'x' + whale.height + ' lit=' + lit : 'no canvas');
    // Shrinking the dot is only safe while the sample count stays high: at
    // 60x60 with sub-pixel dots the shoal reads as noise, not as the mark.
    ok('whale shoal stays dense enough to read as the mark', lit > 8000, 'lit=' + lit);
    const fluid = document.querySelector('#rill-fluid-canvas');
    ok('fluid board carries an opacity dial',
    Number(css('#rill-fluid-layer').opacity) > 0,
    'opacity=' + css('#rill-fluid-layer').opacity);
  ok('fluid canvas sized to the viewport',
      !!fluid && fluid.width >= window.innerWidth && fluid.height >= window.innerHeight,
      fluid ? fluid.width + 'x' + fluid.height : 'no canvas');

    // --- cursor halo over the whale ---------------------------------------
    // Runs later than the rest: the shoal assembles over 2.5s, and the halo is
    // scaled by the assembly factor, so measuring at ~1s reads almost nothing.
    const alphaSum = () => {
      const c = document.querySelector('#rill-whale-holder canvas');
      if (!c) return 0;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let i = 3; i < d.length; i += 4) sum += d[i];
      return sum;
    };
    const holder = document.getElementById('rill-whale-holder');
    const hrect = holder.getBoundingClientRect();
    // Park the pointer far away first so the baseline has no halo in it.
    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 1, clientY: 1 }));

    setTimeout(async () => {
      const before = alphaSum();
      window.dispatchEvent(new PointerEvent('pointermove', {
        bubbles: true,
        clientX: Math.round(hrect.left + hrect.width * 0.45),
        clientY: Math.round(hrect.top + hrect.height * 0.5),
      }));
      setTimeout(async () => {
        const after = alphaSum();
        ok('whale brightens under the cursor', before > 0 && after > before * 1.2,
          'alpha sum ' + before + ' -> ' + after + ' (' + (before ? Math.round((after / before - 1) * 100) : 0) + '%)');

        // --- the dim wash behind a modal ------------------------------------
        // Driven the way the host does it: the panel appears as a DOM mutation
        // and the observer reads the stored setting, so both MutationObserver
        // and requestAnimationFrame have to get a turn before we look.
        const later = (ms) => new Promise((r) => setTimeout(r, ms));
        const store = (v) => localStorage.setItem('rill-industrial-skin:settings:v1', JSON.stringify(v));
        store({ style: 'glass', dimSheet: false });
        const sheet = document.createElement('div');
        sheet.setAttribute('role', 'presentation');
        const sheetMask = document.createElement('div');
        sheetMask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.24)';
        const sheetGhost = document.createElement('div');
        sheetGhost.style.cssText = 'position:fixed;inset:0';
        const sheetPanel = document.createElement('div');
        sheetPanel.setAttribute('role', 'dialog');
        sheetPanel.setAttribute('data-shortcut-modal', 'settings');
        sheetPanel.style.cssText = 'position:relative;width:120px;height:80px;background:#fff';
        sheet.appendChild(sheetMask);
        sheet.appendChild(sheetGhost);
        sheet.appendChild(sheetPanel);
        document.body.appendChild(sheet);
        await later(200);
        const washed = sheetMask.style.opacity === '0' && sheetMask.getAttribute('data-rill-scrim') === '1';
        const ghostSafe = sheetGhost.style.opacity === '' && !sheetGhost.hasAttribute('data-rill-scrim');
        store({ style: 'glass', dimSheet: true });
        document.body.appendChild(document.createElement('i'));
        await later(200);
        const washBack = sheetMask.style.opacity === '' && !sheetMask.hasAttribute('data-rill-scrim');
        sheet.remove();
        ok('dim switch off lifts the modal wash', washed);
        ok('a transparent sibling is never marked', ghostSafe);
        ok('dim switch back on restores the wash', washBack);

        // --- teardown ------------------------------------------------------
        try {
          if (window.__TD__) window.__TD__();
          ok('teardown cleans up',
            document.documentElement.getAttribute('data-rill-glass') === null &&
            !document.getElementById('rill-fluid-layer') &&
            !document.getElementById('rill-whale-holder'));
        } catch (e) {
          ok('teardown cleans up', false, 'threw ' + e.message);
        }

        document.getElementById('out').textContent = out.join('\\n');
      }, 700);
    }, 2600);
  }, 260);
}, 800);
</script></body></html>`;

/* ─────────────────────────────────── run ──────────────────────────────── */

const chrome = findChrome();
if (!chrome) {
  console.error('No Chromium found. Set RILL_CHROME to a chrome.exe / chrome-headless-shell.exe.');
  process.exit(2);
}

const pagePath = path.join(ROOT, 'tools', '_browser-check.html');
fs.writeFileSync(pagePath, PAGE);

let dom;
try {
  dom = execFileSync(
    chrome,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--hide-scrollbars',
      '--window-size=1180,640',
      // Long enough for the plugin's settle ladder (120..4000ms) plus the
      // assertion timers below it.
      '--virtual-time-budget=6000',
      '--dump-dom',
      pathToFileURL(pagePath).href,
    ],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }
  );
} finally {
  if (!KEEP) fs.rmSync(pagePath, { force: true });
}

const match = dom.match(/<pre id="out"[^>]*>([\s\S]*?)<\/pre>/);
if (!match) {
  console.error('The page produced no report — it probably failed to boot.');
  console.error(dom.slice(0, 1200));
  process.exit(1);
}

const lines = match[1]
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .split('\n').map((l) => l.trim()).filter(Boolean);

for (const line of lines) console.log(line);

const failed = lines.filter((l) => l.startsWith('FAIL'));
console.log('');
console.log(`${lines.filter((l) => l.startsWith('PASS')).length} passed, ${failed.length} failed`);
if (failed.length) {
  console.error('BROWSER CHECK FAILED');
  process.exit(1);
}
console.log('ALL BROWSER CHECKS PASSED');
