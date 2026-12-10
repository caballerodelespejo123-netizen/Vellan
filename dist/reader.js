import { createLibrary } from './library.js';
import { decodeNotePackage, digest, encodeNotePackage, hex, isNotePackage, mergeNotePackage, newAnnotationId, packageDownloadName } from './note-package.js';
import { exportAnnotatedPdf, paintTextPage } from './pdf-export.js';

const $ = (id) => document.getElementById(id);
const icons = {
  file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 14h8m-8 3h5"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  shield: '<path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v2"/>',
  layers: '<rect x="4" y="3" width="13" height="16" rx="2"/><path d="M8 22h11a2 2 0 0 0 2-2V8M8 8h5m-5 4h5"/>',
  library: '<path d="M3 20h18M5 17V5h4v12H5Zm4 0V4h4v13H9Zm4 0 3-12 4 1-3 11"/>',
  cursor: '<path d="m5 3 14 9-7 1.5L9 20 5 3Z"/>',
  pen: '<path d="m15 5 4 4m-9 9-6 2 2-6L17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L10 18Z"/>',
  marker: '<path d="m16 3 5 5-9 9-5 1-1-1 1-5 9-9ZM5 16l3 3-2 2H3l2-5m7-9 5 5M9 21h12"/>',
  eraser: '<path d="m13 4 7 7a2 2 0 0 1 0 3l-5 5H9l-5-5a2 2 0 0 1 0-3l6-7a2 2 0 0 1 3 0ZM8 9l8 8m-1 2h6"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  message: '<path d="M20 5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v16l5-4h9a2 2 0 0 0 2-2Z"/><path d="M8 8h8m-8 4h5"/>',
  undo: '<path d="M8 7 4 11l4 4m-4-4h10a5 5 0 1 1 0 10"/>',
  redo: '<path d="m16 7 4 4-4 4m4-4H10a5 5 0 1 0 0 10"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  toolbar: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 7.5h.01M10 7.5h.01"/>',
  grip: '<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="2.8"/>',
  expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  collapse: '<path d="M3 9h6V3m12 6h-6V3M9 21v-6H3m12 6v-6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });

const paper = { width: 794, height: 1123 };
const demo = { id: 'demo-v1', kind: 'demo', title: '阅读随笔', label: '示例', count: 2 };
const chapters = [
  {
    heading: '阅读是一场<br>缓慢的对话',
    subtitle: '在文字之外，给自己的想法留一点位置。',
    section: '把思考留在纸边',
    body: '阅读不总是为了更快地抵达结尾。遇到一句值得停留的话，可以划下一道线，在旁边记下此刻想到的事。<mark>留白是阅读的一部分</mark>，也是下一次翻开这页时，接续思考的地方。',
    second: '一条线可以标出重点，一句短评可以留下问题。等到重新阅读，字句还是原来的字句，页边的想法却会提醒你，当时是怎样理解它的。',
    quote: '比起记住每一句话，记下为什么停下来更有用。',
  },
  {
    heading: '重读时，<br>与旧笔记相遇',
    subtitle: '同一页文字，也可以有不同的读法。',
    section: '在原来的位置继续',
    body: '翻到做过批注的页面，先重读那一段，再看看当时写在页边的话。新的经验会让同一句话有不同的重量。',
    second: '试着用中性笔写下一个关键词，用马克笔标出一句关键的话。最后，在它旁边留一个问题，等下次阅读时再回来回答。',
    quote: '阅读可以从上次停下的地方重新开始。',
  },
];
const demoNotes = [
  { id: 'demo-note-a', page: 1, x: .82, y: .478, text: '“留白是阅读的一部分”适合提醒自己，看到有启发的地方可以先停一下。' },
  { id: 'demo-note-b', page: 2, x: .78, y: .568, text: '重读时，可以先回顾旧批注，再补上现在的理解。' },
];

let source = demo;
let annotations = { strokes: [], notes: demoNotes };
let page = 1;
let pageUpdatedAt = 0;
let scale = 1;
let manualZoom = null;
let pendingPageTap = null;
let mode = 'read';
let gesture = null;
let undoStack = [];
let redoStack = [];
let openRevision = 0;
let openingTask = null;
let activeNote = null;
let notifyTimer = 0;
let thumbObserver = null;
let pdfModule = null;
let thumbnailQueue = [];
let thumbnailCount = 0;

const sheet = $('sheet');
const viewport = $('viewport');
const androidTouchZoom = /Android/i.test(navigator.userAgent);
viewport.classList.toggle('touch-zoom', androidTouchZoom);
const readingArea = $('reading-area');
const toolRow = $('tool-row');
const toolbar = $('annotation-toolbar');
const annotationTools = $('annotation-tools');
const toolbarGrip = $('toolbar-grip');
const toolbarToggle = $('toggle-toolbar');
const fullscreenToggle = $('toggle-fullscreen');
const viewControls = $('view-controls');
const toolbarKey = 'yebian:toolbar-hidden';
const toolbarPositionKey = 'yebian:toolbar-position';
const toolbarPositions = ['top', 'left', 'right'];
let toolbarHidden = false;
let toolbarPosition = 'top';
let readingFullscreen = false;
let fullscreenToolbarHidden = true;
let nativeFullscreen = false;
let switchingFullscreen = false;
let toolbarDrag = null;
try {
  toolbarHidden = localStorage.getItem(toolbarKey) === 'true';
  const savedPosition = localStorage.getItem(toolbarPositionKey);
  if (toolbarPositions.includes(savedPosition)) toolbarPosition = savedPosition;
} catch {
  // The current session can still change the toolbar visibility.
}
const ink = $('ink');
const single = { sheet, ink, content: $('page-content'), pins: $('pins'), number: 1, dimensions: paper };
const layouts = ['vertical', 'horizontal', 'continuous'];
const layoutKey = 'yebian:page-layout';
const layoutSelect = $('page-layout');
const stack = element('div', 'page-stack');
stack.hidden = true;
$('sheet-wrapper').append(stack);
let layout = 'horizontal';
let continuousViews = [];
let visibleViews = new Set();
let pageObserver = null;
let stackSource = null;
try {
  const saved = localStorage.getItem(layoutKey);
  if (layouts.includes(saved)) layout = saved;
} catch {
  // The current session can still change the layout.
}
syncLayout();
const noteDialog = $('note-dialog');
const exportDialog = $('export-dialog');
const importPreview = $('import-preview');
const tones = {
  pen: [['#254b3a', '墨绿'], ['#20242b', '黑色'], ['#345fbb', '蓝色'], ['#ac4244', '红色']],
  marker: [['#ecc744', '黄色'], ['#73c998', '绿色'], ['#ec90a7', '粉色'], ['#78b6ea', '蓝色']],
};
const brushes = { pen: { color: 0, width: 2.5 }, marker: { color: 0, width: 17 } };
const widthChoices = { pen: [[1.4, '细'], [2.5, '中'], [4.5, '粗']], marker: [[10, '细'], [17, '中'], [26, '粗']] };
const pressureKey = 'yebian:pen-pressure';
let penPressure = true;
try {
  penPressure = localStorage.getItem(pressureKey) !== 'off';
} catch {
  // A session can still use pressure when browser storage is unavailable.
}
const storageKey = (id = source.id) => `yebian:annotations:v1:${id}`;
const clamp = (number, low, high) => Math.max(low, Math.min(high, number));

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function notify(message, duration = 3200) {
  clearTimeout(notifyTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  notifyTimer = setTimeout(() => { $('toast').hidden = true; }, duration);
}

function readAnnotations(id) {
  const data = JSON.parse(localStorage.getItem(storageKey(id)));
  return Array.isArray(data?.strokes) && Array.isArray(data.notes) ? data : null;
}

function restore() {
  annotations = { strokes: [], notes: source.kind === 'demo' ? demoNotes : [] };
  page = 1;
  pageUpdatedAt = 0;
  try {
    const data = readAnnotations(source.id);
    if (!data) return;
    annotations = { strokes: data.strokes, notes: data.notes };
    page = clamp(Number(data.page) || 1, 1, source.count);
    pageUpdatedAt = data.pageUpdatedAt || 0;
  } catch {
    notify('浏览器无法读取已保存的批注。');
  }
}

function save() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify({ ...annotations, page, pageUpdatedAt }));
    $('save-status').lastElementChild.textContent = '仅保存在本机';
  } catch {
    $('save-status').lastElementChild.textContent = '保存失败';
    notify('浏览器存储不可用或已满，本次修改尚未保存。');
  }
}

function updateHistoryControls() {
  $('undo').disabled = undoStack.length === 0;
  $('redo').disabled = redoStack.length === 0;
}

function commit(next, previous = annotations) {
  undoStack.push(previous);
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
  annotations = next;
  refreshAnnotations();
  save();
}

