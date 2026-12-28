'use strict';
const $ = (id) => document.getElementById(id);
let zh = navigator.language.toLowerCase().startsWith('zh');
const tr = (en, cn) => (zh ? cn : en);
const strings = {
  title: ['Scientific figure checker', '科研图片投稿前检查'],
  subtitle: [
    'Check print resolution and preview color vision differences.',
    '按最终排版尺寸检查分辨率，预览不同色觉下的配色效果。',
  ],
  help: ['Guide', '使用指南'],
  drop: ['Drop figures here', '将图片拖到这里'],
  limit: ['50 MB each', '每张 ≤ 50 MB'],
  pick: ['Choose files', '选择图片'],
  demo: ['Try examples', '试用示例'],
  privacy: ['Files stay on your device', '仅在本地处理，图片不会上传'],
  settings: ['Print settings', '排版设置'],
  reset: ['Reset', '重置'],
  width: ['Print width (mm)', '排版宽度 (mm)'],
  ppi: ['Target resolution (PPI)', '目标分辨率 (PPI)'],
  results: ['Results', '检查结果'],
  clear: ['Clear all', '全部清空'],
  export: ['Export CSV', '导出 CSV'],
  foot: ['Only the resolution threshold is scored.', '通过状态仅表示达到分辨率要求。'],
  feedback: ['Report an issue ↗', '反馈问题 ↗'],
  remove: ['Remove', '移除'],
  close: ['Close', '关闭'],
  minimum: ['Minimum pixel width', '最少需要的像素宽度'],
  invalid: ['Enter 1–2000 mm and 1–9600 PPI (integer).', '宽度限 1–2000 mm，PPI 限 1–9600 的整数。'],
  example: ['Example report', '示例报告'],
  ok: ['Pass', '达标'],
  low: ['Low PPI', '分辨率不足'],
  max: ['Max. width at target PPI', '达标最大宽度'],
  size: ['Print size', '排版尺寸'],
  view: ['Color preview', '色觉预览'],
  original: ['Original', '原图'],
  gray: ['Grayscale', '灰度'],
  protan: ['Protanopia', '红色盲模拟'],
  deutan: ['Deuteranopia', '绿色盲模拟'],
  tiff: [
    'TIFF · First image dimensions only. Preview and file integrity checks unavailable.',
    'TIFF 仅读取首幅图的尺寸，不提供预览或文件完整性检查。',
  ],
  hint: [
    'If series look alike, try distinct markers or line styles.',
    '若不同数据系列难以分辨，建议增加不同的点形或线型。',
  ],
  pass: [
    'Meets your resolution target. Check text legibility and the journal’s other requirements separately.',
    '已达到设定的分辨率。请另行核对文字可读性和期刊的其他要求。',
  ],
};
const t = (key) => tr(...strings[key]);
const settings = [
  ['width', [85, 120, 180], 'mm'],
  ['ppi', [300, 600, 1200], 'PPI'],
];
let items = [],
  examples = true,
  busy = false,
  sequence = 0;
const errors = [];
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';

function wave() {
  const ctx = $('wave').getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 1080, 0);
  gradient.addColorStop(0, '#6094ff00');
  gradient.addColorStop(0.42, '#5089ff90');
  gradient.addColorStop(0.77, '#2363f5d0');
  gradient.addColorStop(1, '#92b6ff00');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.35;
  for (let j = 0; j < 37; j++) {
    ctx.beginPath();
    for (let x = 0; x <= 1080; x += 3) {
      const y =
        200 +
        j * 2.2 -
        88 * Math.exp(-(((x - 370 - j * 6) / 132) ** 2)) -
        (159 - j * 1.05) * Math.exp(-(((x - 794 + j * 1.6) / 106) ** 2)) +
        25 * Math.sin(x / 83 + j * 0.08);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#6397ec';
  for (const [x, y] of [
    [389, 76],
    [927, 100],
    [626, 285],
    [244, 240],
  ]) {
    ctx.fillRect(x - 7, y, 16, 2);
    ctx.fillRect(x, y - 7, 2, 16);
  }
}

// Draw original, synthetic data at native resolution, then retain a small preview.
async function exampleFile(scatter) {
  const c = document.createElement('canvas');
  c.width = scatter ? 780 : 1560;
  c.height = scatter ? 420 : 840;
  const g = c.getContext('2d');
  g.scale(c.width / 780, c.width / 780);
  g.fillStyle = 'white';
  g.fillRect(0, 0, 780, 420);
  g.font = '20px Arial';
  g.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    g.fillStyle = '#485677';
    g.fillText(i * 20, 66, 360 - 56 * i);
    g.fillStyle = '#dbe3f0';
    g.fillRect(83, 352 - 56 * i, 660, 1);
  }
  g.textAlign = 'center';
  for (let i = 0; i < 7; i++) {
    g.fillStyle = '#485677';
    g.fillText(i * 10, 84 + 108 * i, 381);
  }
  g.fillText('Time (s)', 408, 410);
  g.save();
  g.translate(24, 212);
  g.rotate(-Math.PI / 2);
  g.fillText('Signal (a.u.)', 0, 0);
  g.restore();
  ['#185adf', '#11a68e', '#ed793d'].forEach((color, i) => {
    g.fillStyle = g.strokeStyle = color;
    g.fillRect(149 + 180 * i, 26, 28, 6);
    g.fillStyle = '#213253';
    g.fillText('Series ' + 'ABC'[i], 228 + 180 * i, 36);
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 0; x <= 648; x += scatter ? 6 : 1) {
      const y =
        336 - (90 + 74 * i) * Math.exp(-(((x - 145 - i * 166) / 95) ** 2)) - 14 * Math.cos(x / 65 + i);
      if (scatter) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(84 + x, y + 17 * Math.sin(92 * x + i) + 13 * Math.cos(x), 4.6, 0, 7);
        g.fill();
      } else g.lineTo(84 + x, y);
    }
    if (!scatter) g.stroke();
  });
  const blob = await new Promise((resolve) => c.toBlob(resolve));
  return new File([blob], scatter ? 'Fig_2_scatter.png' : 'Fig_1_signal.png');
}

