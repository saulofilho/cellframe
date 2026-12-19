// Node tests for the Phase 2 layouts: table, bar, busy bar, spark, spin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../src/cellframe.js');
const { layoutTable, layoutBar, busyBar, layoutSpark, spinFrame, parseValues, width } = C;

const lines = (s) => s.split('\n').map((t) => (t ? [{ t, w: null }] : []));
const text = (rows) => rows.map((r) => r.map((s) => s.t).join(''));
const table = (s, o) => text(layoutTable(lines(s), o).rows);
const sameWidth = (rows) => new Set(rows.map(width)).size === 1;

test('table: columns, header rule, joins', () => {
  assert.deepEqual(table('NAME | SIZE\nCALC.EXE | 12K\nPAINT.EXE | 140K'), [
    '┌───────────┬──────┐',
    '│ NAME      │ SIZE │',
    '├───────────┼──────┤',
    '│ CALC.EXE  │ 12K  │',
    '│ PAINT.EXE │ 140K │',
    '└───────────┴──────┘',
  ]);
});

test('table: per-column alignment', () => {
  const r = table('A | B | C\nxxxx | yyyy | zzzz\n1 | 2 | 3', { align: 'l r c', header: false });
  assert.equal(r[1], '│ A    │    B │  C   │');
  assert.equal(r[3], '│ 1    │    2 │  3   │');
});

test('table: every weight uses its own tees and crosses', () => {
  const want = { light: '┬┼┴', heavy: '┳╋┻', double: '╦╬╩', round: '┬┼┴' };
  for (const [weight, [t, x, b]] of Object.entries(want)) {
    const r = table('a | b\nc | d', { weight });
    assert.ok(sameWidth(r), weight);
    assert.ok(r[0].includes(t) && r[2].includes(x) && r.at(-1).includes(b), weight);
  }
});

test('table: --- is a light rule across columns, === one in the own weight', () => {
  const r = table('a | b\nc | d\n---\ne | f\n===\ng | h', { weight: 'double' });
  assert.ok(sameWidth(r));
  assert.ok(r.includes('╟───╫───╢'));
  assert.equal(r.filter((x) => x === '╠═══╬═══╣').length, 2); // header rule + ===
});

test('table: fixed width grows the last column or shrinks the widest', () => {
  const wide = table('a | b', { cols: 16, header: false });
  assert.ok(wide.every((x) => width(x) === 16));
  const narrow = table('a long cell | b', { cols: 12, header: false });
  assert.ok(narrow.every((x) => width(x) === 12));
  assert.match(narrow[1], /…/);
});

test('table: title notched into the top edge over the tees', () => {
  const r = table('aaaaaaaa | bbbbbbbb\nc | d', { title: 'FILES' });
  assert.ok(sameWidth(r));
  assert.ok(r[0].startsWith('┌─ FILES ─'));
});

test('table: header rows flag their cells', () => {
  const { rows } = layoutTable(lines('H1 | H2\na | b'));
  assert.ok(rows[1].filter((s) => s.k === 'text').every((s) => s.head));
  assert.ok(rows[3].filter((s) => s.k === 'text').every((s) => !s.head));
});

test('bar: whole cells by default, eighths with fine', () => {
  assert.equal(layoutBar({ value: 0.5, cols: 10 }), '█████░░░░░');
  assert.equal(layoutBar({ value: 0, cols: 4 }), '░░░░');
  assert.equal(layoutBar({ value: 2, max: 1, cols: 4 }), '████');
  assert.equal(layoutBar({ value: 0.55, cols: 10, fine: true }), '█████▌░░░░');
  assert.equal(layoutBar({ value: 44, max: 100, cols: 10, fine: true }), '████▍░░░░░');
  for (let v = 0; v <= 1; v += 0.01) assert.equal(width(layoutBar({ value: v, cols: 13, fine: true })), 13);
});

test('busy bar: steps one cell per frame, bounces, stands still with no frame', () => {
  const at = (frame) => busyBar({ cols: 6, size: 2, frame });
  assert.equal(at(0), '██░░░░');
  assert.equal(at(1), '░██░░░');
  assert.equal(at(4), '░░░░██');
  assert.equal(at(5), '░░░██░');
  assert.equal(at(8), '██░░░░');
  assert.equal(busyBar({ cols: 6, size: 2, frame: null }), '░░██░░');
  for (let f = 0; f < 30; f++) assert.equal(width(at(f)), 6);
});

test('spark: scales to min/max, keeps the last cols values', () => {
  assert.equal(layoutSpark([0, 7]), '▁█');
  assert.equal(layoutSpark([1, 2, 3, 4, 5, 6, 7, 8]), '▁▂▃▄▅▆▇█');
  assert.equal(layoutSpark([5, 5, 5]), '▄▄▄');
  assert.equal(layoutSpark([0, 1, 2, 3], { cols: 2 }), '▁█'); // scaled to the values shown
  assert.equal(layoutSpark([5], { min: 0, max: 10 }).length, 1);
  assert.deepEqual(parseValues('1, 2.5 -3 .5 1e2'), [1, 2.5, -3, 0.5, 100]);
});

test('spin: frames cycle, null frame is the first', () => {
  assert.equal(spinFrame('line', 0), '|');
  assert.equal(spinFrame('line', 5), '/');
  assert.equal(spinFrame('braille', null), '⠋');
  assert.equal(spinFrame('ab', 3), 'b');
});