function historyMove(back) {
  const from = back ? undoStack : redoStack;
  const to = back ? redoStack : undoStack;
  if (!from.length) return;
  to.push(annotations);
  annotations = from.pop();
  refreshAnnotations();
  save();
}

function setMode(next) {
  if (next !== mode) clearPendingPageTap();
  if (gesture) releaseGesture();
  if (next !== 'read' && annotationTools.hidden) setToolbarHidden(false);
  mode = next;
  viewport.dataset.tool = next;
  sheet.dataset.mode = next;
  for (const view of visibleViews) view.sheet.dataset.mode = next;
  document.querySelectorAll('.mode').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  $('add-note').setAttribute('aria-pressed', String(mode === 'note'));
  renderInkOptions();
  if (mode === 'note') notify('点击页面上想添加笔记的位置。');
}

function renderInkOptions() {
  const options = $('ink-options');
  options.replaceChildren();
  options.hidden = !tones[mode];
  if (options.hidden) return;
  const brush = brushes[mode];
  tones[mode].forEach(([color, name], index) => {
    const button = element('button', 'swatch');
    button.title = name;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(brush.color === index));
    button.style.setProperty('--swatch', color);
    button.addEventListener('click', () => {
      brush.color = index;
      options.querySelectorAll('.swatch').forEach((swatch, current) => {
        swatch.setAttribute('aria-pressed', String(index === current));
      });
    });
    options.append(button);
  });
  const select = element('select', 'width-select');
  select.setAttribute('aria-label', '笔触粗细');
  widthChoices[mode].forEach(([value, label]) => select.add(new Option(label, value)));
  select.value = brush.width;
  select.addEventListener('change', () => { brush.width = Number(select.value); });
  options.append(select);
  if (mode === 'pen') {
    const toggle = element('button', 'pressure-toggle', '压感');
    toggle.type = 'button';
    toggle.setAttribute('aria-pressed', String(penPressure));
    toggle.title = '使用手写笔力度控制线条粗细';
    toggle.addEventListener('click', () => {
      penPressure = !penPressure;
      toggle.setAttribute('aria-pressed', String(penPressure));
      try {
        localStorage.setItem(pressureKey, penPressure ? 'on' : 'off');
      } catch {
        notify('已切换压感，浏览器无法保存这项设置。');
      }
    });
    options.append(toggle);
  }
}

function effectiveScale(dimensions) {
  const horizontalPadding = matchMedia('(max-width: 490px)').matches ? 23 : 55;
  const availableWidth = Math.max(160, viewport.clientWidth - horizontalPadding);
  return manualZoom ?? Math.min(1.05, availableWidth / dimensions.width);
}

function pixels(width, height, maxPixels) {
  return Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(maxPixels / (width * height)));
}

function applySize(view, preview = false) {
  view.scale = effectiveScale(view.dimensions);
  const width = Math.max(1, Math.round(view.dimensions.width * view.scale));
  const height = Math.max(1, Math.round(view.dimensions.height * view.scale));
  view.sheet.style.width = `${width}px`;
  view.sheet.style.height = `${height}px`;
  if (!view.ink) return;
  const layer = view.content.querySelector('.scaled-page');
  if (layer) layer.style.transform = `scale(${view.scale})`;
  if (preview) return;
  const ratio = pixels(width, height, 7_000_000);
  const pixelWidth = Math.max(1, Math.round(width * ratio));
  const pixelHeight = Math.max(1, Math.round(height * ratio));
  if (view.ink.width !== pixelWidth) view.ink.width = pixelWidth;
  if (view.ink.height !== pixelHeight) view.ink.height = pixelHeight;
  drawInk(view);
}

function updateZoom() {
  const view = layout === 'continuous' ? continuousViews[page - 1] : single;
  scale = effectiveScale(view?.dimensions ?? paper);
  $('zoom-reset').textContent = `${Math.round(scale * 100)}%`;
  $('zoom-in').disabled = scale >= 2.5;
  $('zoom-out').disabled = scale <= .2;
}

function widthFactor(point) {
  return point.pressure === undefined ? 1 : .35 + 1.3 * point.pressure;
}

function drawPressureStroke(inkContext, points, width, height, size) {
  let last = null;
  inkContext.beginPath();
  for (const point of points) {
    const x = point.x * width;
    const y = point.y * height;
    const radius = size * widthFactor(point) / 2;
    if (last) {
      const dx = x - last.x;
      const dy = y - last.y;
      const distance = Math.hypot(dx, dy);
      if (distance) {
        const nx = -dy / distance;
        const ny = dx / distance;
        inkContext.moveTo(last.x - nx * last.radius, last.y - ny * last.radius);
        inkContext.lineTo(x - nx * radius, y - ny * radius);
        inkContext.lineTo(x + nx * radius, y + ny * radius);
        inkContext.lineTo(last.x + nx * last.radius, last.y + ny * last.radius);
        inkContext.closePath();
      }
    }
    inkContext.moveTo(x + radius, y);
    inkContext.arc(x, y, radius, 0, Math.PI * 2);
    last = { x, y, radius };
  }
  inkContext.fill();
}

function drawStroke(ink, inkContext, stroke) {
  if (!stroke.points.length) return;
  const { width, height } = ink;
  const [first, ...next] = stroke.points;
  const size = stroke.width * width;
  inkContext.save();
  inkContext.globalAlpha = stroke.mode === 'marker' ? .34 : 1;
  inkContext.strokeStyle = stroke.color;
  inkContext.fillStyle = stroke.color;
  inkContext.lineCap = stroke.mode === 'marker' ? 'square' : 'round';
  inkContext.lineJoin = 'round';
  inkContext.lineWidth = size;
  if (first.pressure !== undefined) {
    drawPressureStroke(inkContext, stroke.points, width, height, size);
    inkContext.restore();
    return;
  }
  inkContext.beginPath();
  if (!next.length) {
    if (stroke.mode === 'marker') inkContext.fillRect(first.x * width - size / 2, first.y * height - size / 2, size, size);
    else {
      inkContext.arc(first.x * width, first.y * height, size / 2, 0, Math.PI * 2);
      inkContext.fill();
    }
  } else {
    inkContext.moveTo(first.x * width, first.y * height);
    for (const point of next) inkContext.lineTo(point.x * width, point.y * height);
    inkContext.stroke();
  }
  inkContext.restore();
}

function drawInk(view) {
  const { ink, number } = view;
  if (!ink) return;
  const context = ink.getContext('2d');
  context.clearRect(0, 0, ink.width, ink.height);
  for (const stroke of annotations.strokes) {
    if (stroke.page === number) drawStroke(ink, context, stroke);
  }
  if (gesture?.view === view && gesture.stroke) drawStroke(ink, context, gesture.stroke);
}

function position(event, ink) {
  const rect = ink.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
  };
}

function strokePoint(event, ink, pressureEnabled, previousPressure) {
  const point = position(event, ink);
  if (!pressureEnabled) return point;
  const pressure = event.type === 'pointerup' ? previousPressure : event.pressure;
  return { ...point, pressure: Number.isFinite(pressure) ? clamp(pressure, 0, 1) : .5 };
}

function appendStrokePoint(event) {
  const { points } = gesture.stroke;
  const { view, pressureEnabled } = gesture;
  const last = points.at(-1);
  const point = strokePoint(event, view.ink, pressureEnabled, last.pressure);
  const distance = Math.hypot((point.x - last.x) * view.sheet.clientWidth, (point.y - last.y) * view.sheet.clientHeight);
  if (distance >= .65 || Math.abs((point.pressure ?? .5) - (last.pressure ?? .5)) >= .04) points.push(point);
}

function segmentDistance(target, first, last, aspect) {
  const dx = last.x - first.x;
  const dy = (last.y - first.y) * aspect;
  const tx = target.x - first.x;
  const ty = (target.y - first.y) * aspect;
  const squared = dx * dx + dy * dy;
  const percent = squared ? clamp((tx * dx + ty * dy) / squared, 0, 1) : 0;
  return Math.hypot(tx - dx * percent, ty - dy * percent);
}

function eraseAt(view, point) {
  const aspect = view.dimensions.height / view.dimensions.width;
  const strokes = annotations.strokes.filter((stroke) => {
    if (stroke.page !== view.number) return true;
    return !stroke.points.some((end, index) => {
      const start = stroke.points[Math.max(0, index - 1)];
      const proximity = stroke.width * Math.max(widthFactor(start), widthFactor(end)) / 2 + 12 / view.sheet.clientWidth;
      return segmentDistance(point, start, end, aspect) <= proximity;
    });
  });
  if (strokes.length === annotations.strokes.length) return;
  annotations = { ...annotations, strokes };
  drawInk(view);
}

function releaseGesture() {
  if (!gesture) return;
  const finished = gesture;
  gesture = null;
  const { ink } = finished.view;
  if (ink?.hasPointerCapture(finished.pointer)) ink.releasePointerCapture(finished.pointer);
  if (finished.stroke) commit({ ...annotations, strokes: [...annotations.strokes, finished.stroke] });
  else if (finished.previous !== annotations) commit(annotations, finished.previous);
}

