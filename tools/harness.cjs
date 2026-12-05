// Minimal DOM stub: proves apply() runs end-to-end without a browser, for both
// appearance styles. Run: node tools/harness.cjs
const fs = require('fs');
const path = require('node:path');

const PKG = 'dsh-rill-industrial-skin';
const STORE_KEY = 'rill-industrial-skin:settings:v1';
const code = fs.readFileSync(path.join(__dirname, '..', 'lib', 'client.js'), 'utf8');

const failures = [];
const check = (ok, label, detail) => {
  if (!ok) failures.push(detail ? `${label} (${detail})` : label);
  return ok;
};

/** Boot the module once with a given stored setting blob. */
function boot(seed) {
  const vars = {};
  const styleTags = [];
  const wallNodes = [];
  const makeCanvas = () => {
    const c = {
      tagName: 'canvas',
      id: '',
      dataset: {},
      style: {},
      width: 0,
      height: 0,
      setAttribute() {},
      getContext: () => null,
      remove() {},
    };
    return c;
  };
  let observerCount = 0;

  const html = {
    _attrs: {},
    style: { setProperty: (k, v) => { vars[k] = v; } },
    setAttribute(k, v) { this._attrs[k] = v; },
    removeAttribute(k) { delete this._attrs[k]; },
    hasAttribute(k) { return k in this._attrs; },
    getAttribute(k) { return this._attrs[k] ?? null; },
    classList: { contains: () => false },
  };
  const body = {
    _attrs: {},
    appendChild(node) { wallNodes.push(node); return node; },
    append(node) { wallNodes.push(node); return node; },
    insertBefore(node) { wallNodes.push(node); return node; },
    removeChild() {},
    querySelector: () => null,
    setAttribute(k, v) { this._attrs[k] = v; },
    removeAttribute(k) { delete this._attrs[k]; },
    hasAttribute(k) { return k in this._attrs; },
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 1400, height: 900, bottom: 900, right: 1400 }),
    classList: { contains: () => false },
  };

  const store = {};
  if (seed) store[STORE_KEY] = JSON.stringify(seed);

  const win = {
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    innerWidth: 1400,
    innerHeight: 900,
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    Image: class { set src(_v) { /* never loads: the whale stays dormant */ } },
    setInterval: () => 0,
    clearInterval: () => {},
  };

  const doc = {
    documentElement: html,
    body,
    head: { appendChild: (t) => styleTags.push(t) },
    querySelector(sel) {
      if (sel.startsWith('style[data-plugin=')) {
        const pkg = sel.slice('style[data-plugin="'.length, -2);
        return styleTags.find((t) => t.dataset.plugin === pkg) || null;
      }
      return null;
    },
    querySelectorAll: () => [],
    createElement() {
      const node = {
        id: '',
        dataset: {},
        textContent: '',
        style: {},
        children: [],
        setAttribute() {},
        removeAttribute() {},
        getContext: () => null,
        getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }),
        appendChild(child) { this.children.push(child); return child; },
        insertBefore(child) { this.children.push(child); return child; },
        querySelector(sel) {
          if (sel === 'canvas') return this.children.find((c) => c.tagName === 'canvas') || null;
          return null;
        },
        remove() {},
      };
      return node;
    },
    getElementById(id) {
      return wallNodes.find((n) => n.id === id) || null;
    },
    addEventListener() {},
    removeEventListener() {},
  };

  const savedGlobals = {
    MutationObserver: global.MutationObserver,
    ResizeObserver: global.ResizeObserver,
    requestAnimationFrame: global.requestAnimationFrame,
    cancelAnimationFrame: global.cancelAnimationFrame,
    setInterval: global.setInterval,
    clearInterval: global.clearInterval,
    getComputedStyle: global.getComputedStyle,
    FileReader: global.FileReader,
    window: global.window,
    document: global.document,
  };

  global.MutationObserver = class { constructor() { observerCount += 1; } observe() {} disconnect() {} };
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  global.requestAnimationFrame = () => 0;
  global.cancelAnimationFrame = () => {};
  global.setInterval = () => 0;
  global.clearInterval = () => {};
  global.getComputedStyle = () => ({ backgroundColor: 'rgb(20, 24, 32)' });
  global.FileReader = class {};

  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (i) => [typeof i === 'function' ? i() : i, () => {}],
    useRef: () => ({ current: null }),
    useCallback: (f) => f,
    useMemo: (f) => f(),
    useEffect: () => {},
  };

  let registration = null;
  win.__ModuleLoader__ = { load: (def) => { registration = def; } };
  global.window = win;
  global.document = doc;

  new Function('window', 'document', code)(win, doc);
  if (!registration) throw new Error('module did not register');

  const mod = registration.factory((name) => {
    if (name === 'react') return React;
    throw new Error('unexpected require: ' + name);
  });

  const slots = [];
  // Every effect keeps its own disposer, like the real host: the first pass
  // registers paint + blind, and teardown must run both (a single-slot stub
  // silently skipped the paint cleanup the moment a second effect appeared).
  const disposers = [];
  const ctx = {
    effect(fn) {
      const dispose = fn();
      if (typeof dispose === 'function') disposers.push(dispose);
      return dispose;
    },
    slots: {
      inject(slot, thunk) { slots.push([slot, thunk]); },
      register(def, comp) { return { def, comp }; },
    },
  };

  mod.apply(ctx);

  const regs = slots.map(([slot, thunk]) => {
    const r = thunk();
    if (!r || !r.def || typeof r.def.id !== 'string' || typeof r.def.name !== 'string') {
      throw new Error('bad registration for ' + slot);
    }
    return [slot, r.def];
  });

  const restore = () => {
    Object.assign(global, savedGlobals);
    global.window = savedGlobals.window;
    global.document = savedGlobals.document;
  };

  const teardown = () => {
    while (disposers.length) {
      const dispose = disposers.pop();
      try {
        dispose();
      } catch (error) {
        console.log('teardown threw:', error && error.message);
      }
    }
  };

  return { mod, vars, styleTags, wallNodes, observerCount, regs, html, teardown, restore, win, doc };
}

