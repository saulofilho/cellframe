/*
 * Cellframe — a framework-free TUI kit for the web.
 * Phase 0 (cell model) and Phase 1 (box).
 *
 *   <pre class="tui" data-tui="box" data-weight="double" data-title="STATUS">…</pre>
 *
 * Everything is counted in whole monospace cells. The words stay as text in
 * the DOM; drawn edges are aria-hidden.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Cellframe = api;
  if (typeof document !== 'undefined') api.boot();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── glyphs ────────────────────────────────────────────────────────────
  // l/r: tees for a rule in the box's own weight (===)
  // ll/lr/lh: tees and line for a light rule (---)
  const WEIGHTS = {
    light:  { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│', l: '├', r: '┤', ll: '├', lr: '┤', lh: '─' },
    heavy:  { tl: '┏', tr: '┓', bl: '┗', br: '┛', h: '━', v: '┃', l: '┣', r: '┫', ll: '┠', lr: '┨', lh: '─' },
    double: { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║', l: '╠', r: '╣', ll: '╟', lr: '╢', lh: '─' },
    round:  { tl: '╭', tr: '╮', bl: '╰', br: '╯', h: '─', v: '│', l: '├', r: '┤', ll: '├', lr: '┤', lh: '─' },
  };

  // ── cell text helpers (one code point = one cell) ─────────────────────
  const cps = (s) => Array.from(s);
  const width = (s) => cps(s).length;
  const rep = (ch, n) => (n > 0 ? ch.repeat(n) : '');
  function fit(s, n) {
    const c = cps(s);
    if (c.length <= n) return s;
    if (n <= 0) return '';
    return c.slice(0, n - 1).join('') + '…';
  }
  const runsWidth = (line) => line.reduce((n, r) => n + width(r.t), 0);
  const runsText = (line) => line.map((r) => r.t).join('');

  function clipRuns(line, n) {
    const out = [];
    let left = n;
    for (const r of line) {
      if (left <= 0) break;
      const w = width(r.t);
      if (w <= left) { out.push(r); left -= w; }
      else { out.push({ t: fit(r.t, left), w: r.w }); left = 0; }
    }
    // mark the cut on the last cell when the line was too long
    if (runsWidth(line) > n && out.length) {
      const last = out[out.length - 1];
      const c = cps(last.t);
      if (c[c.length - 1] !== '…') { c[c.length - 1] = '…'; out[out.length - 1] = { t: c.join(''), w: last.w }; }
    }
    return out;
  }

  // ── pure layout ───────────────────────────────────────────────────────
  // Returns rows; each row is a list of segments {k, t, w?}:
  //   k = 'edge' (drawn, hidden from screen readers) | 'title' | 'foot' | 'text'
  function edgeRow(g, left, right, inner, label, align, kind) {
    const plain = [{ k: 'edge', t: left + rep(g.h, inner) + right }];
    if (!label) return plain;
    const room = inner - 4; // h + space + label + space + h
    if (room < 1) return plain;
    const t = fit(label, room);
    const free = inner - width(t) - 2;
    let a = 1;
    if (align === 'center') a = Math.floor(free / 2);
    else if (align === 'right') a = free - 1;
    return [
      { k: 'edge', t: left + rep(g.h, a) + ' ' },
      { k: kind, t },
      { k: 'edge', t: ' ' + rep(g.h, free - a) + right },
    ];
  }

  function layoutBox(lines, o = {}) {
    const g = WEIGHTS[o.weight] || WEIGHTS.light;
    const pad = Number.isFinite(o.pad) ? Math.max(0, o.pad) : 1;
    const isRule = (l) => { const t = runsText(l).trim(); return t === '---' || t === '==='; };
    const content = lines.reduce((m, l) => (isRule(l) ? m : Math.max(m, runsWidth(l))), 0);
    const label = (s) => (s ? width(s) + 4 : 0);
    let inner = Math.max(content + pad * 2, label(o.title), label(o.foot));
    if (o.cols > 0) inner = Math.max(o.cols - 2, 0);

    const body = lines.slice();
    while (o.rows > 0 && body.length < o.rows) body.push([]);

    const rows = [edgeRow(g, g.tl, g.tr, inner, o.title, o.titleAlign, 'title')];
    const avail = Math.max(inner - pad * 2, 0);
    for (const line of body) {
      if (isRule(line)) {
        const own = runsText(line).trim() === '===';
        rows.push([{ k: 'edge', t: (own ? g.l : g.ll) + rep(own ? g.h : g.lh, inner) + (own ? g.r : g.lr) }]);
        continue;
      }
      const clipped = clipRuns(line, avail);
      const used = runsWidth(clipped);
      rows.push([
        { k: 'edge', t: g.v + rep(' ', Math.min(pad, inner)) },
        ...clipped.map((r) => ({ k: 'text', t: r.t, w: r.w })),
        { k: 'edge', t: rep(' ', inner - Math.min(pad, inner) - used) + g.v },
      ]);
    }
    rows.push(edgeRow(g, g.bl, g.br, inner, o.foot, o.footAlign, 'foot'));
    return rows;
  }

  // ── source → lines of runs ────────────────────────────────────────────
  // A run is {t: text, w: shallow clone of its inline wrapper or null}.
  function sourceLines(frag) {
    const lines = [[]];
    const push = (text, w) => {
      text.replace(/\t/g, '    ').split('\n').forEach((p, i) => {
        if (i) lines.push([]);
        if (p) lines[lines.length - 1].push({ t: p, w });
      });
    };
    for (const n of frag.childNodes) {
      if (n.nodeType === 3) push(n.data, null);
      else if (n.nodeType === 1) push(n.textContent, n.cloneNode(false));
    }
    if (lines.length && !lines[0].length) lines.shift();
    if (lines.length && !lines[lines.length - 1].length) lines.pop();
    return dedent(lines);
  }

  // remove indentation common to every non-empty line
  function dedent(lines) {
    let min = Infinity;
    for (const l of lines) {
      if (!l.length) continue;
      const first = l[0];
      const m = first.w ? 0 : first.t.match(/^ */)[0].length;
      if (m === first.t.length && l.length === 1) continue; // blank line
      min = Math.min(min, m);
    }
    if (!min || min === Infinity) return lines;
    return lines.map((l) => (l.length && !l[0].w ? [{ t: l[0].t.slice(min), w: null }, ...l.slice(1)] : l));
  }

  // ── Phase 0: cell measurement ─────────────────────────────────────────
  const CELLS = new Map();
  function measure(el) {
    const cs = getComputedStyle(el);
    const font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
    const key = font + '|' + cs.lineHeight + '|' + cs.letterSpacing;
    if (CELLS.has(key)) return CELLS.get(key);
    const p = document.createElement('span');
    p.setAttribute('aria-hidden', 'true');
    p.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre;display:inline-block;font-kerning:none;font-variant-ligatures:none';
    for (const prop of ['fontStyle', 'fontWeight', 'fontSize', 'fontFamily', 'lineHeight', 'letterSpacing']) p.style[prop] = cs[prop];
    document.body.appendChild(p);
    const run = (s) => { p.textContent = s.repeat(100); return p.getBoundingClientRect().width / 100; };
    const w = run('M');
    const glyphs = { '─': run('─'), '│': run('│'), '█': run('█'), '═': run('═') };
    p.textContent = 'M';
    const h = p.getBoundingClientRect().height;
    p.remove();
    const off = Object.entries(glyphs).filter(([, gw]) => Math.abs(gw - w) > w * 0.01).map(([c]) => c);
    const cell = { w, h, ok: off.length === 0, off };
    if (!cell.ok) console.warn('[cellframe] these glyphs are not one cell wide in', cs.fontFamily, '→', off.join(' '));
    CELLS.set(key, cell);
    return cell;
  }

  // ── rendering ─────────────────────────────────────────────────────────
  const SOURCE = new WeakMap(); // el → DocumentFragment (the words)
  const STATE = new WeakMap();  // el → signature of the last draw
  const KINDS = { box: drawBox };

  function int(v) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : undefined; }

  function fillCols(el, cell) {
    const cs = getComputedStyle(el);
    const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return Math.max(Math.floor((inner + 0.01) / cell.w), 2);
  }

  function segment(s) {
    if (s.k === 'text') {
      if (!s.w) return document.createTextNode(s.t);
      const n = s.w.cloneNode(false);
      n.textContent = s.t;
      return n;
    }
    const n = document.createElement('span');
    n.className = 'cf-' + s.k;
    if (s.k === 'edge') n.setAttribute('aria-hidden', 'true');
    n.textContent = s.t;
    return n;
  }

  function drawBox(el, cell) {
    const d = el.dataset;
    const cols = d.cols === 'fill' ? fillCols(el, cell) : int(d.cols);
    const rows = layoutBox(sourceLines(SOURCE.get(el)), {
      weight: d.weight, title: d.title, titleAlign: d.titleAlign,
      foot: d.foot, footAlign: d.footAlign, cols, rows: int(d.rows), pad: int(d.pad),
    });
    const out = document.createDocumentFragment();
    rows.forEach((row, i) => {
      if (i) out.appendChild(document.createTextNode('\n'));
      for (const s of row) out.appendChild(segment(s));
    });
    return { out, sig: cols };
  }

  function render(el, force) {
    const kind = KINDS[el.dataset.tui];
    if (!kind) return;
    if (!SOURCE.has(el)) {
      const f = document.createDocumentFragment();
      while (el.firstChild) f.appendChild(el.firstChild);
      SOURCE.set(el, f);
      if (ro) ro.observe(el);
    }
    const cell = measure(el);
    el.style.setProperty('--cf-cw', cell.w + 'px');
    el.style.setProperty('--cf-ch', cell.h + 'px');
    const { out, sig } = kind(el, cell);
    const key = sig + '|' + cell.w + '|' + attrs(el);
    if (!force && STATE.get(el) === key) return;
    STATE.set(el, key);
    el.replaceChildren(out);
    el.classList.add('tui');
  }

  const WATCH = ['data-tui', 'data-weight', 'data-title', 'data-title-align', 'data-foot',
    'data-foot-align', 'data-cols', 'data-rows', 'data-pad', 'data-cf-theme'];
  const attrs = (el) => WATCH.map((a) => el.getAttribute(a)).join('|');

  // replace an element's words, then redraw
  function set(el, content) {
    const f = document.createDocumentFragment();
    if (typeof content === 'string') f.appendChild(document.createTextNode(content));
    else if (content) f.appendChild(content);
    SOURCE.set(el, f);
    render(el, true);
  }

  function scan(node, force) {
    if (!node || node.nodeType !== 1) return;
    if (node.matches('[data-tui]')) render(node, force);
    node.querySelectorAll('[data-tui]').forEach((el) => render(el, force));
  }

  function refresh() { CELLS.clear(); scan(document.body, true); }

  let ro = null;
  let mo = null;
  function boot() {
    const start = () => {
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver((entries) => { for (const e of entries) render(e.target); });
      }
      scan(document.body);
      mo = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === 'attributes') { scan(m.target, true); continue; }
          for (const n of m.addedNodes) scan(n);
        }
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: WATCH });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }

  return { WEIGHTS, layoutBox, sourceLines, measure, render, set, refresh, boot, width, fit };
});
