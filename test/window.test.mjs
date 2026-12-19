// Node tests for Phase 4: the window layout and the exploding-window frames.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../src/cellframe.js');
const { layoutWindow, burstFrame, width } = C;

const lines = (s) => s.split('\n').map((t) => (t ? [{ t, w: null }] : []));
const text = (rows) => rows.map((r) => r.map((s) => s.t).join(''));
const sameWidth = (rows) => new Set(rows.map(width)).size === 1;

test('window: double by default, title centred', () => {
  const r = text(layoutWindow(lines('Hello, world.'), { title: 'ABOUT' }));
  assert.ok(sameWidth(r));
  assert.deepEqual(r, ['╔════ ABOUT ════╗', '║ Hello, world. ║', '╚═══════════════╝']);
});

test('window: close glyph cut into the top edge at the left, title still centred', () => {
  const rows = layoutWindow(lines('A message.'), { title: 'ALERT', close: true });
  const r = text(rows);
  assert.ok(sameWidth(r));
  assert.ok(r[0].startsWith('╔═[■]═'));
  assert.deepEqual(rows[0].map((s) => s.k), ['edge', 'close', 'edge', 'title', 'edge']);
  // centred: the title starts as far from the left corner as it ends from the right
  const left = r[0].indexOf(' ALERT ');
  const right = width(r[0]) - (left + ' ALERT '.length);
  assert.ok(Math.abs(left - right) <= 1, r[0]);
});

test('window: the close glyph makes room for itself', () => {
  const r = text(layoutWindow(lines('x'), { close: true }));
  assert.ok(sameWidth(r));
  assert.ok(r[0].startsWith('╔═[■]═'), r[0]);
});

test('window: no room for the close glyph in a fixed narrow window → plain edge', () => {
  const r = text(layoutWindow(lines('x'), { close: true, cols: 5 }));
  assert.equal(r[0], '╔═══╗');
});

test('burst: frames grow in whole cells, linearly, centred, ending at full size', () => {
  const W = 30, H = 9, n = 6;
  let prev = { w: 0, h: 0 };
  for (let k = 1; k <= n; k++) {
    const f = burstFrame(W, H, k, n, 'double');
    assert.ok(Number.isInteger(f.x) && Number.isInteger(f.y));
    assert.ok(f.w >= prev.w && f.h >= prev.h, `k=${k} grows`);
    assert.equal(f.x, Math.floor((W - f.w) / 2));
    assert.equal(f.y, Math.floor((H - f.h) / 2));
    assert.equal(f.rows.length, f.h);
    assert.ok(f.rows.every((row) => width(row) === f.w));
    prev = f;
  }
  const last = burstFrame(W, H, n, n);
  assert.deepEqual([last.x, last.y, last.w, last.h], [0, 0, W, H]);
  // linear: equal steps of width (±1 for rounding), no easing
  const ws = [1, 2, 3, 4, 5].map((k) => burstFrame(W, H, k, n).w);
  const steps = ws.slice(1).map((w, i) => w - ws[i]);
  assert.ok(Math.max(...steps) - Math.min(...steps) <= 1, steps.join(','));
});

test('burst: the frame is an empty box in the window weight', () => {
  const f = burstFrame(10, 5, 3, 6, 'heavy');
  assert.equal(f.rows[0][0], '┏');
  assert.equal(f.rows.at(-1).at(-1), '┛');
  assert.match(f.rows[1], /^┃ +┃$/);
});

test('burst: never smaller than 2×2', () => {
  const f = burstFrame(40, 12, 0, 6);
  assert.deepEqual([f.w, f.h], [2, 2]);
  assert.equal(f.rows.join('|'), '╔╗|╚╝');
});
