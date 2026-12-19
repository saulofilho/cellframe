/*
 * Cellframe — a framework-free TUI kit for the web.
 * Phase 0 (cell model), Phase 1 (box), Phase 2 (table, bar, spark, spin).
 *
 *   <pre class="tui" data-tui="box" data-weight="double" data-title="STATUS">…</pre>
 *   <pre class="tui" data-tui="table" data-align="l r">NAME | SIZE …</pre>
 *   <span data-tui="bar" data-value="0.88" data-cols="16" data-percent></span>
 *   <span data-tui="spark" data-values="1 3 5 8 5 3"></span>
 *   <span data-tui="spin" data-label="Loading"></span>
 *
 * Everything is counted in whole monospace cells. The words stay as text in
 * the DOM; drawn edges and fills are aria-hidden.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Cellframe = api;
  if (typeof document !== 'undefined') api.boot();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── glyphs ────────────────────────────────────────────────────────────
  // l/r/x: tees and cross for a rule in the box's own weight (===)
  // ll/lr/lx/lh: tees, cross and line for a light rule (---)
  // t/b: tees where a column meets the top / bottom edge
  const WEIGHTS = {
    light:  { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│', l: '├', r: '┤', x: '┼', t: '┬', b: '┴', ll: '├', lr: '┤', lx: '┼', lh: '─' },
    heavy:  { tl: '┏', tr: '┓', bl: '┗', br: '┛', h: '━', v: '┃', l: '┣', r: '┫', x: '╋', t: '┳', b: '┻', ll: '┠', lr: '┨', lx: '╂', lh: '─' },
    double: { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║', l: '╠', r: '╣', x: '╬', t: '╦', b: '╩', ll: '╟', lr: '╢', lx: '╫', lh: '─' },
    round:  { tl: '╭', tr: '╮', bl: '╰', br: '╯', h: '─', v: '│', l: '├', r: '┤', x: '┼', t: '┬', b: '┴', ll: '├', lr: '┤', lx: '┼', lh: '─' },
  };
  const EIGHTHS = ['', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];
  const SPARK = '▁▂▃▄▅▆▇█';
  const SPINNERS = {
    braille: '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏',
    line: '|/-\\',
    quarter: '▖▘▝▗',
    shade: '░▒▓█▓▒',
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
  function align(s, n, how) {
    const free = n - width(s);
    if (free <= 0) return [0, 0];
    if (how === 'r') return [free, 0];
    if (how === 'c') return [Math.floor(free / 2), free - Math.floor(free / 2)];
    return [0, free];
  }
  const runsWidth = (line) => line.reduce((n, r) => n + width(r.t), 0);
  const runsText = (line) => line.map((r) => r.t).join('');
  const ruleOf = (line) => {
    const t = runsText(line).trim();
    return t === '---' ? 'light' : t === '===' ? 'own' : null;
  };

  // Cut a line of runs to n cells; mark the cut with …. A widget run (bar,
  // spark, spin) is never cut: if it does not fit, it is left out.
  function clipRuns(line, n) {
    const out = [];
    let left = n;
    for (const r of line) {
      if (left <= 0) break;
      const w = width(r.t);
      if (w <= left) { out.push(r); left -= w; }
      else if (r.widget) { left = 0; }
      else { out.push({ ...r, t: fit(r.t, left) }); left = 0; }
    }
    if (runsWidth(line) > n && out.length && !out[out.length - 1].widget) {
      const last = out[out.length - 1];
      const c = cps(last.t);
      if (c[c.length - 1] !== '…') { c[c.length - 1] = '…'; out[out.length - 1] = { ...last, t: c.join('') }; }
    }
    return out;
  }

  // ── pure layout: shared ───────────────────────────────────────────────
  // Rows are lists of segments {k, t, w?, widget?, head?}:
  //   k = 'edge' (drawn, aria-hidden) | 'title' | 'foot' | 'text'
  //
  // notch: cut a label into a drawn edge row (corners included).
  function notch(base, label, how, kind) {
    const plain = [{ k: 'edge', t: base }];
    if (!label) return plain;
    const c = cps(base);
    const inner = c.length - 2;
    const room = inner - 4; // h + space + label + space + h
    if (room < 1) return plain;
    const t = fit(label, room);
    const free = inner - width(t) - 2;
    let a = 1;
    if (how === 'center') a = Math.floor(free / 2);
    else if (how === 'right') a = free - 1;
    return [
      { k: 'edge', t: c.slice(0, 1 + a).join('') + ' ' },
      { k: kind, t },
      { k: 'edge', t: ' ' + c.slice(1 + a + width(t) + 2).join('') },
    ];
  }

  // ── Phase 1: box ──────────────────────────────────────────────────────
  function layoutBox(lines, o = {}) {
    const g = WEIGHTS[o.weight] || WEIGHTS.light;
    const pad = Number.isFinite(o.pad) ? Math.max(0, o.pad) : 1;
    const content = lines.reduce((m, l) => (ruleOf(l) ? m : Math.max(m, runsWidth(l))), 0);
    const label = (s) => (s ? width(s) + 4 : 0);
    let inner = Math.max(content + pad * 2, label(o.title), label(o.foot));
    if (o.cols > 0) inner = Math.max(o.cols - 2, 0);

    const body = lines.slice();
    while (o.rows > 0 && body.length < o.rows) body.push([]);

    const rows = [notch(g.tl + rep(g.h, inner) + g.tr, o.title, o.titleAlign, 'title')];
    const avail = Math.max(inner - pad * 2, 0);
    for (const line of body) {
      const rule = ruleOf(line);
      if (rule) {
        const own = rule === 'own';
        rows.push([{ k: 'edge', t: (own ? g.l : g.ll) + rep(own ? g.h : g.lh, inner) + (own ? g.r : g.lr) }]);
        continue;
      }
      const clipped = clipRuns(line, avail);
      const used = runsWidth(clipped);
      rows.push([
        { k: 'edge', t: g.v + rep(' ', Math.min(pad, inner)) },
        ...clipped.map((r) => ({ ...r, k: 'text' })),
        { k: 'edge', t: rep(' ', inner - Math.min(pad, inner) - used) + g.v },
      ]);
    }
    rows.push(notch(g.bl + rep(g.h, inner) + g.br, o.foot, o.footAlign, 'foot'));
    return rows;
  }

  // ── Phase 2: table ────────────────────────────────────────────────────
  // Split a line of runs into cells at '|'. Each cell is a list of runs,
  // trimmed. Widget runs never contain '|'.
  function splitCells(line) {
    const cells = [[]];
    for (const r of line) {
      if (r.widget) { cells[cells.length - 1].push(r); continue; }
      r.t.split('|').forEach((p, i) => {
        if (i) cells.push([]);
        if (p) cells[cells.length - 1].push({ ...r, t: p });
      });
    }
    return cells.map(trimRuns);
  }
  function trimRuns(runs) {
    const out = runs.map((r) => ({ ...r }));
    while (out.length && !out[0].widget && !out[0].t.trimStart()) out.shift();
    while (out.length && !out[out.length - 1].widget && !out[out.length - 1].t.trimEnd()) out.pop();
    if (out.length && !out[0].widget) out[0].t = out[0].t.trimStart();
    if (out.length && !out[out.length - 1].widget) out[out.length - 1].t = out[out.length - 1].t.trimEnd();
    return out;
  }

  // lines: lines of runs, cells split by '|'; '---' / '===' lines are rules.
  // o: weight, title, titleAlign, foot, footAlign, cols (outer width),
  //    align ('l r c' per column), header (default true), pad (default 1)
  function layoutTable(lines, o = {}) {
    const g = WEIGHTS[o.weight] || WEIGHTS.light;
    const pad = Number.isFinite(o.pad) ? Math.max(0, o.pad) : 1;
    const src = lines.map((l) => ruleOf(l) || splitCells(l));
    const data = src.filter((r) => typeof r !== 'string');
    const n = data.reduce((m, r) => Math.max(m, r.length), 1);
    const aligns = (o.align || '').trim().split(/\s+/).map((a) => a[0]);
    const widths = Array.from({ length: n }, (_, c) =>
      data.reduce((m, r) => Math.max(m, r[c] ? runsWidth(r[c]) : 0), 1));

    // outer width = edges + separators + cells
    const outer = () => n + 1 + widths.reduce((s, w) => s + w + pad * 2, 0);
    const label = (s) => (s ? width(s) + 4 : 0);
    let want = o.cols > 0 ? o.cols : Math.max(outer(), label(o.title) + 2, label(o.foot) + 2);
    // grow or shrink the last column first, then the widest ones, never below 1
    let diff = want - outer();
    if (diff > 0) widths[n - 1] += diff;
    while (diff < 0) {
      let i = widths.lastIndexOf(Math.max(...widths));
      if (widths[i] <= 1) break;
      widths[i] -= 1; diff += 1;
    }

    const line = (l, h, x, r) => l + widths.map((w) => rep(h, w + pad * 2)).join(x) + r;
    const rows = [notch(line(g.tl, g.h, g.t, g.tr), o.title, o.titleAlign, 'title')];
    const header = o.header !== false && data.length > 1;
    let seen = 0;
    src.forEach((r, i) => {
      if (typeof r === 'string') {
        rows.push([{ k: 'edge', t: r === 'own' ? line(g.l, g.h, g.x, g.r) : line(g.ll, g.lh, g.lx, g.lr) }]);
        return;
      }
      const head = header && seen === 0;
      seen += 1;
      const row = [{ k: 'edge', t: g.v }];
      for (let c = 0; c < n; c++) {
        const cell = clipRuns(r[c] || [], widths[c]);
        const [a, b] = align(runsText(cell), widths[c], aligns[c]);
        row.push({ k: 'edge', t: rep(' ', pad + a) });
        for (const run of cell) row.push({ ...run, k: 'text', head });
        row.push({ k: 'edge', t: rep(' ', b + (widths[c] - a - b - runsWidth(cell)) + pad) + (c < n - 1 ? g.v : '') });
      }
      row.push({ k: 'edge', t: g.v });
      rows.push(row);
      if (head && typeof src[i + 1] !== 'string') rows.push([{ k: 'edge', t: line(g.l, g.h, g.x, g.r) }]);
    });
    rows.push(notch(line(g.bl, g.h, g.b, g.br), o.foot, o.footAlign, 'foot'));
    return { rows, data, widths, header };
  }

  // ── Phase 2: bar ──────────────────────────────────────────────────────
  // Returns the drawn track as a string of exactly `cols` cells.
  function layoutBar(o = {}) {
    const cols = Math.max(1, o.cols | 0 || 20);
    const full = o.full || '█';
    const empty = o.empty || '░';
    const max = o.max > 0 ? o.max : 1;
    const f = Math.min(Math.max((o.value || 0) / max, 0), 1);
    if (o.fine) {
      const e = Math.round(f * cols * 8);
      const whole = Math.floor(e / 8);
      const part = EIGHTHS[e % 8];
      return rep(full, whole) + part + rep(empty, cols - whole - (part ? 1 : 0));
    }
    const whole = Math.round(f * cols);
    return rep(full, whole) + rep(empty, cols - whole);
  }

  // Indeterminate bar: a block of `size` cells that steps one cell per frame
  // and bounces between the ends. frame = null → stands still in the middle.
  function busyBar(o = {}) {
    const cols = Math.max(1, o.cols | 0 || 20);
    const size = Math.min(Math.max(1, o.size | 0 || 3), cols);
    const span = cols - size;
    let pos;
    if (o.frame == null || span === 0) pos = Math.floor(span / 2);
    else {
      const p = o.frame % (span * 2);
      pos = p <= span ? p : span * 2 - p;
    }
    return rep(o.empty || '░', pos) + rep(o.full || '█', size) + rep(o.empty || '░', span - pos);
  }

  const percent = (v, max) => {
    const p = Math.round(Math.min(Math.max((v || 0) / (max > 0 ? max : 1), 0), 1) * 100);
    return (' ' + p + '%').padStart(5, ' ');
  };

  // ── Phase 2: spark ────────────────────────────────────────────────────
  function parseValues(s) {
    return (String(s || '').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
  }
  function layoutSpark(values, o = {}) {
    let v = values.filter((x) => Number.isFinite(x));
    if (o.cols > 0 && v.length > o.cols) v = v.slice(-o.cols);
    if (!v.length) return '';
    const lo = Number.isFinite(o.min) ? o.min : Math.min(...v);
    const hi = Number.isFinite(o.max) ? o.max : Math.max(...v);
    if (hi === lo) return rep(SPARK[3], v.length);
    return v.map((x) => SPARK[Math.round((Math.min(Math.max(x, lo), hi) - lo) / (hi - lo) * 7)]).join('');
  }

  // ── Phase 2: spin ─────────────────────────────────────────────────────
  function spinFrame(set, frame) {
    const f = cps(SPINNERS[set] || set || SPINNERS.braille);
    return f[frame == null ? 0 : ((frame % f.length) + f.length) % f.length];
  }

  // ── source → lines of runs ────────────────────────────────────────────
  // A run is {t: text, w: wrapper clone or null, widget?: true}.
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
      else if (n.nodeType === 1) {
        const kind = n.dataset && WIDGETS[n.dataset.tui];
        if (kind) lines[lines.length - 1].push({ t: kind.text(n), w: n.cloneNode(true), widget: true });
        else push(n.textContent, n.cloneNode(false));
      }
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
  // glyphs that are laid out as text and must be one cell (spinner glyphs
  // are not here: they sit in a 1ch box, so any font will do for them)
  const PROBE = ['─', '│', '█', '═', '▏', '▁', '░'];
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
    const off = PROBE.filter((c) => Math.abs(run(c) - w) > w * 0.01);
    p.textContent = 'M';
    const h = p.getBoundingClientRect().height;
    p.remove();
    const cell = { w, h, ok: off.length === 0, off };
    if (!cell.ok) console.warn('[cellframe] these glyphs are not one cell wide in', cs.fontFamily, '→', off.join(' '));
    CELLS.set(key, cell);
    return cell;
  }

  // ── motion: one shared clock ──────────────────────────────────────────
  const LIVE = new Set();
  let clock = 0;
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frameOf = (el) => (still() ? null : Math.floor(performance.now() / (int(el.dataset.rate) || 100)));
  function wake(el) {
    LIVE.add(el);
    if (!clock && !still()) clock = setInterval(tick, 40);
  }
  function tick() {
    if (typeof document !== 'undefined' && document.hidden) return;
    for (const el of LIVE) {
      if (!el.isConnected || !WIDGETS[el.dataset.tui] || !WIDGETS[el.dataset.tui].moves(el)) { LIVE.delete(el); continue; }
      render(el);
    }
    if (!LIVE.size) { clearInterval(clock); clock = 0; }
  }

  // ── rendering ─────────────────────────────────────────────────────────
  const SOURCE = new WeakMap(); // el → DocumentFragment (the words)
  const STATE = new WeakMap();  // el → signature of the last draw

  function int(v) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : undefined; }
  function num(v) { const n = parseFloat(v); return Number.isFinite(n) ? n : undefined; }
  const flag = (el, a) => el.hasAttribute(a) && el.getAttribute(a) !== 'false';
  const sourceText = (el) => (SOURCE.has(el) ? SOURCE.get(el).textContent : el.textContent);

  function fillCols(el, cell) {
    const cs = getComputedStyle(el);
    const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return Math.max(Math.floor((inner + 0.01) / cell.w), 2);
  }

  function node(s) {
    if (s.k === 'text') {
      if (s.widget) { const c = s.w.cloneNode(true); render(c); return c; }
      if (!s.w) {
        if (!s.head) return document.createTextNode(s.t);
        const th = document.createElement('span');
        th.className = 'cf-th';
        th.textContent = s.t;
        return th;
      }
      const n = s.w.cloneNode(false);
      n.textContent = s.t;
      if (s.head) n.classList.add('cf-th');
      return n;
    }
    const n = document.createElement('span');
    n.className = 'cf-' + s.k;
    if (s.k === 'edge') n.setAttribute('aria-hidden', 'true');
    n.textContent = s.t;
    return n;
  }
  function draw(rows) {
    const out = document.createDocumentFragment();
    rows.forEach((row, i) => {
      if (i) out.appendChild(document.createTextNode('\n'));
      for (const s of row) out.appendChild(node(s));
    });
    return out;
  }
  function hidden(text, cls) {
    const s = document.createElement('span');
    s.className = cls;
    s.setAttribute('aria-hidden', 'true');
    s.textContent = text;
    return s;
  }
  // the track, split into filled and empty runs so a theme can colour them
  function trackNode(s, empty) {
    const t = document.createElement('span');
    t.className = 'cf-track';
    t.setAttribute('aria-hidden', 'true');
    let run = '';
    let kind = null;
    const flush = () => { if (run) { const r = document.createElement('span'); r.className = kind; r.textContent = run; t.appendChild(r); } run = ''; };
    for (const c of cps(s)) {
      const k = c === empty ? 'cf-empty' : 'cf-fill';
      if (k !== kind) { flush(); kind = k; }
      run += c;
    }
    flush();
    return t;
  }
  function sr(text) {
    const s = document.createElement('span');
    s.className = 'cf-sr';
    s.textContent = text;
    return s;
  }

  function blockCols(el, cell) {
    return el.dataset.cols === 'fill' ? fillCols(el, cell) : int(el.dataset.cols);
  }

  function drawBox(el) {
    const d = el.dataset;
    const cols = blockCols(el, measureInto(el));
    const rows = layoutBox(sourceLines(SOURCE.get(el)), {
      weight: d.weight, title: d.title, titleAlign: d.titleAlign,
      foot: d.foot, footAlign: d.footAlign, cols, rows: int(d.rows), pad: int(d.pad),
    });
    return { out: draw(rows), sig: cols };
  }

  // The drawn grid is hidden from screen readers; a real <table> with the
  // same words sits beside it, visually hidden.
  function drawTable(el) {
    const d = el.dataset;
    const cols = blockCols(el, measureInto(el));
    const { rows, data, header } = layoutTable(sourceLines(SOURCE.get(el)), {
      weight: d.weight, title: d.title, titleAlign: d.titleAlign, foot: d.foot, footAlign: d.footAlign,
      cols, align: d.align, header: d.header !== '0' && d.header !== 'false', pad: int(d.pad),
    });
    const out = document.createDocumentFragment();
    const pic = document.createElement('span');
    pic.className = 'cf-draw';
    pic.setAttribute('aria-hidden', 'true');
    pic.appendChild(draw(rows));
    out.appendChild(pic);

    const t = document.createElement('table');
    t.className = 'cf-sr';
    if (d.title) t.createCaption().textContent = d.title;
    const say = (cell) => cell.map((r) => (r.widget ? WIDGETS[r.w.dataset.tui].say(r.w) : r.t)).join('');
    data.forEach((r, i) => {
      const head = header && i === 0;
      const tr = (head ? t.createTHead() : t.tBodies[0] || t.createTBody()).insertRow();
      for (const cell of r) {
        const c = document.createElement(head ? 'th' : 'td');
        c.textContent = say(cell);
        tr.appendChild(c);
      }
    });
    out.appendChild(t);
    return { out, sig: cols };
  }

  function measureInto(el) {
    const cell = measure(el);
    el.style.setProperty('--cf-cw', cell.w + 'px');
    el.style.setProperty('--cf-ch', cell.h + 'px');
    return cell;
  }

  // ── inline widgets: bar, spark, spin ──────────────────────────────────
  // text(el): the drawn cells as a string (used by box and table to count
  // width); say(el): what a screen reader gets; moves(el): needs the clock.
  const barOpts = (el) => {
    const d = el.dataset;
    return { cols: int(d.cols) || 20, value: num(d.value), max: num(d.max), fine: flag(el, 'data-fine'),
      full: d.full, empty: d.empty, size: int(d.size) };
  };
  const isBusy = (el) => el.dataset.value === 'busy';
  const WIDGETS = {
    bar: {
      moves: isBusy,
      track(el, frame) {
        const o = barOpts(el);
        return isBusy(el) ? busyBar({ ...o, frame }) : layoutBar(o);
      },
      tail(el) {
        const o = barOpts(el);
        return !isBusy(el) && flag(el, 'data-percent') ? percent(o.value, o.max) : '';
      },
      text(el) { return this.track(el, null) + this.tail(el); },
      say(el) {
        if (isBusy(el)) return (el.dataset.label || 'busy');
        const o = barOpts(el);
        return percent(o.value, o.max).trim();
      },
      draw(el, frame) {
        const o = barOpts(el);
        el.setAttribute('role', 'progressbar');
        if (el.dataset.label) el.setAttribute('aria-label', el.dataset.label);
        if (isBusy(el)) {
          el.setAttribute('aria-busy', 'true');
          el.removeAttribute('aria-valuenow');
        } else {
          el.removeAttribute('aria-busy');
          el.setAttribute('aria-valuemin', '0');
          el.setAttribute('aria-valuemax', String(o.max > 0 ? o.max : 1));
          el.setAttribute('aria-valuenow', String(o.value || 0));
        }
        const f = document.createDocumentFragment();
        f.appendChild(trackNode(this.track(el, frame), o.empty || '░'));
        const tail = this.tail(el);
        if (tail) f.appendChild(hidden(tail, 'cf-pct'));
        return f;
      },
    },
    spark: {
      moves: () => false,
      values(el) { return parseValues(el.dataset.values != null ? el.dataset.values : sourceText(el)); },
      text(el) { return layoutSpark(this.values(el), { cols: int(el.dataset.cols), min: num(el.dataset.min), max: num(el.dataset.max) }); },
      say(el) { return (el.dataset.label ? el.dataset.label + ': ' : '') + this.values(el).join(', '); },
      draw(el) {
        const f = document.createDocumentFragment();
        f.appendChild(hidden(this.text(el), 'cf-spark'));
        f.appendChild(sr(this.say(el)));
        return f;
      },
    },
    spin: {
      moves: () => true,
      text(el) { return spinFrame(el.dataset.frames, null) + (el.dataset.label ? ' ' + el.dataset.label : ''); },
      say(el) { return el.dataset.label || ''; },
      draw(el, frame) {
        const f = document.createDocumentFragment();
        f.appendChild(hidden(spinFrame(el.dataset.frames, frame), 'cf-spin'));
        if (el.dataset.label) f.appendChild(document.createTextNode(' ' + el.dataset.label));
        return f;
      },
    },
  };

  function drawWidget(el) {
    const w = WIDGETS[el.dataset.tui];
    const moving = w.moves(el);
    const frame = moving ? frameOf(el) : null;
    if (moving) wake(el);
    el.classList.add('cf-w');
    return { out: w.draw(el, frame), sig: frame };
  }

  const BLOCKS = { box: drawBox, table: drawTable };

  function render(el, force) {
    const kind = el.dataset && el.dataset.tui;
    const block = BLOCKS[kind];
    if (!block && !WIDGETS[kind]) return;
    if (!SOURCE.has(el)) {
      const f = document.createDocumentFragment();
      while (el.firstChild) f.appendChild(el.firstChild);
      SOURCE.set(el, f);
      if (block && ro) ro.observe(el);
    }
    if (block && !el.isConnected) return; // blocks need layout to measure
    const { out, sig } = block ? block(el) : drawWidget(el);
    const key = sig + '|' + (block ? measure(el).w : '') + '|' + attrs(el);
    if (!force && STATE.get(el) === key) return;
    STATE.set(el, key);
    el.replaceChildren(out);
    if (block) el.classList.add('tui');
  }

  const WATCH = ['data-tui', 'data-weight', 'data-title', 'data-title-align', 'data-foot',
    'data-foot-align', 'data-cols', 'data-rows', 'data-pad', 'data-cf-theme', 'data-align',
    'data-header', 'data-value', 'data-max', 'data-fine', 'data-percent', 'data-full',
    'data-empty', 'data-size', 'data-values', 'data-min', 'data-label', 'data-frames', 'data-rate'];
  const attrs = (el) => WATCH.map((a) => el.getAttribute(a)).join('|');

  // replace an element's words, then redraw
  function set(el, content) {
    const f = document.createDocumentFragment();
    if (typeof content === 'string') f.appendChild(document.createTextNode(content));
    else if (content) f.appendChild(content);
    SOURCE.set(el, f);
    render(el, true);
  }

  // A widget inside a box or table is part of that block's source: when its
  // attributes change, redraw the block, since its width may change.
  function owner(el) {
    for (let p = el.parentElement; p; p = p.parentElement) if (BLOCKS[p.dataset && p.dataset.tui]) return p;
    return null;
  }

  function scan(n, force) {
    if (!n || n.nodeType !== 1) return;
    if (n.matches('[data-tui]')) render(n, force);
    // a block takes its children into its source as it draws; skip those
    n.querySelectorAll('[data-tui]').forEach((el) => { if (el.isConnected) render(el, force); });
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
          if (m.type === 'attributes') {
            const t = m.target;
            const host = WIDGETS[t.dataset && t.dataset.tui] && owner(t);
            if (host) syncWidget(host, t);
            else scan(t, true);
            continue;
          }
          for (const n of m.addedNodes) scan(n);
        }
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: WATCH });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
      if (typeof matchMedia === 'function') {
        const q = matchMedia('(prefers-reduced-motion: reduce)');
        const again = () => { if (q.matches && clock) { clearInterval(clock); clock = 0; } refresh(); };
        if (q.addEventListener) q.addEventListener('change', again);
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }

  // A drawn widget inside a block is a copy of one in the block's source.
  // Copy the changed attributes back to the source widget at the same index,
  // then redraw the block.
  function syncWidget(host, w) {
    const drawn = [...host.querySelectorAll('[data-tui]')];
    const src = [...SOURCE.get(host).querySelectorAll('[data-tui]')];
    const i = drawn.indexOf(w);
    if (i < 0 || !src[i]) return;
    for (const a of WATCH) {
      if (w.hasAttribute(a)) src[i].setAttribute(a, w.getAttribute(a));
      else src[i].removeAttribute(a);
    }
    render(host, true);
  }

  return {
    WEIGHTS, SPINNERS, layoutBox, layoutTable, layoutBar, busyBar, layoutSpark, spinFrame,
    parseValues, sourceLines, measure, render, set, refresh, boot, width, fit,
  };
});
