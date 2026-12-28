'use strict';

// Widths are in millimetres. Compare pixel counts so rounding never flips a pass.
function assess(px, width, target) {
  if (
    !Number.isSafeInteger(px) ||
    px <= 0 ||
    !Number.isFinite(width) ||
    width < 1 ||
    width > 2000 ||
    !Number.isInteger(target) ||
    target < 1 ||
    target > 9600
  ) {
    throw new RangeError('Invalid dimensions or PPI');
  }
  const need = Math.ceil((width * target) / 25.4 - 1e-9);
  return { need, ppi: (px * 25.4) / width, max: (px * 25.4) / target, pass: px >= need };
}

function formatOf(bytes) {
  const starts = (...prefix) => prefix.every((v, i) => bytes[i] === v);
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return 'PNG';
  if (starts(255, 216, 255)) return 'JPEG';
  if (starts(73, 73, 42, 0) || starts(77, 77, 0, 42)) return 'TIFF';
  if (starts(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'WebP';
  throw new Error('format');
}

// Classic TIFF, first image only. No decompression or traversal of other IFDs.
function tiffSize(buffer) {
  const view = new DataView(buffer);
  const le = view.getUint8(0) === 73;
  const short = (i) => view.getUint16(i, le);
  const long = (i) => view.getUint32(i, le);
  const offset = long(4);
  const count = short(offset);
  if (offset < 8 || offset + count * 12 + 6 > buffer.byteLength) throw new Error('tiff');
  const tags = new Map();
  for (let n = 0; n < count; n++) {
    const i = offset + 2 + n * 12;
    const type = short(i + 2);
    if (long(i + 4) === 1 && (type === 3 || type === 4))
      tags.set(short(i), type === 3 ? short(i + 8) : long(i + 8));
  }
  const w = tags.get(256),
    h = tags.get(257),
    orientation = tags.get(274) ?? 1;
  if (!w || !h || orientation < 1 || orientation > 8) throw new Error('tiff');
  return orientation >= 5 ? [h, w] : [w, h];
}

function csvText(rows) {
  function quote(value) {
    let text = String(value).replace(/[\r\n\t]/g, ' ');
    if (/^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return '\uFEFF' + rows.map((row) => row.map(quote).join(',')).join('\r\n');
}
if (typeof module !== 'undefined') module.exports = { assess, formatOf, tiffSize, csvText };