// ── pass 1: shipped defaults (industrial) ───────────────────────────────────
const a = boot(null);

console.log('inject:', a.mod.inject.join(', '));
console.log('apply is fn:', typeof a.mod.apply === 'function');
check(a.mod.inject.includes('slots'), 'inject does not declare slots');
console.log('effect registered:', typeof a.teardown === 'function');
check(typeof a.teardown === 'function', 'apply registered no effect');
console.log('slots injected:', a.regs.map(([s]) => s).join(' | '));
for (const [slot, def] of a.regs) {
  console.log(`  ${slot}: id=${def.id} name=${def.name} order=${def.order} label=${def.label ?? '-'} inject=${def.inject ? JSON.stringify(def.inject()) : '-'}`);
}
check(a.regs.length === 3, 'expected 3 slot registrations', a.regs.length);

console.log('style tags appended:', a.styleTags.length, '| plugin attr:', a.styleTags[0] && a.styleTags[0].dataset.plugin, '| cssId:', a.styleTags[0] && a.styleTags[0].dataset.pluginCss);
const cssText = a.styleTags[0].textContent;
console.log('css bytes:', cssText.length);

// Only vars paint() writes through setProperty(). The --dsw-alias-* tokens live
// in the stylesheet text, not on the element, so they are asserted on cssText.
const want = [
  '--rill-bg', '--rill-side', '--rill-surface', '--rill-accent', '--rill-accent-edge',
  '--rill-accent2', '--rill-accent2-edge', '--rill-key-ink', '--rill-glass-alpha',
  '--rill-glass-blur',
];
const missing = want.filter((k) => !(k in a.vars));
console.log('vars written:', Object.keys(a.vars).length, '| missing:', missing.length ? missing.join(',') : 'none');
check(missing.length === 0, 'industrial vars missing', missing.join(','));

console.log('root attr:', a.html._attrs['data-rill-industrial'], '| theme:', a.html._attrs['data-rill-industrial-theme'], '| mode:', a.html._attrs['data-rill-industrial-mode']);
check(a.html._attrs['data-rill-industrial'] === 'on', 'industrial root attr not set');
check(!('data-rill-glass' in a.html._attrs), 'glass attr leaked into the industrial default');
// --dsw-alias-* tokens live in the stylesheet text (the host declares them on
// body), not on html.style, so they can never show up in a.vars.
const pinCount = (cssText.match(/--dsw-alias-label-primary:\s*var\(--rill-ink\)/g) || []).length;
console.log('label-primary pinned to --rill-ink:', pinCount, 'declaration(s) in the stylesheet');
check(pinCount >= 2, 'label-primary is not pinned on both html and body');

