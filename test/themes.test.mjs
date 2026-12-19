// Theme checks: every theme (and each of its tones) defines the core colours,
// and its text and lines are legible against its ground (WCAG contrast).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/themes.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const THEMES = ['press-f1', 'back-to-1985', 'burn-in', 'cold-case'];
const TONES = ['alert', 'pop'];

// collect custom properties per selector key: "theme" or "theme/tone"
const vars = {};
for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
  const theme = (sel.match(/data-cf-theme="([^"]+)"/) || [])[1];
  if (!theme) continue;
  const tone = (sel.match(/data-cf-tone="([^"]+)"/) || [])[1];
  const key = tone ? `${theme}/${tone}` : theme;
  vars[key] = vars[key] || {};
  for (const [, k, v] of body.matchAll(/--cf-([a-z-]+)\s*:\s*([^;]+);/g)) vars[key][k] = v.trim();
}
const look = (theme, tone) => ({ ...vars[theme], ...(tone ? vars[`${theme}/${tone}`] : {}) });

function lum(hex) {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)];
  if (x == null || y == null) return null;
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('every theme defines the core colours', () => {
  for (const t of THEMES) {
    for (const k of ['bg', 'fg', 'edge', 'title', 'accent', 'key', 'focus-bg', 'focus-fg', 'desk', 'shadow']) {
      assert.ok(vars[t] && vars[t][k], `${t} lacks --cf-${k}`);
    }
  }
});

test('every theme has an alert and a pop tone', () => {
  for (const t of THEMES) for (const tone of TONES) assert.ok(vars[`${t}/${tone}`], `${t} lacks tone ${tone}`);
});

// text needs 4.5:1, lines and fills 3:1 (WCAG 1.4.3 and 1.4.11)
const PAIRS = [
  ['fg', 'bg', 4.5], ['accent', 'bg', 4.5], ['key', 'bg', 4.5], ['hi', 'bg', 4.5],
  ['default', 'bg', 4.5], ['mark', 'bg', 4.5], ['th', 'bg', 4.5], ['close', 'bg', 4.5],
  ['edge', 'bg', 3], ['bar', 'bg', 3], ['spark', 'bg', 3], ['spin', 'bg', 3],
  ['focus-fg', 'focus-bg', 4.5],
];
for (const t of THEMES) {
  for (const tone of [null, ...TONES]) {
    test(`contrast: ${t}${tone ? ' / ' + tone : ''}`, () => {
      const v = look(t, tone);
      for (const [a, b, min] of PAIRS) {
        const c = contrast(v[a], v[b]);
        if (c == null) continue; // not a plain hex colour (or not set)
        assert.ok(c >= min, `${t}${tone ? '/' + tone : ''}: --cf-${a} on --cf-${b} is ${c.toFixed(2)}, needs ${min}`);
      }
      const titleBg = lum(v['title-bg'] || '') != null ? v['title-bg'] : v.bg;
      const ct = contrast(v.title, titleBg);
      if (ct != null) assert.ok(ct >= 4.5, `${t}${tone ? '/' + tone : ''}: title is ${ct.toFixed(2)}`);
    });
  }
}
