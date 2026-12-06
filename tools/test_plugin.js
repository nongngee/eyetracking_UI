// Smoke-test figma-plugin/code.js with a mocked Figma API (no Figma needed).
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'figma-plugin', 'code.js'), 'utf8');
let created = { FRAME: 0, TEXT: 0, SVG: 0 }, warnings = [];
function base(type) {
  const n = { type, children: [], x: 0, y: 0, width: 100, height: 100, opacity: 1,
    appendChild(c) { this.children.push(c); c.parent = this; },
    resize(w, h) { if (!(w > 0 && h > 0)) throw new Error('bad size ' + w + 'x' + h); this.width = w; this.height = h; } };
  return n;
}
let result = null;
const figma = {
  listAvailableFontsAsync: async () => ['Light', 'Regular', 'Medium', 'SemiBold', 'Bold'].map(s => ({ fontName: { family: 'Anuphan', style: s } })),
  loadFontAsync: async f => { figma._loaded.add(f.family + '/' + f.style); },
  _loaded: new Set(),
  createPage: () => base('PAGE'),
  setCurrentPageAsync: async () => {},
  createFrame: () => { created.FRAME++; return base('FRAME'); },
  createText: () => {
    created.TEXT++; const t = base('TEXT');
    Object.defineProperty(t, 'characters', { set(v) { if (!figma._loaded.has(t.fontName.family + '/' + t.fontName.style)) throw new Error('font not loaded ' + JSON.stringify(t.fontName)); t._c = v; t.height = (t.fontSize || 12) * 1.5; }, get() { return t._c; } });
    return t;
  },
  createNodeFromSvg: s => { if (!s.startsWith('<svg')) throw new Error('bad svg'); created.SVG++; return base('FRAME'); },
  viewport: { scrollAndZoomIntoView() {} },
  closePlugin: m => { result = m; },
};
const consoleMock = { warn: (...a) => warnings.push(a.map(String).join(' ')), log: () => {} };
vm.runInNewContext(code, { figma, console: consoleMock });
setTimeout(() => {
  console.log('closePlugin:', result);
  console.log('created:', created, 'warnings:', warnings.length);
  warnings.slice(0, 5).forEach(w => console.log('  ', w));
  process.exit(result && !result.startsWith('Import failed') && warnings.length === 0 ? 0 : 1);
}, 500);