function cancelInkGesture() {
  const { view, pointer, previous } = gesture;
  gesture = null;
  annotations = previous;
  if (view.ink.hasPointerCapture(pointer)) view.ink.releasePointerCapture(pointer);
  drawInk(view);
}

let inkFrame = 0;
function bindInk(view) {
  const { ink } = view;
  ink.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || mode === 'read' || gesture || view.sheet.dataset.loading === 'true') return;
    const point = position(event, ink);
    if (layout === 'continuous') updateCurrentPage(view.number);
    if (mode === 'note') {
      editNote({ id: null, page: view.number, ...point });
      return;
    }
    ink.setPointerCapture(event.pointerId);
    gesture = { view, pointer: event.pointerId, previous: annotations, pressureEnabled: mode === 'pen' && penPressure && event.pointerType === 'pen' };
    if (mode === 'erase') eraseAt(view, point);
    else {
      const brush = brushes[mode];
      gesture.stroke = {
        id: newAnnotationId(), page: view.number, mode, color: tones[mode][brush.color][0],
        width: brush.width / view.sheet.clientWidth, points: [strokePoint(event, ink, gesture.pressureEnabled)],
      };
      drawInk(view);
    }
  });
  ink.addEventListener('pointermove', (event) => {
    if (gesture?.view !== view || gesture.pointer !== event.pointerId) return;
    if (!gesture.stroke) {
      eraseAt(view, position(event, ink));
      return;
    }
    const events = event.getCoalescedEvents?.() ?? [];
    for (const item of events.length ? events : [event]) appendStrokePoint(item);
    if (!inkFrame) inkFrame = requestAnimationFrame(() => {
      inkFrame = 0;
      drawInk(view);
    });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    ink.addEventListener(type, (event) => {
      if (gesture?.view !== view || gesture.pointer !== event.pointerId) return;
      if (type === 'pointerup' && gesture.stroke) appendStrokePoint(event);
      releaseGesture();
    });
  }
}

function noteTitle(note, index) {
  return `第 ${note.page} 页 · 笔记 ${index + 1}`;
}

function renderNotes() {
  $('note-count').textContent = annotations.notes.length;
  $('note-list').replaceChildren();
  if (!annotations.notes.length) {
    $('note-list').append(element('p', 'empty-notes', '还没有笔记。点击「添加位置笔记」，再在页面上选一个位置。'));
  }
  annotations.notes.forEach((note, index) => {
    const item = element('button', 'note-item');
    const meta = element('div', 'note-meta');
    meta.append(element('span', 'note-location', noteTitle(note, index)));
    if (note.updated) {
      const time = element('time', '', new Date(note.updated).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }));
      time.dateTime = note.updated;
      meta.append(time);
    }
    item.append(meta, element('p', 'note-body', note.text));
    item.addEventListener('click', async () => {
      closeMobilePanels();
      await goTo(note.page, { reveal: note });
      editNote(note);
    });
    $('note-list').append(item);
  });
}

function renderPins(view) {
  view.pins.replaceChildren();
  annotations.notes.forEach((note, index) => {
    if (note.page !== view.number) return;
    const pin = element('button', 'pin', String(index + 1));
    pin.style.left = `${clamp(note.x, .015, .985) * 100}%`;
    pin.style.top = `${clamp(note.y, .013, .987) * 100}%`;
    pin.setAttribute('aria-label', noteTitle(note, index));
    pin.dataset.note = note.id;
    pin.addEventListener('click', () => editNote(note));
    view.pins.append(pin);
  });
}

function editNote(note) {
  activeNote = note;
  $('note-page-label').textContent = `第 ${note.page} 页`;
  $('note-dialog-title').textContent = note.id ? '查看与编辑笔记' : '添加笔记';
  $('note-text').value = note.text ?? '';
  $('delete-note').hidden = !note.id;
  noteDialog.showModal();
  $('note-text').focus();
}

function refreshAnnotations() {
  for (const view of layout === 'continuous' ? visibleViews : [single]) {
    drawInk(view);
    renderPins(view);
  }
  renderNotes();
  updateHistoryControls();
}

$('note-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = $('note-text').value.trim();
  if (!text) return;
  const note = { ...activeNote, id: activeNote.id ?? newAnnotationId(), text, updated: new Date().toISOString() };
  const notes = activeNote.id ? annotations.notes.map((item) => item.id === note.id ? note : item) : [...annotations.notes, note];
  commit({ ...annotations, notes });
  noteDialog.close();
  setMode('read');
});
$('delete-note').addEventListener('click', () => {
  if (!activeNote?.id) return;
  commit({ ...annotations, notes: annotations.notes.filter((note) => note.id !== activeNote.id) });
  noteDialog.close();
  setMode('read');
});
for (const id of ['close-note', 'cancel-note']) $(id).addEventListener('click', () => noteDialog.close());
noteDialog.addEventListener('close', () => { activeNote = null; });

function renderSample(number) {
  const content = chapters[number - 1];
  const article = element('article', 'article scaled-page');
  article.innerHTML = `
    <div class="article-kicker"><span>Vellan · 阅读随笔</span><span>${String(number).padStart(2, '0')} / 02</span></div>
    <h1>${content.heading}</h1>
    <p class="article-dek">${content.subtitle}</p>
    <h2>${content.section}</h2>
    <p>${content.body}</p>
    <p>${content.second}</p>
    <blockquote class="article-quote">${content.quote}</blockquote>`;
  return article;
}

function renderTextPage(documentSource, number) {
  const article = element('article', 'text-page scaled-page');
  for (const { text, type } of documentSource.pages[number - 1]) {
    article.append(element('div', `text-line ${type}`, text || '\u00a0'));
  }
  return article;
}