// The conversation header band: the slot anchor is display:contents, so the
// paint has to land on the <header> element inside it. The class hash has no
// stable _header_ substring, so a class probe silently matches nothing — that
// regression made the band vanish twice (1.3.4, 1.3.5).
if (/\[class\*=["']?_header_/.test(cssText)) {
  failures.push('header band still keyed on a _header_ class probe');
}
if (!cssText.includes('[data-slot="conversation.header"] > header')) {
  failures.push('header band does not target the <header> inside the slot anchor');
}
if (cssText.includes('[data-slot="conversation.header"] > header {')) {
  failures.push('header band rule is malformed');
}
console.log('header band -> anchor > header:', cssText.includes('[data-slot="conversation.header"] > header'));
console.log('observers:', a.observerCount);

a.teardown();
console.log('after teardown -> root attr:', a.html._attrs['data-rill-industrial'] ?? '(removed)');
check(!('data-rill-industrial' in a.html._attrs), 'teardown left the root attr behind');
a.restore();

// ── pass 2: glass style ────────────────────────────────────────────────────
const b = boot({ style: 'glass' });
const bcss = b.styleTags[0].textContent;

console.log('\n=== glass pass ===');
console.log('root attr:', b.html._attrs['data-rill-industrial'], '| glass attr:', b.html._attrs['data-rill-glass'] ?? '(none)');
check(b.html._attrs['data-rill-glass'] === '1', 'glass style did not stamp data-rill-glass');

const glassVars = [
  '--rill-glass-card', '--rill-glass-menu', '--rill-glass-surface', '--rill-glass-add',
  '--rill-glass-bubble', '--rill-rim', '--rill-edge-line', '--rill-edge-faint',
  '--rill-blur', '--rill-blur-chat', '--rill-blur-pages', '--rill-veil',
  '--rill-layer-1', '--rill-layer-2', '--rill-layer-3', '--rill-drop',
  '--rill-jelly-hi', '--rill-jelly-lo', '--rill-jelly-top', '--rill-jelly-bottom',
  '--rill-fade-veil', '--rill-spot-color', '--rill-fluid-glow', '--rill-fluid-glow-2',
  '--rill-fluid-opacity', '--rill-side-veil', '--rill-blur-side',
  '--rill-halo', '--rill-focus', '--rill-select', '--rill-placeholder',
  '--rill-rim-edge',
];
const glassMissing = glassVars.filter((k) => !(k in b.vars));
console.log('glass vars written:', glassVars.length - glassMissing.length, '/', glassVars.length,
  '| missing:', glassMissing.length ? glassMissing.join(',') : 'none');
check(glassMissing.length === 0, 'glass vars missing', glassMissing.join(','));

// The rim is what makes every pane read as the same material — five shadows.
const rimParts = String(b.vars['--rill-rim'] || '').split('inset').length - 1;
console.log('rim layers:', rimParts);
check(rimParts === 5, 'rim should carry 5 inset layers', String(rimParts));

// Panes that abut the window edge or another pane draw a single edge instead of
// the full outline — two abutting outlines read as a doubled seam.
const edgeRim = String(b.vars['--rill-rim-edge'] || '');
const edgeParts = edgeRim.split('inset').length - 1;
console.log('edge rim:', edgeRim ? 'inset -1px 0 0 (1 layer)' : '(empty)');
check(edgeParts === 1, 'edge rim should be a single right-edge layer', edgeRim);

// Runtime pieces actually mounted.
const ids = b.wallNodes.map((n) => n.id).filter(Boolean);
console.log('mounted layers:', ids.join(', ') || '(none)');
check(ids.includes('rill-fluid-layer'), 'fluid layer not mounted in glass mode');

// The board is a foreground wash: it must paint AFTER the wallpaper in DOM
// order, or switching it on could never cover the user's own image.
const wallAt = ids.indexOf('rill-industrial-wall');
const fluidAt = ids.indexOf('rill-fluid-layer');
console.log('backdrop order:', ids.join(' < '));
check(wallAt !== -1 && fluidAt > wallAt, 'fluid layer is not stacked above the wallpaper');
check(ids.includes('rill-whale-holder'), 'whale holder not mounted in glass mode');

// Every rule in the glass section that restyles the host chrome must be gated
// on html[data-rill-glass]; otherwise switching back to industrial leaves the
// mica panes on screen. Rules that only style our own settings widgets, or the
// runtime layers we mount ourselves, are exempt by construction.
const glassStart = bcss.indexOf('GLASS THEME');
check(glassStart > 0, 'glass section marker missing from the stylesheet');
const glassSrc = glassStart > 0 ? bcss.slice(glassStart) : '';

/** Collect selectors for every top-level (and @media-nested) rule. */
function selectors(text) {
  const out = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '{') {
      const sel = buf.replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (depth === 0 || depth === 1) out.push(sel);
      depth += 1;
      buf = '';
      continue;
    }
    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      buf = '';
      continue;
    }
    if (ch === ';' && depth === 0) { buf = ''; continue; }
    buf += ch;
  }
  return out.filter(Boolean);
}

const OWN_BITS = ['#rill-fluid-', '#rill-whale-', '.rill-'];
const allSel = selectors(glassSrc).filter(
  (sel) => !/^\d+%$/.test(sel) && sel !== 'from' && sel !== 'to'
);
const hostSel = allSel.filter((sel) => !sel.startsWith('@') && !OWN_BITS.some((b) => sel.trim().startsWith(b)));
const ungated = hostSel.filter((sel) => !sel.includes('data-rill-glass'));
console.log('glass rules:', allSel.length, '| host-facing:', hostSel.length, '| ungated:', ungated.length);
check(hostSel.length > 25, 'glass section looks truncated', String(hostSel.length));
check(ungated.length === 0, 'glass selectors escaped the gate', ungated.slice(0, 4).join(' || '));

b.teardown();
b.restore();

console.log('\n' + (failures.length ? 'FAILED:\n  ' + failures.join('\n  ') : 'ALL CHECKS PASSED'));
if (failures.length) process.exitCode = 1;