async function inspect(file) {
  if (file.size > 50000000) throw new Error('big');
  const format = formatOf(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  const base = {
    name: file.name,
    bytes: file.size,
    format,
    id: ++sequence,
    mode: 'original',
    open: false,
  };
  if (format === 'TIFF') {
    const [w, h] = tiffSize(await file.arrayBuffer());
    return { ...base, w, h };
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const { width: w, height: h } = bitmap;
    const c = document.createElement('canvas'),
      scale = Math.min(1, 1024 / w, 660 / h);
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
    return { ...base, w, h, src: c.toDataURL() };
  } finally {
    bitmap.close();
  }
}

function drawFields() {
  $('fields').innerHTML = settings
    .map(
      ([id, options, unit]) =>
        '<div><label for="' +
        id +
        '" data-t="' +
        id +
        '"></label><div class="choices">' +
        options.map((n) => '<button data-value="' + n + '">' + n + '</button>').join('') +
        '<div class="input"><input required type="number" id="' +
        id +
        '" value="' +
        options[0] +
        '" min="1" ' +
        (id === 'width' ? 'step="any" max="2000"' : 'step="1" max="9600"') +
        '>' +
        unit +
        '</div></div></div>',
    )
    .join('');
  for (const [id] of settings) {
    const field = $(id);
    field.oninput = render;
    field.parentNode.parentNode.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          field.value = b.dataset.value;
          render();
        }),
    );
  }
}

function translate() {
  document.documentElement.lang = zh ? 'zh' : 'en';
  document.title = 'FigureCheck · ' + t('title');
  document.querySelectorAll('[data-t]').forEach((n) => (n.textContent = t(n.dataset.t)));
  $('lang').textContent = tr('中文', 'English');
  $('close').ariaLabel = t('close');
  $('instructions').innerHTML = [
    [
      tr('1. Choose the final width', '1. 选择排版宽度'),
      tr(
        'Use the printed width of the entire image. Presets are examples. Enter exact values from your journal in the last box.',
        '填写整幅图印刷时的宽度。预设值仅供参考，可在每行最后一个输入框填写期刊要求。',
      ),
    ],
    [
      tr('2. Check the pixel count', '2. 核对像素数量'),
      tr(
        'Effective PPI = pixel width × 25.4 / width in mm. Changing a DPI tag adds no detail. This check cannot detect blurry images or earlier upscaling.',
        '有效 PPI = 像素宽度 × 25.4 ÷ 排版宽度（毫米）。修改 DPI 标签不会增加细节。工具无法判断原图是否模糊或经过插值放大。',
      ),
    ],
    [
      tr('3. Review colors', '3. 核对配色'),
      tr(
        'The Machado et al. (2009) simulations approximate color vision on a scaled preview. Always inspect the original too. TIFF is dimensions only.',
        '色觉模拟基于 Machado 等人（2009）的模型，仅供预览，请同时检查原图。TIFF 仅检查尺寸。',
      ),
    ],
    [
      tr('Privacy and limits', '隐私与限制'),
      tr(
        'Up to 20 images. Only the selected files are checked, locally. Reports include filenames. Reload to discard results.',
        '最多 20 张图片，仅在本地检查所选文件。报告包含文件名，刷新页面即清除结果。',
      ),
    ],
  ]
    .map(([a, b]) => '<p><b>' + a + '</b>' + b + '</p>')
    .join('');
  render();
}
function values() {
  return [$('width').valueAsNumber, $('ppi').valueAsNumber];
}
function valid() {
  return settings.every(([id]) => $(id).validity.valid);
}
function explain(a) {
  if (a.pass) return t('pass');
  if (a.max < 1)
    return tr(
      'Export the original at least ' + a.need + ' px wide.',
      '请从原始文件重新导出至少 ' + a.need + ' px 宽的图片。',
    );
  return tr(
    'Export at least ' +
      a.need +
      ' px wide from the original source, or reduce print width to ' +
      safeWidth(a.max) +
      ' mm or less.',
    '请从原始文件重新导出至少 ' +
      a.need +
      ' px 宽的图片，或将排版宽度缩小至 ' +
      safeWidth(a.max) +
      ' mm 以内。',
  );
}
function safeWidth(max) {
  return Math.floor(max * 100 + 1e-9) / 100;
}
function prettySize(bytes) {
  return bytes < 1000000 ? Math.ceil(bytes / 1000) + ' KB' : (bytes / 1000000).toFixed(1) + ' MB';
}
function displayPpi(a, target) {
  return !a.pass && Math.round(a.ppi * 10) / 10 >= target ? '＜' + target : Number(a.ppi.toFixed(1));
}

