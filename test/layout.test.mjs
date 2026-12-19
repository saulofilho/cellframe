// Node tests for the pure box layout: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const Cellframe = createRequire(import.meta.url)('../src/cellframe.js');
const { layoutBox, width } = Cellframe;

const lines = (s) => s.split('\n').map((t) => (t ? [{ t, w: null }] : []));
const text = (rows) => rows.map((r) => r.map((s) => s.t).join(''));
const draw = (s, o) => text(layoutBox(lines(s), o));
const sameWidth = (rows) => new Set(rows.map(width)).size === 1;

test('every weight draws its own corners and all rows match in width', () => {
  const want = { light: '┌┐└┘│', heavy: '┏┓┗┛┃', double: '╔╗╚╝║', round: '╭╮╰╯│' };
  for (const [weight, [tl, tr, bl, br, v]] of Object.entries(want)) {
    const r = draw('one\nthree', { weight });
    assert.ok(sameWidth(r), weight);
    assert.equal(r[0][0], tl); assert.equal(r[0].at(-1), tr);
    assert.equal(r.at(-1)[0], bl); assert.equal(r.at(-1).at(-1), br);
    assert.equal(r[1][0], v);
    assert.equal(r[1], `${v} one   ${v}`);
  }
});

test('fit to content with padding 1', () => {
  assert.deepEqual(draw('ab'), ['┌────┐', '│ ab │', '└────┘']);
  assert.deepEqual(draw('ab', { pad: 0 }), ['┌──┐', '│ab│', '└──┘']);
});

test('title notches: left, center, right', () => {
  assert.equal(draw('xxxxxxxxxxxx', { title: 'T' })[0], '┌─ T ──────────┐');
  assert.equal(draw('xxxxxxxxxxxx', { title: 'T', titleAlign: 'center' })[0], '┌───── T ──────┐');
  assert.equal(draw('xxxxxxxxxxxx', { title: 'T', titleAlign: 'right' })[0], '┌────────── T ─┐');
});

test('title and foot are their own segments (readable), edges are edges', () => {
  const rows = layoutBox(lines('x'), { title: 'STATUS', foot: 'OK' });
  assert.deepEqual(rows[0].map((s) => s.k), ['edge', 'title', 'edge']);
  assert.equal(rows[0][1].t, 'STATUS');
  assert.deepEqual(rows.at(-1).map((s) => s.k), ['edge', 'foot', 'edge']);
});

test('box grows to fit a long title', () => {
  const r = draw('x', { title: 'LONG TITLE' });
  assert.ok(sameWidth(r));
  assert.equal(r[0], '┌─ LONG TITLE ─┐');
});

test('fixed cols cuts title and text with …', () => {
  const r = draw('a line that is too long', { cols: 12, title: 'A VERY LONG TITLE' });
  assert.ok(r.every((row) => width(row) === 12));
  assert.equal(r[0], '┌─ A VER… ─┐');
  assert.equal(r[1], '│ a line … │');
});

test('rules use the right tees per weight', () => {
  const d = draw('a\n---\nb\n===\nc', { weight: 'double' });
  assert.equal(d[2], '╟───╢');
  assert.equal(d[4], '╠═══╣');
  assert.ok(sameWidth(d));
  assert.equal(draw('a\n---\nb', { weight: 'heavy' })[2], '┠───┨');
  assert.equal(draw('a\n===\nb', { weight: 'heavy' })[2], '┣━━━┫');
  assert.equal(draw('a\n---\nb', { weight: 'round' })[2], '├───┤');
});

test('min rows pads with empty lines', () => {
  const r = draw('a', { rows: 3 });
  assert.equal(r.length, 5);
  assert.equal(r[3], '│   │');
});

test('inline runs keep their wrapper and count in cells', () => {
  const wrap = { tag: 'span' };
  const rows = layoutBox([[{ t: 'CPU: ', w: null }, { t: '486', w: wrap }]], {});
  const seg = rows[1].find((s) => s.w === wrap);
  assert.equal(seg.t, '486');
  assert.ok(sameWidth(text(rows)));
});