function parseText(text, markdown) {
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '750 18px "Noto Sans CJK SC", sans-serif';
  const lines = [];
  let code = false;
  for (let textLine of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    let type = '';
    if (markdown && /^\s*(```|~~~)/.test(textLine)) {
      code = !code;
      continue;
    }
    if (markdown && !code) {
      if (/^#{1,6}\s+/.test(textLine)) {
        type = 'heading';
        textLine = textLine.replace(/^#{1,6}\s+/, '');
      } else if (/^>\s?/.test(textLine)) {
        type = 'quote';
        textLine = textLine.replace(/^>\s?/, '');
      } else if (/^\s*[-*+]\s+/.test(textLine)) {
        textLine = textLine.replace(/^(\s*)[-*+]\s+/, '$1• ');
      }
    }
    let line = '';
    for (const character of textLine.replace(/\t/g, '    ')) {
      if (line && measure.measureText(line + character).width > 620) {
        lines.push({ text: line, type });
        line = '';
      }
      line += character;
    }
    lines.push({ text: line, type });
  }
  const pages = [];
  for (let start = 0; start < lines.length; start += 32) pages.push(lines.slice(start, start + 32));
  return pages.length ? pages : [[{ text: '', type: '' }]];
}

function updateNavigation() {
  $('page-count').textContent = source.count;
  $('page-total').textContent = source.count;
  $('page-number').value = page;
  $('page-number').style.width = `${Math.max(3, String(source.count).length + 1)}ch`;
  $('previous').disabled = page <= 1;
  $('next').disabled = page >= source.count;
  const selected = $('page-list').querySelector('[aria-current="page"]');
  const current = $('page-list').children[page - 1];
  if (selected !== current) {
    selected?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'page');
  }
  if (current && current.offsetTop + current.offsetHeight > $('page-list').scrollTop + $('page-list').clientHeight + $('page-list').offsetTop) {
    $('page-list').scrollTop = current.offsetTop - $('page-list').offsetTop;
  } else if (current && current.offsetTop - $('page-list').offsetTop < $('page-list').scrollTop) {
    $('page-list').scrollTop = current.offsetTop - $('page-list').offsetTop;
  }
}

function miniPage(title, label, marked = false) {
  const preview = element('div', 'mini-page');
  preview.append(element('small', '', label), element('strong', '', title));
  for (let line = 0; line < 7; line++) preview.append(element('i', line === 2 && marked ? 'marked' : ''));
  return preview;
}

async function processThumbnails() {
  while (thumbnailQueue.length && thumbnailCount < 3) {
    const { box, documentSource } = thumbnailQueue.shift();
    thumbnailCount++;
    void (async () => {
      try {
        if (documentSource !== source || !box.isConnected) return;
        const pdfPage = await documentSource.pdf.getPage(Number(box.dataset.page));
        if (documentSource !== source || !box.isConnected) return;
        const original = pdfPage.getViewport({ scale: 1 });
        const preview = pdfPage.getViewport({ scale: Math.min(180 / original.width, 230 / original.height) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(preview.width);
        canvas.height = Math.ceil(preview.height);
        await pdfPage.render({ canvas, viewport: preview }).promise;
        if (documentSource === source && box.isConnected) box.replaceChildren(canvas);
      } catch {
        // The page button remains usable when its thumbnail cannot render.
      } finally {
        thumbnailCount--;
        void processThumbnails();
      }
    })();
  }
}

function renderPageList() {
  const list = $('page-list');
  thumbObserver?.disconnect();
  thumbnailQueue = [];
  list.replaceChildren();
  if (source.kind === 'pdf') {
    const documentSource = source;
    thumbObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        thumbnailQueue.push({ box: entry.target, documentSource });
      }
      void processThumbnails();
    }, { root: list, rootMargin: '90px' });
  }
  const fragment = document.createDocumentFragment();
  for (let number = 1; number <= source.count; number++) {
    const button = element('button', 'page-choice');
    button.textContent = '';
    button.setAttribute('aria-label', `第 ${number} 页`);
    const preview = element('div', 'thumbnail');
    preview.setAttribute('aria-hidden', 'true');
    if (source.kind === 'demo') {
      preview.append(miniPage(chapters[number - 1].heading.replace('<br>', '\n'), '阅读随笔', number === 1));
    } else if (source.kind === 'image') {
      const image = element('img');
      image.alt = '';
      image.src = source.url;
      preview.append(image);
    } else if (source.kind === 'pdf') {
      preview.dataset.page = number;
      preview.append(miniPage('PDF', `第 ${number} 页`));
      thumbObserver.observe(preview);
    } else {
      const first = source.pages[number - 1].find((line) => line.text.trim());
      preview.append(miniPage(first?.text.slice(0, 16) ?? '', source.label));
    }
    button.append(preview, element('span', '', `第 ${number} 页`));
    button.addEventListener('click', () => {
      closeMobilePanels();
      void goTo(number);
    });
    fragment.append(button);
  }
  list.append(fragment);
  updateNavigation();
}

function cancelPageRender(view) {
  view.revision = (view.revision ?? 0) + 1;
  view.task?.cancel();
  view.task = null;
}

async function paintPage(view) {
  cancelPageRender(view);
  const revision = view.revision;
  const documentSource = source;
  const { number, content, sheet } = view;
  const current = () => view.revision === revision && source === documentSource;
  sheet.dataset.loading = 'true';
  try {
    if (documentSource.kind === 'pdf') {
      const pdfPage = await documentSource.pdf.getPage(number);
      if (!current()) return;
      view.dimensions = pdfPage.getViewport({ scale: 1 });
      applySize(view);
      const canvas = element('canvas');
      canvas.setAttribute('aria-label', `PDF 第 ${number} 页`);
      const factor = view.scale * pixels(sheet.clientWidth, sheet.clientHeight, 12_000_000);
      const realViewport = pdfPage.getViewport({ scale: factor });
      canvas.width = Math.ceil(realViewport.width);
      canvas.height = Math.ceil(realViewport.height);
      content.replaceChildren(canvas);
      view.task = pdfPage.render({ canvas, viewport: realViewport });
      await view.task.promise;
    } else {
      view.dimensions = documentSource.dimensions ?? paper;
      if (documentSource.kind === 'image') {
        const picture = element('img');
        picture.alt = documentSource.title;
        picture.src = documentSource.url;
        content.replaceChildren(picture);
      } else {
        content.replaceChildren(documentSource.kind === 'demo' ? renderSample(number) : renderTextPage(documentSource, number));
      }
      applySize(view);
    }
    if (current() && number === page) updateZoom();
  } catch {
    if (current()) {
      content.replaceChildren(element('p', 'empty-notes', '此页无法显示，请尝试重新打开文件。'));
      notify(`第 ${number} 页渲染失败。`);
    }
  } finally {
    if (current()) {
      view.task = null;
      delete sheet.dataset.loading;
    }
  }
}

function syncLayout() {
  viewport.dataset.layout = layout;
  viewport.dataset.tool = mode;
  layoutSelect.value = layout;
  stack.hidden = layout !== 'continuous';
  sheet.hidden = layout === 'continuous';
}

function clearStack() {
  pageObserver?.disconnect();
  for (const view of visibleViews) cancelPageRender(view);
  visibleViews.clear();
  continuousViews = [];
  stackSource = null;
  stack.replaceChildren();
}

function unmountPage(view) {
  cancelPageRender(view);
  visibleViews.delete(view);
  view.sheet.replaceChildren();
  view.content = view.ink = view.pins = view.ready = null;
}

function mountPage(view) {
  if (view.ink) return view.ready;
  view.content = element('div', 'page-content');
  view.ink = element('canvas', 'ink');
  view.ink.setAttribute('aria-label', `第 ${view.number} 页手写批注层`);
  view.pins = element('div', 'pins');
  view.sheet.dataset.mode = mode;
  view.sheet.append(view.content, view.ink, view.pins);
  visibleViews.add(view);
  bindInk(view);
  renderPins(view);
  view.ready = paintPage(view);
  return view.ready;
}

function buildStack() {
  clearStack();
  const fragment = document.createDocumentFragment();
  for (let number = 1; number <= source.count; number++) {
    const node = element('div', 'sheet');
    node.dataset.page = number;
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', `第 ${number} 页`);
    const view = { sheet: node, number, dimensions: source.dimensions ?? paper };
    continuousViews.push(view);
    applySize(view);
    fragment.append(node);
  }
  stack.append(fragment);
  stackSource = source;
  pageObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!stack.contains(entry.target)) continue;
      const view = continuousViews[Number(entry.target.dataset.page) - 1];
      if (entry.isIntersecting) void mountPage(view);
      else if (view.ink && gesture?.view !== view) unmountPage(view);
    }
  }, { root: viewport, rootMargin: '420px 0px' });
  for (const view of continuousViews) pageObserver.observe(view.sheet);
}

function scrollToPage(view, fraction = 0) {
  const top = view.sheet.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  viewport.scrollTop += top - 13 + fraction * view.sheet.offsetHeight;
  positionedScroll = viewport.scrollTop;
}

function updateCurrentPage(number) {
  if (number === page) return;
  clearPendingPageTap();
  page = number;
  pageUpdatedAt = Date.now();
  updateNavigation();
  updateZoom();
  save();
}

let scrollFrame = 0;
let positionedScroll = null;
viewport.addEventListener('scroll', () => {
  if (layout !== 'continuous' || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (layout !== 'continuous' || !continuousViews.length || gesture || touchPan?.kind === 'pinch') return;
    const positioned = positionedScroll;
    positionedScroll = null;
    if (positioned === viewport.scrollTop) return;
    if (viewport.scrollTop > 0 && viewport.scrollTop >= viewport.scrollHeight - viewport.clientHeight - 1) {
      updateCurrentPage(source.count);
      return;
    }
    const line = viewport.getBoundingClientRect().top + Math.min(140, viewport.clientHeight / 4);
    let first = 0;
    let last = continuousViews.length - 1;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (continuousViews[middle].sheet.getBoundingClientRect().bottom < line) first = middle + 1;
      else last = middle;
    }
    updateCurrentPage(first + 1);
  });
}, { passive: true });

async function showPage({ resetScroll = true } = {}) {
  updateNavigation();
  if (layout === 'continuous') {
    cancelPageRender(single);
    if (stackSource !== source) buildStack();
    const view = continuousViews[page - 1];
    if (resetScroll) {
      viewport.scrollLeft = 0;
      scrollToPage(view);
    }
    refreshAnnotations();
    updateZoom();
    return mountPage(view);
  }
  if (continuousViews.length) clearStack();
  single.number = page;
  if (resetScroll) viewport.scrollTo(0, 0);
  refreshAnnotations();
  return paintPage(single);
}

async function goTo(number, { reveal } = {}) {
  if (gesture) releaseGesture();
  const next = clamp(Math.trunc(number || page), 1, source.count);
  const changed = next !== page;
  updateCurrentPage(next);
  if (changed || layout === 'continuous') await showPage();
  else updateNavigation();
  if (reveal) {
    const view = layout === 'continuous' ? continuousViews[reveal.page - 1] : single;
    const pin = [...(view?.pins?.children ?? [])].find((item) => item.dataset.note === reveal.id);
    pin?.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
}

function resizePage() {
  if (layout !== 'continuous') {
    void showPage({ resetScroll: false });
    return;
  }
  const view = continuousViews[page - 1];
  if (!view) return;
  const oldHeight = view.sheet.offsetHeight;
  const fraction = oldHeight ? (viewport.getBoundingClientRect().top + 13 - view.sheet.getBoundingClientRect().top) / oldHeight : 0;
  for (const item of continuousViews) applySize(item);
  scrollToPage(view, fraction);
  updateZoom();
  if (source.kind === 'pdf') {
    for (const item of visibleViews) item.ready = paintPage(item);
  }
}

function zoomBy(multiplier) {
  manualZoom = clamp(Math.round(scale * multiplier * 100) / 100, .2, 2.5);
  resizePage();
}

async function loadPdf(data, request) {
  const offline = globalThis.yebianOfflinePdf;
  const vendor = offline ? null : new URL('./vendor/', import.meta.url);
  if (!pdfModule) {
    pdfModule = (offline ? import(offline.module) : import('./vendor/pdf.min.mjs')).then((library) => {
      library.GlobalWorkerOptions.workerSrc = offline?.worker ?? new URL('pdf.worker.min.mjs', vendor).href;
      return library;
    }).catch((error) => { pdfModule = null; throw error; });
  }
  const library = await pdfModule;
  if (request !== openRevision) return null;
  const builtInPdfAssets = offline ? {
    useWorkerFetch: false,
    BinaryDataFactory: offline.BinaryDataFactory,
    cMapUrl: 'cmaps/', standardFontDataUrl: 'standard_fonts/', wasmUrl: 'wasm/',
  } : {
    cMapUrl: new URL('cmaps/', vendor).href,
    standardFontDataUrl: new URL('standard_fonts/', vendor).href,
    wasmUrl: new URL('wasm/', vendor).href,
    iccUrl: new URL('iccs/', vendor).href,
  };
  const task = library.getDocument({
    data, cMapPacked: true, ...builtInPdfAssets,
  });
  openingTask = task;
  try {
    return await task.promise;
  } finally {
    if (openingTask === task) openingTask = null;
  }
}

async function openFile(file, storedRecord) {
  if (!file) return;
  if (!storedRecord && isNotePackage(file)) {
    await importNoteFile(file);
    return;
  }
  const request = ++openRevision;
  if (openingTask) void openingTask.destroy().catch(() => {});
  const ext = file.name.split('.').pop().toLowerCase();
  const isPdf = ext === 'pdf' || file.type === 'application/pdf';
  const isText = ['txt', 'md', 'markdown'].includes(ext) || file.type === 'text/plain';
  const isImage = file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'svg'].includes(ext);
  if (!isPdf && !isText && !isImage) {
    notify('支持 PDF、TXT、Markdown、常见图片及 .rdr 笔记包。');
    return;
  }
  notify('正在打开文件…', 18000);
  let next;
  try {
    const data = await file.arrayBuffer();
    if (request !== openRevision) return;
    const checksum = storedRecord ? null : await digest(data);
    if (request !== openRevision) return;
    const id = storedRecord?.id ?? hex(checksum);
    if (isPdf) {
      const pdf = await loadPdf(new Uint8Array(data), request);
      if (!pdf) return;
      next = { kind: 'pdf', count: pdf.numPages, label: 'PDF', pdf };
    } else if (isImage) {
      const url = URL.createObjectURL(file);
      try {
        const picture = new Image();
        picture.src = url;
        await picture.decode();
        const normalizer = Math.min(794 / picture.naturalWidth, 1800 / picture.naturalHeight);
        next = { kind: 'image', count: 1, label: '图片', url, dimensions: {
          width: picture.naturalWidth * normalizer, height: picture.naturalHeight * normalizer,
        } };
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    } else {
      const markdown = ext !== 'txt' && ['md', 'markdown'].includes(ext);
      const pages = parseText(new TextDecoder().decode(data), markdown);
      next = { kind: 'text', count: pages.length, label: markdown ? 'MD' : 'TXT', pages };
    }
    if (request !== openRevision) {
      if (next.url) URL.revokeObjectURL(next.url);
      if (next.pdf) void next.pdf.loadingTask.destroy().catch(() => {});
      return;
    }
    if (gesture) releaseGesture();
    if (source.url) URL.revokeObjectURL(source.url);
    if (source.pdf) void source.pdf.loadingTask.destroy().catch(() => {});
    source = { ...next, id, title: file.name, file };
    clearPendingPageTap();
    viewControls.hidden = true;
    manualZoom = null;
    undoStack = [];
    redoStack = [];
    restore();
    setMode('read');
    closeMobilePanels();
    $('document-title').textContent = source.title;
    $('document-title').title = source.title;
    $('file-type').textContent = source.label;
    renderPageList();
    $('toast').hidden = true;
    void library.remember(file, id, next.label);
    await showPage();
    return true;
  } catch (error) {
    if (request !== openRevision) return;
    notify(error?.name === 'PasswordException' ? '暂不支持打开需要密码的 PDF。' : '无法打开文件，请确认文件完整且格式受支持。', 5000);
  }
}

const library = createLibrary({ openFile, openNotes: previewImportedNotes, notify, icon });

function describeNotes(data) {
  return `${data.notes.length} 条位置笔记 · ${data.strokes.length} 笔手写批注 · 读到第 ${data.page} 页`;
}

let inkPreviewObserver = null;
importPreview.addEventListener('close', () => {
  if (importPreview.open) return;
  inkPreviewObserver?.disconnect();
  inkPreviewObserver = null;
  $('preview-notes').replaceChildren();
});

function inkPreviewBounds(strokes) {
  let left = paper.width, top = paper.height, right = 0, bottom = 0;
  for (const stroke of strokes) {
    const padding = 16 + stroke.width * paper.width;
    for (const point of stroke.points) {
      const x = point.x * paper.width;
      const y = point.y * paper.height;
      left = Math.min(left, x - padding);
      top = Math.min(top, y - padding);
      right = Math.max(right, x + padding);
      bottom = Math.max(bottom, y + padding);
    }
  }
  return { left, top, width: right - left, height: bottom - top };
}

function renderInkPreview(container, strokes, bounds) {
  const factor = Math.min(2, 640 / bounds.width, 420 / bounds.height);
  const canvas = element('canvas');
  canvas.width = Math.max(1, Math.ceil(bounds.width * factor));
  canvas.height = Math.max(1, Math.ceil(bounds.height * factor));
  const context = canvas.getContext('2d');
  context.scale(factor, factor);
  context.translate(-bounds.left, -bounds.top);
  for (const stroke of strokes) drawStroke(paper, context, stroke);
  container.replaceChildren(canvas);
}

function renderPackagePreview(data) {
  const list = $('preview-notes');
  inkPreviewObserver?.disconnect();
  inkPreviewObserver = null;
  list.replaceChildren();
  const pages = new Map();
  for (const [kind, annotations] of [['notes', data.notes], ['strokes', data.strokes]]) {
    for (const annotation of annotations) {
      if (!pages.has(annotation.page)) pages.set(annotation.page, { notes: [], strokes: [] });
      pages.get(annotation.page)[kind].push(annotation);
    }
  }
  if (!pages.size) {
    list.append(element('li', 'empty-notes', '这份笔记包只有阅读进度。'));
    return;
  }
  const previews = new Map();
  for (const [number, { notes, strokes }] of [...pages].sort(([a], [b]) => a - b)) {
    const item = element('li', 'package-preview-page');
    item.append(element('h3', 'note-location', `第 ${number} 页`));
    if (strokes.length) {
      const preview = element('div', 'package-ink-preview');
      const bounds = inkPreviewBounds(strokes);
      preview.style.aspectRatio = `${bounds.width} / ${bounds.height}`;
      preview.setAttribute('role', 'img');
      preview.setAttribute('aria-label', `第 ${number} 页手写批注，共 ${strokes.length} 笔`);
      item.append(preview);
      previews.set(preview, { strokes, bounds });
    }
    if (notes.length) {
      const noteList = element('ul', 'package-text-notes');
      for (const note of notes) {
        const entry = element('li', 'package-note');
        entry.append(element('p', '', note.text));
        noteList.append(entry);
      }
      item.append(noteList);
    }
    list.append(item);
  }
  if (!previews.size) return;
  inkPreviewObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.target.isConnected) continue;
      if (entry.isIntersecting && !entry.target.firstChild) {
        const { strokes, bounds } = previews.get(entry.target);
        renderInkPreview(entry.target, strokes, bounds);
      } else if (!entry.isIntersecting) entry.target.replaceChildren();
    }
  }, { root: importPreview, rootMargin: '120px 0px' });
  for (const preview of previews.keys()) inkPreviewObserver.observe(preview);
}

function previewImportedNotes(document) {
  try {
    const data = readAnnotations(document.id);
    if (!data) {
      notify('此资料的本机笔记已不可用，可以重新导入笔记包。');
      return;
    }
    closeMobilePanels();
    $('preview-title').textContent = document.name;
    $('preview-summary').textContent = describeNotes(data);
    renderPackagePreview(data);
    importPreview.showModal();
  } catch {
    notify('浏览器无法读取这份笔记，请重新导入笔记包。');
  }
}

async function importNoteFile(file) {
  const request = ++openRevision;
  if (openingTask) void openingTask.destroy().catch(() => {});
  notify('正在读取 Vellan 笔记包…', 18000);
  let decoded;
  try {
    decoded = await decodeNotePackage(file);
  } catch (error) {
    if (request === openRevision) notify(error.message, 5000);
    return;
  }
  if (request !== openRevision) return;
  const { document, original } = decoded;
  const active = source.id === document.id;
  if (gesture) releaseGesture();
  try {
    const previous = active ? { ...annotations, page, pageUpdatedAt } : readAnnotations(document.id);
    const merged = mergeNotePackage(previous, decoded);
    localStorage.setItem(storageKey(document.id), JSON.stringify(merged));
    if (active) {
      restore();
      undoStack = [];
      redoStack = [];
      await showPage();
      if (request === openRevision) notify('笔记包已导入。');
      return;
    }
  } catch {
    notify('浏览器无法保存这份笔记，可能是本机存储空间不足。', 5000);
    return;
  }
  if (original) {
    if (await openFile(original, { id: document.id })) notify('原文件和笔记已导入。');
    return;
  }
  let savedFile;
  try {
    savedFile = (await library.find(document.id))?.file;
    if (!savedFile && document.id !== demo.id) await library.rememberNotes(document);
  } catch {
    if (request === openRevision) notify('笔记已保存，但无法在资料库创建入口，仍可打开同一份文件恢复笔记。', 5000);
    if (request === openRevision) previewImportedNotes(document);
    return;
  }
  if (request !== openRevision) return;
  if (savedFile) {
    if (await openFile(savedFile, { id: document.id })) notify('笔记包已导入。');
  } else {
    $('toast').hidden = true;
    previewImportedNotes(document);
  }
}

function openExport() {
  if (gesture) releaseGesture();
  $('export-summary').textContent = `${source.title} · ${describeNotes({ ...annotations, page })}`;
  $('include-original-row').hidden = !source.file;
  $('include-original').checked = false;
  $('export-error').textContent = '';
  exportDialog.showModal();
}

async function downloadFile(blob, filename) {
  if (globalThis.yebianNativeSave) return globalThis.yebianNativeSave(blob, filename);
  const link = element('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

function setExportBusy(busy) {
  $('download-package').disabled = busy;
  $('download-pdf').disabled = busy;
}

$('export-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  setExportBusy(true);
  $('export-error').textContent = '';
  const name = source.title.replace(/[/\\\x00-\x1f]/g, '_').slice(0, 512);
  try {
    const blob = await encodeNotePackage({
      document: { id: source.id, name, mime: source.file?.type ?? '', label: source.label, pages: source.count },
      page, pageUpdatedAt, ...annotations, original: $('include-original').checked ? source.file : null,
    });
    if (!exportDialog.open) return;
    if (!await downloadFile(blob, packageDownloadName(name))) return;
    exportDialog.close();
    notify('笔记包已导出，可通过网盘、聊天或 U 盘传到其他设备。');
  } catch (error) {
    $('export-error').textContent = error.message || '无法生成笔记包，请重试。';
  } finally {
    setExportBusy(false);
  }
});

async function getExportPage(documentSource, number) {
  if (documentSource.kind === 'pdf') {
    const pdfPage = await documentSource.pdf.getPage(number);
    const original = pdfPage.getViewport({ scale: 1 });
    return {
      dimensions: original,
      async paint(canvas, context, transform, signal) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        const task = pdfPage.render({ canvas, viewport: original, transform: [transform.a, 0, 0, transform.d, 0, 0] });
        const cancel = () => task.cancel();
        signal.addEventListener('abort', cancel, { once: true });
        try { await task.promise; } finally { signal.removeEventListener('abort', cancel); }
      },
    };
  }
  if (documentSource.kind === 'image') {
    const dimensions = documentSource.dimensions;
    const picture = new Image();
    picture.src = documentSource.url;
    await picture.decode();
    return { dimensions, paint: (canvas, context) => context.drawImage(picture, 0, 0, dimensions.width, dimensions.height) };
  }
  const article = documentSource.kind === 'demo' ? renderSample(number) : renderTextPage(documentSource, number);
  return { dimensions: paper, paint: (canvas, context) => paintTextPage(article, context) };
}

let pdfExport = null;
exportDialog.addEventListener('close', () => {
  if (!exportDialog.open) pdfExport?.abort();
});
$('download-pdf').addEventListener('click', async () => {
  if (pdfExport || $('download-pdf').disabled) return;
  if (gesture) releaseGesture();
  const controller = new AbortController();
  const documentSource = source;
  const status = $('export-error');
  pdfExport = controller;
  setExportBusy(true);
  try {
    const file = await exportAnnotatedPdf({
      source: documentSource, annotations, getPage: getExportPage, drawStroke,
      signal: controller.signal,
      onProgress: (done, count) => { status.textContent = `正在生成 PDF · 第 ${done} / ${count} 页`; },
    });
    if (controller.signal.aborted || !exportDialog.open) return;
    const filename = packageDownloadName(documentSource.title.replace(/\.[^.]+$/, '')).slice(0, -4) + ' - 批注.pdf';
    if (!await downloadFile(file, filename)) return;
    exportDialog.close();
    notify('带批注的 PDF 已导出。');
  } catch {
    if (!controller.signal.aborted) status.textContent = '无法导出 PDF，请确认原文件可正常打开后重试。';
  } finally {
    pdfExport = null;
    setExportBusy(false);
  }
});

$('export-notes').addEventListener('click', openExport);
$('close-export').addEventListener('click', () => exportDialog.close());
$('close-preview').addEventListener('click', () => importPreview.close());
$('choose-original').addEventListener('click', () => {
  importPreview.close();
  $('file-input').click();
});
$('import-notes').addEventListener('click', () => $('notes-input').click());
$('notes-input').addEventListener('change', (event) => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file) void importNoteFile(file);
});

function closeMobilePanels() {
  for (const [button, panel] of [['toggle-pages', 'pages-panel'], ['toggle-notes', 'notes-panel']]) {
    $(panel).classList.remove('open');
    $(button).setAttribute('aria-expanded', 'false');
  }
}

function syncReadingDisplay() {
  const hidden = readingFullscreen ? fullscreenToolbarHidden : toolbarHidden;
  annotationTools.hidden = hidden;
  toolRow.classList.toggle('toolbar-collapsed', hidden);
  const toolbarLabel = hidden ? '显示工具栏' : '隐藏工具栏';
  toolbarToggle.setAttribute('aria-label', toolbarLabel);
  toolbarToggle.setAttribute('aria-expanded', String(!hidden));
  toolbarToggle.title = `${toolbarLabel} (T)`;
  document.body.dataset.toolbarPosition = toolbarPosition;

  const fullscreenLabel = readingFullscreen ? '退出全屏' : '全屏阅读';
  document.body.classList.toggle('reading-fullscreen', readingFullscreen);
  fullscreenToggle.setAttribute('aria-label', fullscreenLabel);
  fullscreenToggle.setAttribute('aria-pressed', String(readingFullscreen));
  fullscreenToggle.title = `${fullscreenLabel} (F)`;
  fullscreenToggle.firstElementChild.innerHTML = icon(readingFullscreen ? 'collapse' : 'expand');
}

function setToolbarHidden(hidden) {
  if (hidden) {
    clearToolbarDrag();
    closeMobilePanels();
    setMode('read');
  }
  if (readingFullscreen) fullscreenToolbarHidden = hidden;
  else {
    toolbarHidden = hidden;
    try { localStorage.setItem(toolbarKey, String(hidden)); } catch { /* Session-only preference. */ }
  }
  syncReadingDisplay();
}

function setReadingFullscreen(enabled) {
  clearPendingPageTap();
  clearToolbarDrag();
  closeMobilePanels();
  viewControls.hidden = true;
  if (enabled) {
    setMode('read');
    fullscreenToolbarHidden = true;
  } else if (toolbarHidden) setMode('read');
  readingFullscreen = enabled;
  syncReadingDisplay();
}

async function toggleFullscreen() {
  if (switchingFullscreen) return;
  switchingFullscreen = true;
  try {
    const root = document.documentElement;
    if (readingFullscreen) {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      setReadingFullscreen(false);
      return;
    }
    setReadingFullscreen(true);
    if (document.fullscreenEnabled && root.requestFullscreen) await root.requestFullscreen();
  } catch {
    // The reading-only layout remains available in embedded and mobile views.
  } finally {
    switchingFullscreen = false;
  }
}

document.addEventListener('fullscreenchange', () => {
  const active = document.fullscreenElement === document.documentElement;
  if (nativeFullscreen && !active) {
    setReadingFullscreen(false);
  }
  nativeFullscreen = active;
});
function setToolbarPosition(next) {
  if (!toolbarPositions.includes(next) || next === toolbarPosition) return;
  if (gesture) releaseGesture();
  closeMobilePanels();
  toolbarPosition = next;
  try { localStorage.setItem(toolbarPositionKey, next); } catch { /* Session-only preference. */ }
  syncReadingDisplay();
}

function toolbarDropTarget(event) {
  const bounds = readingArea.getBoundingClientRect();
  const edge = Math.min(72, bounds.width * .21);
  if (event.clientX <= bounds.left + edge) return 'left';
  if (event.clientX >= bounds.right - edge) return 'right';
  if (event.clientY <= bounds.top + 62) return 'top';
  return '';
}

function clearToolbarDrag() {
  if (!toolbarDrag) return;
  const { pointer } = toolbarDrag;
  toolbarDrag = null;
  toolRow.classList.remove('dragging-toolbar');
  delete readingArea.dataset.toolbarDrop;
  toolbar.style.removeProperty('transform');
  if (toolbarGrip.hasPointerCapture(pointer)) toolbarGrip.releasePointerCapture(pointer);
}

toolbarGrip.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || toolbarDrag) return;
  toolbarDrag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
  toolbarGrip.setPointerCapture(event.pointerId);
});
toolbarGrip.addEventListener('pointermove', (event) => {
  if (toolbarDrag?.pointer !== event.pointerId) return;
  const dx = event.clientX - toolbarDrag.x;
  const dy = event.clientY - toolbarDrag.y;
  if (!toolbarDrag.moving) {
    if (Math.hypot(dx, dy) < 8) return;
    if (gesture) releaseGesture();
    closeMobilePanels();
    toolbarDrag.moving = true;
    toolRow.classList.add('dragging-toolbar');
  }
  toolbar.style.transform = `translate(${dx}px, ${dy}px)`;
  readingArea.dataset.toolbarDrop = toolbarDropTarget(event);
});
toolbarGrip.addEventListener('pointerup', (event) => {
  if (toolbarDrag?.pointer !== event.pointerId) return;
  const next = toolbarDrag.moving ? toolbarDropTarget(event) : '';
  clearToolbarDrag();
  if (next) requestAnimationFrame(() => setToolbarPosition(next));
});
for (const type of ['pointercancel', 'lostpointercapture']) {
  toolbarGrip.addEventListener(type, (event) => {
    if (toolbarDrag?.pointer === event.pointerId) clearToolbarDrag();
  });
}

toolbarToggle.addEventListener('click', () => setToolbarHidden(!annotationTools.hidden));
fullscreenToggle.addEventListener('click', () => void toggleFullscreen());
syncReadingDisplay();

for (const [button, panel] of [['toggle-pages', 'pages-panel'], ['toggle-notes', 'notes-panel']]) {
  $(button).addEventListener('click', () => {
    const willOpen = !$(panel).classList.contains('open');
    closeMobilePanels();
    $(panel).classList.toggle('open', willOpen);
    $(button).setAttribute('aria-expanded', String(willOpen));
  });
}

$('open-file').addEventListener('click', () => $('file-input').click());
$('file-input').addEventListener('change', (event) => {
  void openFile(event.target.files[0]);
  event.target.value = '';
});
$('add-note').addEventListener('click', () => { closeMobilePanels(); setMode('note'); });
document.querySelectorAll('.mode').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
$('undo').addEventListener('click', () => historyMove(true));
$('redo').addEventListener('click', () => historyMove(false));
$('previous').addEventListener('click', () => void goTo(page - 1));
$('next').addEventListener('click', () => void goTo(page + 1));
$('page-number').addEventListener('change', (event) => void goTo(Number(event.target.value)));
$('page-number').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') event.target.blur();
});
$('zoom-out').addEventListener('click', () => zoomBy(.83));
$('zoom-in').addEventListener('click', () => zoomBy(1.2));
$('zoom-reset').addEventListener('click', () => { manualZoom = null; resizePage(); });

let tapStart = null;
let suppressPageTap = false;
const doubleTapWindow = 290;

function clearPendingPageTap() {
  if (!pendingPageTap) return;
  clearTimeout(pendingPageTap.timer);
  pendingPageTap = null;
}

function resizeAroundPoint(view, anchorX, anchorY, x, y) {
  for (const item of layout === 'continuous' ? continuousViews : [single]) applySize(item, true);
  const bounds = view.sheet.getBoundingClientRect();
  viewport.scrollLeft += bounds.left + bounds.width * anchorX - x;
  viewport.scrollTop += bounds.top + bounds.height * anchorY - y;
  positionedScroll = viewport.scrollTop;
  updateZoom();
}

function doubleTapZoom(sheet, x, y) {
  const view = layout === 'continuous' ? continuousViews[Number(sheet.dataset.page) - 1] : single;
  if (!view) return;
  const bounds = sheet.getBoundingClientRect();
  const anchorX = (x - bounds.left) / Math.max(bounds.width, 1);
  const anchorY = (y - bounds.top) / Math.max(bounds.height, 1);
  if (layout === 'continuous') updateCurrentPage(view.number);
  manualZoom = manualZoom === null ? Math.min(2.5, effectiveScale(view.dimensions) * 1.8) : null;
  resizeAroundPoint(view, anchorX, anchorY, x, y);
  resizePage();
}

function handleAndroidPageTap(event, sheet) {
  const { clientX: x, clientY: y } = event;
  const number = layout === 'continuous' ? Number(sheet.dataset.page) : page;
  const now = performance.now();
  const previous = pendingPageTap;
  clearPendingPageTap();
  if (previous && previous.sheet === sheet && previous.number === number && now - previous.time <= doubleTapWindow &&
      Math.hypot(x - previous.x, y - previous.y) <= 32) {
    doubleTapZoom(sheet, x, y);
    return;
  }
  if (previous) viewControls.hidden = !viewControls.hidden;
  const timer = setTimeout(() => {
    pendingPageTap = null;
    viewControls.hidden = !viewControls.hidden;
  }, doubleTapWindow);
  pendingPageTap = { sheet, number, x, y, time: now, timer };
}

function pageTapAllowed(event) {
  return !suppressPageTap && !event.target.closest('button, a, input, select, .ink') && !window.getSelection()?.toString();
}

viewport.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary) return;
  tapStart = { x: event.clientX, y: event.clientY, time: event.timeStamp };
  suppressPageTap = false;
}, true);
viewport.addEventListener('pointermove', (event) => {
  if (tapStart && event.isPrimary && event.buttons && Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) > 10) {
    suppressPageTap = true;
    clearPendingPageTap();
  }
}, true);
viewport.addEventListener('pointercancel', () => {
  suppressPageTap = true;
  clearPendingPageTap();
}, true);
viewport.addEventListener('pointerup', (event) => {
  if (!androidTouchZoom || mode !== 'read' || event.pointerType !== 'touch' || !event.isPrimary ||
      !tapStart || event.timeStamp - tapStart.time > 430 || !pageTapAllowed(event)) return;
  const sheet = event.target.closest('.sheet');
  if (sheet) handleAndroidPageTap(event, sheet);
});
viewport.addEventListener('click', (event) => {
  if (!pageTapAllowed(event)) return;
  const sheet = event.target.closest('.sheet');
  if (androidTouchZoom && mode === 'read' && sheet) {
    if (event.pointerType !== 'touch' && !event.sourceCapabilities?.firesTouchEvents) handleAndroidPageTap(event, sheet);
    return;
  }
  clearPendingPageTap();
  viewControls.hidden = !viewControls.hidden;
});
viewport.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target === viewport) {
    clearPendingPageTap();
    viewControls.hidden = !viewControls.hidden;
  }
});

function scrollOnAxis(horizontal, delta) {
  const offset = horizontal ? viewport.scrollLeft : viewport.scrollTop;
  const limit = horizontal ? viewport.scrollWidth - viewport.clientWidth : viewport.scrollHeight - viewport.clientHeight;
  return delta < 0 ? offset > 1 : offset < limit - 1;
}

const viewTouches = new Map();
let touchPan = null;
let touchPanFrame = 0;

function trackViewTouch(event) {
  viewTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
}

function touchCenter() {
  const [first, second] = viewTouches.values();
  return {
    first, second,
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    span: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

function classifyTouchPan(start, center, travel) {
  const firstX = center.first.x - start.first.x;
  const firstY = center.first.y - start.first.y;
  const secondX = center.second.x - start.second.x;
  const secondY = center.second.y - start.second.y;
  const firstTravel = Math.hypot(firstX, firstY);
  const secondTravel = Math.hypot(secondX, secondY);
  const bothMoved = Math.min(firstTravel, secondTravel) >= 4;
  const direction = firstX * secondX + firstY * secondY;
  if (bothMoved && direction >= .5 * firstTravel * secondTravel) {
    return travel >= 10 ? 'pan' : undefined;
  }
  // Allow staggered pointer updates before interpreting a stationary finger as a pinch anchor.
  if (!bothMoved && performance.now() - start.startedAt < 85) return;
  const spread = Math.abs(center.span - start.span);
  if (spread >= Math.max(14, start.span * .12) && spread > 1.7 * travel) return 'pinch';
  if (travel >= 10) return 'pan';
}

viewport.addEventListener('pointerdown', (event) => {
  const brush = mode === 'pen' || mode === 'marker' || mode === 'erase';
  if (event.pointerType !== 'touch' || (!touchPan && !brush && !(mode === 'read' && androidTouchZoom))) return;
  trackViewTouch(event);
  if (!touchPan && viewTouches.size === 2) {
    clearPendingPageTap();
    const center = touchCenter();
    const view = layout === 'continuous' ? continuousViews[page - 1] : single;
    const bounds = view.sheet.getBoundingClientRect();
    touchPan = {
      ...center, view, startedAt: performance.now(), left: viewport.scrollLeft, top: viewport.scrollTop, dx: 0, dy: 0,
      scale: view.scale ?? scale,
      anchorX: (center.x - bounds.left) / Math.max(bounds.width, 1),
      anchorY: (center.y - bounds.top) / Math.max(bounds.height, 1),
    };
    swipe = null;
    if (gesture && viewTouches.has(gesture.pointer)) cancelInkGesture();
    for (const pointer of viewTouches.keys()) viewport.setPointerCapture(pointer);
  }
  if (touchPan) {
    viewport.setPointerCapture(event.pointerId);
    suppressPageTap = true;
    event.stopPropagation();
  }
}, true);

function moveTouchPan() {
  if (touchPan.ended || viewTouches.size < 2) return;
  const center = touchCenter();
  const dx = touchPan.x - center.x;
  const dy = touchPan.y - center.y;
  touchPan.kind ??= classifyTouchPan(touchPan, center, Math.hypot(dx, dy));
  if (!touchPan.kind) return;
  if (touchPan.kind === 'pinch') {
    manualZoom = clamp(touchPan.scale * center.span / Math.max(1, touchPan.span), .2, 2.5);
    resizeAroundPoint(touchPan.view, touchPan.anchorX, touchPan.anchorY, center.x, center.y);
    return;
  }
  const horizontal = layout === 'horizontal';
  const [distance, across] = horizontal ? [dx, dy] : [dy, dx];
  if (touchPan.panAlong === undefined && Math.abs(distance) > 8 && Math.abs(distance) > Math.abs(across)) {
    touchPan.panAlong = scrollOnAxis(horizontal, distance);
  }
  touchPan.dx = dx;
  touchPan.dy = dy;
  viewport.scrollLeft = touchPan.left + dx;
  viewport.scrollTop = touchPan.top + dy;
}

viewport.addEventListener('pointermove', (event) => {
  if (!viewTouches.has(event.pointerId)) return;
  trackViewTouch(event);
  if (!touchPan) return;
  if (!touchPanFrame) touchPanFrame = requestAnimationFrame(() => {
    touchPanFrame = 0;
    if (touchPan) moveTouchPan();
  });
  event.stopPropagation();
}, true);

for (const type of ['pointerup', 'pointercancel']) {
  viewport.addEventListener(type, (event) => {
    if (!viewTouches.has(event.pointerId)) return;
    const isPair = [...viewTouches.keys()].slice(0, 2).includes(event.pointerId);
    if (isPair && touchPan && !touchPan.ended && type === 'pointerup') {
      trackViewTouch(event);
      moveTouchPan();
    }
    viewTouches.delete(event.pointerId);
    if (!touchPan) return;
    event.stopPropagation();
    if (isPair && !touchPan.ended) {
      touchPan.ended = true;
      const { dx, dy, panAlong } = touchPan;
      const [distance, across] = layout === 'horizontal' ? [dx, dy] : [dy, dx];
      if (touchPan.kind === 'pinch') resizePage();
      else if (type === 'pointerup' && layout !== 'continuous' && !panAlong && Math.abs(distance) >= 48 && Math.abs(distance) > 1.2 * Math.abs(across)) {
        void goTo(page + Math.sign(distance));
      }
    }
    if (!viewTouches.size) touchPan = null;
  }, true);
}

let wheelDistance = 0;
let wheelTimer = 0;
let wheelUsed = false;
function resetWheel() {
  wheelDistance = 0;
  wheelUsed = false;
}

viewport.addEventListener('wheel', (event) => {
  if (layout === 'continuous' || mode !== 'read' || event.ctrlKey || event.metaKey || source.count < 2) return;
  const horizontal = layout === 'horizontal';
  const delta = horizontal ? (event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) : event.deltaY;
  if (!delta || (horizontal ? !event.shiftKey && Math.abs(event.deltaY) > Math.abs(delta) : Math.abs(event.deltaX) > Math.abs(delta))) return;
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(resetWheel, 160);
  if (scrollOnAxis(horizontal, delta)) {
    wheelUsed = true;
    return;
  }
  event.preventDefault();
  if (wheelUsed) return;
  const amount = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
  wheelDistance = Math.sign(amount) === Math.sign(wheelDistance) ? wheelDistance + amount : amount;
  if (Math.abs(wheelDistance) >= 28) {
    wheelUsed = true;
    void goTo(page + Math.sign(wheelDistance));
  }
}, { passive: false });

let swipe = null;
viewport.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary && event.pointerType === 'touch') swipe = null;
  if (event.pointerType !== 'touch' || !event.isPrimary || layout === 'continuous' || mode !== 'read' || event.target.closest('button, a, input, select')) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
});
viewport.addEventListener('pointermove', (event) => {
  if (swipe?.id !== event.pointerId) return;
  const horizontal = layout === 'horizontal';
  const dx = swipe.x - event.clientX;
  const dy = swipe.y - event.clientY;
  const [distance, across] = horizontal ? [dx, dy] : [dy, dx];
  if (swipe.pan === undefined && Math.abs(distance) > 8 && Math.abs(distance) > Math.abs(across)) {
    swipe.pan = scrollOnAxis(horizontal, distance);
  }
  if (swipe.pan) {
    if (horizontal) viewport.scrollLeft = swipe.left + distance;
    else viewport.scrollTop = swipe.top + distance;
  }
});
viewport.addEventListener('pointerup', (event) => {
  if (swipe?.id !== event.pointerId) return;
  const { x, y, pan } = swipe;
  swipe = null;
  const dx = x - event.clientX;
  const dy = y - event.clientY;
  const [distance, across] = layout === 'horizontal' ? [dx, dy] : [dy, dx];
  if (!pan && Math.abs(distance) >= 48 && Math.abs(distance) > 1.2 * Math.abs(across)) {
    void goTo(page + Math.sign(distance));
  }
});
viewport.addEventListener('pointercancel', () => { swipe = null; });

layoutSelect.addEventListener('change', () => {
  if (!layouts.includes(layoutSelect.value) || layout === layoutSelect.value) return;
  clearPendingPageTap();
  if (gesture) releaseGesture();
  swipe = null;
  resetWheel();
  layout = layoutSelect.value;
  try { localStorage.setItem(layoutKey, layout); } catch { /* Session-only preference. */ }
  syncLayout();
  void showPage();
});

let dragDepth = 0;
window.addEventListener('dragenter', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragDepth++;
  $('drop-cover').hidden = false;
});
window.addEventListener('dragover', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});
window.addEventListener('dragleave', () => {
  if (dragDepth) dragDepth--;
  if (!dragDepth) $('drop-cover').hidden = true;
});
window.addEventListener('drop', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragDepth = 0;
  $('drop-cover').hidden = true;
  if (!noteDialog.open && !library.isOpen && !exportDialog.open && !importPreview.open) void openFile(event.dataTransfer.files[0]);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toolbarDrag) {
    clearToolbarDrag();
    return;
  }
  if (noteDialog.open || library.isOpen || exportDialog.open || importPreview.open || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
    event.preventDefault();
    historyMove(key === 'z' && !event.shiftKey);
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (key === 't' || key === 'f') {
    event.preventDefault();
    if (!event.repeat) {
      if (key === 't') setToolbarHidden(!toolRow.hidden);
      else void toggleFullscreen();
    }
    return;
  }
  const shortcuts = { v: 'read', p: 'pen', h: 'marker', e: 'erase', n: 'note' };
  if (shortcuts[key]) setMode(shortcuts[key]);
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    void goTo(page + (event.key === 'ArrowLeft' ? -1 : 1));
  }
  if ((layout === 'vertical' && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) ||
      (layout !== 'continuous' && (event.key === 'PageUp' || event.key === 'PageDown'))) {
    event.preventDefault();
    const direction = event.key === 'ArrowUp' || event.key === 'PageUp' ? -1 : 1;
    void goTo(page + direction);
  }
  if (event.key === 'Escape') {
    if (readingFullscreen) void toggleFullscreen();
    else { closeMobilePanels(); setMode('read'); }
  }
});

let resizeTimer = 0;
let viewportWidth = 0;
new ResizeObserver(() => {
  if (viewportWidth === viewport.clientWidth) return;
  viewportWidth = viewport.clientWidth;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizePage, 100);
}).observe(viewport);
bindInk(single);
restore();
renderPageList();
void showPage();