function result(item) {
  const { w, h, format, bytes, id, src, open, mode } = item;
  const [width, target] = values();
  const a = valid() ? assess(w, width, target) : null;
  const card = document.createElement('article');
  card.className = 'panel';
  const details = 'detail-' + id;
  card.innerHTML =
    '<div class="file"><button class="info" aria-expanded="' +
    open +
    '" aria-controls="' +
    details +
    '">' +
    (src ? '<img alt="">' : '<span class="placeholder">TIFF</span>') +
    '<span class="name"><b></b><span class="meta">' +
    format +
    ' · ' +
    w +
    ' × ' +
    h +
    ' px · ' +
    prettySize(bytes) +
    '</span></span>' +
    (a
      ? '<strong class="ppi">' +
        displayPpi(a, target) +
        ' PPI</strong><span class="badge ' +
        (a.pass ? '' : 'bad') +
        '">' +
        (a.pass ? '✓ ' + t('ok') : '! ' + t('low')) +
        '</span>'
      : '') +
    '<span class="arrow" aria-hidden="true">›</span></button><button class="remove">' +
    icon('cross') +
    '</button></div>' +
    '<div id="' +
    details +
    '"' +
    (open ? ' class="detail"' : ' hidden') +
    '></div>';
  card.querySelector('.name b').textContent = item.name;
  card.querySelector('.info').onclick = () => {
    item.open = !item.open;
    const replacement = result(item);
    card.replaceWith(replacement);
    replacement.querySelector('.info').focus({ preventScroll: true });
  };
  const remove = card.querySelector('.remove');
  remove.ariaLabel = t('remove') + ' ' + item.name;
  remove.onclick = () => {
    items = items.filter((i) => i !== item);
    render();
  };
  if (src) card.querySelector('img').src = src;
  if (!open) return card;
  const detail = card.lastElementChild;
  detail.innerHTML =
    '<div class="preview">' +
    (src
      ? '<div class="row"><label for="mode-' +
        id +
        '">' +
        t('view') +
        '</label><select id="mode-' +
        id +
        '">' +
        ['original', 'gray', 'protan', 'deutan']
          .map((v) => '<option value="' + v + '">' + t(v) + '</option>')
          .join('') +
        '</select></div><div class="frame"><img></div><p class="note">' +
        t('hint') +
        '</p>'
      : '<p class="note">' + t('tiff') + '</p>') +
    '</div>';
  if (src) {
    const img = detail.querySelector('img'),
      select = detail.querySelector('select');
    img.src = src;
    img.alt = item.name;
    img.className = select.value = mode;
    select.onchange = () => {
      item.mode = img.className = select.value;
    };
  }
  if (a) {
    const rows = [
      [t('size'), width + ' × ' + Number(((width * h) / w).toFixed(2)) + ' mm'],
      [t('minimum'), a.need + ' px'],
      [t('max'), safeWidth(a.max) + ' mm'],
    ];
    detail.insertAdjacentHTML(
      'beforeend',
      '<div><dl>' +
        rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
        '</dl><p class="tip ' +
        (a.pass ? '' : 'warn') +
        '">' +
        explain(a) +
        '</p></div>',
    );
  }
  return card;
}

