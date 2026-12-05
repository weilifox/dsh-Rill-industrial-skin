// Assert the settings page renders every tab, and that the glass tab really
// carries the Aqua-derived controls. Run: node tools/render-settings.cjs
const fs = require('fs');
const join = require('node:path').join;
const targetPath = join(__dirname, '..', 'lib', 'client.js');
const pkgPath = join(__dirname, '..', 'package.json');
const code = fs.readFileSync(targetPath, 'utf8');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const clientVersion = (code.match(/const VERSION = '([^']+)'/) || [])[1] || '(n/a)';

const store = { 'rill-industrial-skin:panel-tab': 'style' };
const localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
const win = {
  localStorage, innerWidth: 1400, innerHeight: 900,
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  addEventListener() {}, removeEventListener() {},
  setTimeout: (f, m) => 0, clearTimeout: () => {},
  Image: function () {},
  __RILL_ERROR__: null,
};
const bodyEl = { attributes: {}, hasAttribute: () => false, getAttribute: () => null, setAttribute() {}, removeAttribute() {}, appendChild() {}, style: {}, classList: { contains: () => false } };
const headEl = { appendChild() {}, };
const doc = {
  documentElement: { setAttribute() {}, removeAttribute() {}, hasAttribute: () => true, style: { setProperty() {} }, getAttribute: () => null, classList: { contains: () => false } },
  body: bodyEl, head: headEl,
  createElement: () => ({ dataset: {}, style: {}, setAttribute() {}, appendChild() {} }),
  querySelector: () => null, querySelectorAll: () => [],
  getElementById: () => null,
};

// Minimal React that actually runs function components. Children are handed to
// them on props.children, the way React does it.
const React = {
  createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useRef: (v) => ({ current: v }),
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  useEffect: () => {},
  Fragment: 'Fragment',
};

global.MutationObserver = class { observe(){} disconnect(){} };
let reg = null;
global.window = win; global.document = doc;
win.__ModuleLoader__ = { load: (r) => { reg = r; } };
new Function('window', 'document', code)(win, doc);
const mod = reg.factory((id) => (id === 'react' ? React : {}));
const slots = [];
const ctx = {
  effect: (fn) => { fn(); return () => {}; },
  slots: { inject: (k, cb) => cb(), register: (spec, comp) => { slots.push({ spec, comp }); return () => {}; } },
  on: () => {}, emit: () => {}, logger: console,
};
mod.apply(ctx);
const target = slots.find((s) => s.spec.name === 'settings.section');
if (!target) { console.log('NO SETTINGS SLOT', slots.map(s => s.spec.name)); process.exit(1); }

/** Render once and collect everything a test might assert on. */
function render() {
  const tree = target.comp({});
  const texts = [];
  const classes = new Set();
  const inputs = [];
  let nodes = 0;
  (function walk(n) {
    if (n == null || n === false || n === true) return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (typeof n === 'string' || typeof n === 'number') { texts.push(String(n)); return; }
    nodes += 1;
    const props = n.props || {};
    if (props.className) classes.add(props.className);
    if (props.type === 'range' || props.type === 'number') {
      inputs.push({ className: props.className, type: props.type });
    }
    // Function components read their children off props, so hand them over.
    if (typeof n.type === 'function') {
      const kids = n.children && n.children.length
        ? (n.children.length === 1 ? n.children[0] : n.children)
        : props.children;
      walk(n.type({ ...props, children: kids }));
      return;
    }
    (n.children || []).forEach(walk);
  })(tree);
  return { tree, nodes, texts, classes, inputs };
}

const TABS = ['style', 'palette', 'appearance', 'glass', 'wallpaper'];
const seen = {};
let failed = false;

for (const tab of TABS) {
  store['rill-industrial-skin:panel-tab'] = tab;
  try {
    seen[tab] = render();
    const out = seen[tab];
    const hasTabs = out.classes.has('rill-tab') ? 'yes' : 'no';
    console.log(`TAB ${tab}: nodes=${out.nodes} texts=${out.texts.length} ranges=${out.inputs.filter(i => i.type === 'range').length} numbers=${out.inputs.filter(i => i.type === 'number').length} tab-class=${hasTabs}`);
  } catch (error) {
    console.log(`TAB ${tab}: RENDER THREW: ${error && error.message}`);
    failed = true;
  }
}

const require_ = (tab, needles, label) => {
  const out = seen[tab];
  if (!out) { console.log(`MISSING TAB ${tab}`); failed = true; return; }
  const joined = out.texts.join('\u0001');
  const missing = needles.filter((n) => !joined.includes(n));
  if (missing.length) {
    console.log(`${label}: MISSING ${missing.join(' / ')}`);
    failed = true;
  } else {
    console.log(`${label}: OK (${needles.length} controls)`);
  }
  const ranges = out.inputs.filter((i) => i.type === 'range').length;
  const numbers = out.inputs.filter((i) => i.type === 'number').length;
  if (ranges !== numbers) {
    console.log(`${label}: slider/number mismatch — ${ranges} sliders vs ${numbers} number boxes`);
    failed = true;
  }
};

require_('style', ['外观风格', '工业', '玻璃'], 'style tab');
require_('palette', ['黛蓝', '宋青', '橙青', '深蓝', '粉霞', '暮紫', '赭笺', '曙绯'], 'palette tab');
require_('appearance', ['明暗跟随', '左侧栏不透明度', '扫描质感', '拖动滑块时隐藏面板', '压暗设置背景'], 'appearance tab');
require_('glass', [
  '磨砂度', '会话薄纱', '会话模糊度', '页面模糊度', '菜单与弹层不透明度',
  '侧栏薄纱', '侧栏模糊度',
  '边缘淡出', '接缝模糊',
  '流体板', '流体色调', '流体深浅', '流体不透明度', '交互涟漪',
  '粒子鲸鱼', '鼠标辉光', '菜单点击保持',
], 'glass tab');
require_('wallpaper', ['壁纸不透明度', '壁纸模糊度'], 'wallpaper tab');

console.log('package version:', pkg.version, '| client version:', clientVersion);
if (pkg.version !== clientVersion) {
  console.log('VERSION MISMATCH: package.json vs lib/client.js');
  failed = true;
}

console.log(failed ? 'RENDER CHECK FAILED' : 'ALL RENDER CHECKS PASSED');
if (failed) process.exitCode = 1;
