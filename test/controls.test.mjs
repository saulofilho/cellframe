// Node tests for the Phase 3 pure parts: button, check/radio marks, fields,
// and button rows placed in a box with ::right / ::center.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../src/cellframe.js');
const { buttonText, keyIndex, markText, fieldText, layoutBox, width } = C;

const text = (rows) => rows.map((r) => r.map((s) => s.t).join(''));

test('button is the label in brackets, two cells each side', () => {
  assert.equal(buttonText('OK'), '[ OK ]');
  assert.equal(width(buttonText('Cancel')), 10);
});

test('key letter: first match, case-insensitive, -1 when absent', () => {
  assert.equal(keyIndex('Cancel', 'c'), 0);
  assert.equal(keyIndex('Accuse', 'U'), 3);
  assert.equal(keyIndex('OK', 'x'), -1);
  assert.equal(keyIndex('OK', undefined), -1);
});

test('marks are three cells', () => {
  assert.equal(markText('check', true), '[x]');
  assert.equal(markText('check', false), '[ ]');
  assert.equal(markText('check', false, true), '[-]');
  assert.equal(markText('radio', true), '(•)');
  assert.equal(markText('radio', false), '( )');
});

test('a field is its cells plus two brackets', () => {
  assert.equal(fieldText(4), '[    ]');
  assert.equal(width(fieldText(12)), 14);
});

// a widget run stands in for a control: it counts as its text, never cut
const btn = (label) => ({ t: buttonText(label), w: { label }, widget: true, live: true });

test('::right and ::center place a row of buttons in whole cells', () => {
  const lines = [
    [{ t: 'Save changes to REPORT.TXT?', w: null }],
    [{ t: '::right ', w: null }, btn('Yes'), { t: ' ', w: null }, btn('No')],
    [{ t: '::center ', w: null }, btn('OK')],
  ];
  const r = text(layoutBox(lines));
  assert.equal(new Set(r.map(width)).size, 1);
  // inner 29 = text 27 + pad 2; buttons 14 cells → 13 free
  const lead = (row) => row.slice(1).match(/^ */)[0].length; // includes the pad cell
  assert.equal(lead(r[2]), 1 + 13);
  assert.ok(r[2].endsWith('[ Yes ] [ No ] │'));
  assert.equal(lead(r[3]), 1 + 10); // 21 free → 10 left, 11 right
  assert.ok(r[3].endsWith('[ OK ]' + ' '.repeat(11 + 1) + '│'));
});

test('a line with only the marker is blank, and the marker is not drawn', () => {
  const r = text(layoutBox([[{ t: 'abc', w: null }], [{ t: '::center', w: null }]]));
  assert.equal(r[2], '│     │');
});

test('controls in a box are kept whole when the box is too narrow', () => {
  const lines = [[{ t: 'x ', w: null }, btn('Cancel')]];
  const r = text(layoutBox(lines, { cols: 10 }));
  assert.ok(r.every((x) => width(x) === 10));
  assert.ok(!r[1].includes('['));
});
