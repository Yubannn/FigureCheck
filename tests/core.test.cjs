const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assess, formatOf, tiffSize, csvText } = require('../core.js');

test('exactly one inch at 300 PPI', () => {
  const result = assess(300, 25.4, 300);
  assert.equal(result.need, 300);
  assert.equal(result.ppi, 300);
  assert.equal(result.pass, true);
});

test('fractional requirements round up', () => {
  assert.equal(assess(1003, 85, 300).pass, false);
  assert.equal(assess(1004, 85, 300).pass, true);
  assert.equal(assess(1004, 85, 300).need, 1004);
  assert.equal(assess(1560, 180, 300).pass, false);
  assert.equal(assess(1560, 85, 300).max, 132.08);
});

test('a displayed rounded value never decides a pass', () => {
  const a = assess(3000, 254.01, 300);
  assert.equal(a.ppi.toFixed(1), '300.0');
  assert.equal(a.pass, false);
});
test('invalid dimensions are rejected', () => {
  for (const args of [
    [0, 85, 300],
    [100, NaN, 300],
    [100, 10, 1.2],
    [5, 0, 0],
    [10, 2001, 300],
  ]) {
    assert.throws(() => assess(...args), RangeError);
  }
});
test('identify formats by signature, reject arbitrary files', () => {
  assert.equal(formatOf([137, 80, 78, 71, 13, 10, 26, 10]), 'PNG');
  assert.equal(formatOf([255, 216, 255]), 'JPEG');
  assert.equal(formatOf([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]), 'WebP');
  assert.throws(() => formatOf([1, 2, 3]));
});

function tiff(le, orientation) {
  const buf = new ArrayBuffer(50);
  const view = new DataView(buf);
  const short = (i, n) => view.setUint16(i, n, le),
    long = (i, n) => view.setUint32(i, n, le);
  short(0, le ? 0x4949 : 0x4d4d);
  short(2, 42);
  long(4, 8);
  short(8, 3);
  [
    [256, 4, 1080],
    [257, 3, 720],
    [274, 3, orientation],
  ].forEach(([tag, type, value], k) => {
    const i = 10 + 12 * k;
    short(i, tag);
    short(i + 2, type);
    long(i + 4, 1);
    (type === 3 ? short : long)(i + 8, value);
  });
  return buf;
}
test('classic TIFF supports both byte orders and orientation', () => {
  for (const le of [true, false]) {
    assert.equal(formatOf(new Uint8Array(tiff(le, 1))), 'TIFF');
    assert.deepEqual(tiffSize(tiff(le, 1)), [1080, 720]);
    assert.deepEqual(tiffSize(tiff(le, 6)), [720, 1080]);
  }
});
test('invalid TIFF directories do not pass', () => {
  assert.throws(() => tiffSize(tiff(true, 1).slice(0, 46)));
  assert.throws(() => tiffSize(tiff(true, 0)));
});
test('spreadsheet export handles formulas, quotes, commas and Chinese', () => {
  const csv = csvText([['图,1".png', ' =2+3', '@file', '\t-1', '+SUM()']]);
  assert.equal(csv.slice(1), `"图,1"".png","' =2+3","'@file","' -1","'+SUM()"`);
});