function render() {
  const [width, target] = values();
  for (const [id] of settings) {
    const field = $(id);
    for (const btn of field.closest('.choices').querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', Number(btn.dataset.value) === field.valueAsNumber);
      btn.ariaLabel = t(id) + ' ' + btn.dataset.value;
    }
  }
  $('minimum').innerHTML = valid()
    ? '<span>' + t('minimum') + '</span><b>' + assess(1, width, target).need + ' px</b>'
    : t('invalid');
  $('results').hidden = !items.length;
  $('results').querySelector('h2 span').textContent = t(examples ? 'example' : 'results');
  $('count').textContent = items.length;
  $('list').replaceChildren(...items.map(result));
  $('demo').disabled = busy;
  $('pick').disabled = busy;
  $('clear').disabled = busy;
  $('csv').disabled = busy || !valid() || !items.length;
  $('notice').textContent = busy
    ? tr('Reading images…', '正在读取图片…')
    : errors
        .map(({ name, code }) => {
          const messages = {
            big: tr('Over 50 MB', '超过 50 MB'),
            limit: tr('Limit of 20 images. Extra files skipped.', '最多 20 张，超出部分已跳过。'),
            format: tr('Unsupported format', '暂不支持该格式'),
            bad: tr('Cannot read this image', '无法读取图片'),
          };
          return (
            (name ? name + ' · ' : '') + (Object.hasOwn(messages, code) ? messages[code] : messages.bad)
          );
        })
        .join(' / ');
}

async function load(files, demo = false) {
  if (busy || (!demo && !files.length)) return;
  busy = true;
  errors.length = 0;
  if (examples) items = [];
  examples = demo;
  render();
  try {
    if (demo) files = [await exampleFile(false), await exampleFile(true)];
    const room = 20 - items.length;
    if (files.length > room) errors.push({ code: 'limit' });
    const added = [];
    for (const file of files.slice(0, room)) {
      try {
        added.push(await inspect(file));
      } catch (e) {
        errors.push({ name: file.name, code: e.message });
      }
    }
    if (added.length) {
      added[0].open = true;
      items = [...added, ...items];
    }
  } catch {
    errors.push({ code: 'bad' });
  } finally {
    busy = false;
    render();
  }
}

function download() {
  if (!valid() || !items.length) return;
  const [width, target] = values();
  const rows = [
    [
      'File',
      'Format',
      'Bytes',
      'Width_px',
      'Height_px',
      'Print_width_mm',
      'Print_height_mm',
      'Target_PPI',
      'Effective_PPI',
      'Min_width_px',
      'Max_width_mm',
      'Resolution_pass',
      'Scope',
      'Example',
    ],
  ];
  for (const item of items) {
    const a = assess(item.w, width, target);
    rows.push([
      item.name,
      item.format,
      item.bytes,
      item.w,
      item.h,
      width,
      ((width * item.h) / item.w).toFixed(3),
      target,
      a.ppi.toFixed(4),
      a.need,
      safeWidth(a.max),
      a.pass,
      item.src ? 'Browser decoded' : 'First TIFF IFD only',
      examples,
    ]);
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csvText(rows)], { type: 'text/csv;charset=utf-8' }));
  link.download = 'FigureCheck' + (examples ? '-example' : '') + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

$('reset').onclick = () => {
  drawFields();
  translate();
};
$('clear').onclick = () => {
  items = [];
  errors.length = 0;
  render();
};
$('csv').onclick = download;
$('lang').onclick = () => {
  zh = !zh;
  translate();
};
$('help').onclick = () => $('guide').showModal();
$('close').onclick = () => $('guide').close();
$('drop').onclick = (e) => {
  if (!busy && !e.target.closest('#demo,input')) $('files').click();
};
$('files').onchange = (e) => {
  load([...e.target.files]);
  e.target.value = '';
};
$('demo').onclick = async () => {
  if (
    !examples &&
    items.length &&
    !confirm(tr('Replace current results with examples?', '用示例替换当前检查结果？'))
  )
    return;
  await load([], true);
  $('results').scrollIntoView({ block: 'start' });
};
for (const event of ['dragover', 'drop']) window.addEventListener(event, (e) => e.preventDefault());
$('drop').ondragover = () => $('drop').classList.add('over');
$('drop').ondragleave = () => $('drop').classList.remove('over');
$('drop').ondrop = (e) => {
  $('drop').classList.remove('over');
  load([...e.dataTransfer.files]);
};
wave();
drawFields();
translate();
load([], true);
