import { createLibrary } from './library.js';
import { decodeNotePackage, digest, encodeNotePackage, hex, isNotePackage, mergeNotePackage, newAnnotationId, packageDownloadName } from './note-package.js';
import { exportAnnotatedPdf, paintTextPage } from './pdf-export.js';
import { decodeSmartText, parseDocx, parseEpub, parseHtmlDocument, parseMobi, parseRtf } from './doc-parsers.js';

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
  sidebarLeft: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m5-10-2 2 2 2"/>',
  sidebarRight: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16m-5-10 2 2-2 2"/>',
  filePlus: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M12 12v6m-3-3h6"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="13" cy="8.5" r="1.2" fill="currentColor"/><circle cx="16" cy="11.5" r="1.2" fill="currentColor"/><path d="M12 21a3 3 0 0 1 0-6h1.5a2.5 2.5 0 0 0 0-5"/>',
  eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.3A10.7 10.7 0 0 1 12 5.5c6.2 0 10 6.5 10 6.5a18 18 0 0 1-3.4 4.2M6.5 6.8C4 8.6 2 12 2 12s3.8 6.5 10 6.5c1.2 0 2.3-.2 3.3-.6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v6m4-6v6"/>',
  miniwin: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="10" width="8" height="7" rx="1.2"/>',
  pencil: '<path d="M17 3a2.1 2.1 0 0 1 3 3L8 18l-5 2 2-5Z"/><path d="m14 6 4 4M5 15l4 4"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm16 0A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/>',
  notebook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4m-4 4h4m-4 4h2"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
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
document.body.classList.toggle('android-power-opt', androidTouchZoom);
const readingArea = $('reading-area');
const toolRow = $('tool-row');
const toolbar = $('annotation-toolbar');
const annotationTools = $('annotation-tools');
const toolbarGrip = $('toolbar-grip');
const toolbarToggle = $('toggle-toolbar');
const fullscreenToggle = $('toggle-fullscreen');
const zenToggle = $('toggle-zen');
const zenReveal = $('zen-reveal');
const viewControls = $('view-controls');
const toolbarKey = 'yebian:toolbar-hidden';
const toolbarPositionKey = 'yebian:toolbar-position';
const pagesHiddenKey = 'yebian:pages-hidden';
const notesHiddenKey = 'yebian:notes-hidden';
const toolbarPositions = ['top', 'left', 'right'];
let toolbarHidden = false;
let toolbarPosition = 'top';
let pagesCollapsed = false;
let notesCollapsed = false;
let readingFullscreen = false;
let fullscreenToolbarHidden = false;
let fullscreenZen = false;
let nativeFullscreen = false;
let switchingFullscreen = false;
let toolbarDrag = null;
try {
  toolbarHidden = localStorage.getItem(toolbarKey) === 'true';
  pagesCollapsed = localStorage.getItem(pagesHiddenKey) === 'true';
  notesCollapsed = localStorage.getItem(notesHiddenKey) === 'true';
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
  pencil: [['#4a504c', '石墨灰'], ['#242826', '深炭黑'], ['#5b6f8c', '铅蓝'], ['#9a5850', '砖红']],
  marker: [['#ecc744', '黄色'], ['#73c998', '绿色'], ['#ec90a7', '粉色'], ['#78b6ea', '蓝色']],
};
const customColorsKey = 'yebian:custom-colors';
const brushes = {
  pen: { color: 0, width: 2.5, customColor: '#6b4c9a' },
  pencil: { color: 0, width: 2.2, customColor: '#5c6b58' },
  marker: { color: 0, width: 17, customColor: '#f2a65a' },
};
const widthChoices = {
  pen: [[1.4, '细'], [2.5, '中'], [4.5, '粗']],
  pencil: [[1.2, '细'], [2.2, '中'], [3.8, '粗']],
  marker: [[10, '细'], [17, '中'], [26, '粗']],
};
try {
  const savedCustom = JSON.parse(localStorage.getItem(customColorsKey));
  if (savedCustom) {
    for (const key of ['pen', 'pencil', 'marker']) {
      if (typeof savedCustom[key] === 'string' && /^#[a-f\d]{6}$/i.test(savedCustom[key])) {
        brushes[key].customColor = savedCustom[key];
      }
    }
  }
} catch {
  // Session-only custom colors.
}
function currentBrushColor(toolMode) {
  const brush = brushes[toolMode];
  return brush.color === -1 ? brush.customColor : tones[toolMode][brush.color][0];
}
function saveCustomColors() {
  try {
    localStorage.setItem(customColorsKey, JSON.stringify({
      pen: brushes.pen.customColor,
      pencil: brushes.pencil.customColor,
      marker: brushes.marker.customColor,
    }));
  } catch { /* ignore */ }
}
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

function setUnsavedState(dirty) {
  $('save-now')?.classList.toggle('has-unsaved', dirty);
  $('toolbar-save')?.classList.toggle('has-unsaved', dirty);
}

function save() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify({ ...annotations, page, pageUpdatedAt }));
    $('save-status').lastElementChild.textContent = '已自动保存';
    setUnsavedState(false);
    return true;
  } catch {
    $('save-status').lastElementChild.textContent = '保存失败';
    notify('浏览器存储不可用或已满，本次修改尚未保存。');
    return false;
  }
}

async function saveAllNow({ silent = false } = {}) {
  if (gesture) releaseGesture();
  if (miniGesture) releaseMiniGesture();
  clearTimeout(blankSaveTimer);
  clearTimeout(miniSaveTimer);
  const ok = save();
  try {
    if (source.kind === 'blank' && source.blankNote) {
      source.blankNote.updatedAt = Date.now();
      await library.rememberBlankNote(source.blankNote);
      if (appMode === 'notebook') void renderNotebookList();
    } else if (source.file) {
      await library.remember(source.file, source.id, source.label);
    }
    if (miniDoc) {
      saveMiniAnnotations();
      if (miniDoc.kind === 'blank' && miniDoc.blankNote) {
        miniDoc.blankNote.updatedAt = Date.now();
        await library.rememberBlankNote(miniDoc.blankNote);
      }
    }
    if (ok) {
      const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      $('save-status').lastElementChild.textContent = `已保存 ${now}`;
      setUnsavedState(false);
      if (!silent) notify('已保存当前文档与全部手写笔记。');
    }
  } catch {
    notify('保存时发生存储异常，请检查浏览器存储空间。');
  }
}

let activeHistoryTarget = 'main';

function isSeparateMiniHistory() {
  return activeHistoryTarget === 'mini' && miniDoc && miniDoc.id && miniDoc.id !== source.id;
}

function updateHistoryControls() {
  if (isSeparateMiniHistory()) {
    $('undo').disabled = miniUndoStack.length === 0;
    $('redo').disabled = miniRedoStack.length === 0;
    return;
  }
  $('undo').disabled = undoStack.length === 0;
  $('redo').disabled = redoStack.length === 0;
}

function commit(next, previous = annotations) {
  activeHistoryTarget = 'main';
  undoStack.push(previous);
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
  annotations = next;
  refreshAnnotations();
  save();
}

function historyMove(back) {
  if (isSeparateMiniHistory()) {
    const from = back ? miniUndoStack : miniRedoStack;
    const to = back ? miniRedoStack : miniUndoStack;
    if (from.length) {
      to.push(miniAnnotations);
      miniAnnotations = from.pop();
      drawMiniInk();
      saveMiniAnnotations();
      updateHistoryControls();
      return;
    }
  }
  const from = back ? undoStack : redoStack;
  const to = back ? redoStack : undoStack;
  if (!from.length) return;
  activeHistoryTarget = 'main';
  to.push(annotations);
  annotations = from.pop();
  refreshAnnotations();
  save();
}

function setMode(next) {
  if (next !== mode) clearPendingPageTap();
  if (gesture) releaseGesture();
  if (miniGesture) releaseMiniGesture();
  if (next !== 'read' && annotationTools.hidden && !fullscreenZen) setToolbarHidden(false);
  mode = next;
  viewport.dataset.tool = next;
  sheet.dataset.mode = next;
  for (const view of visibleViews) view.sheet.dataset.mode = next;
  if (miniView?.sheet) miniView.sheet.dataset.mode = next;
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
      const customLabel = options.querySelector('.custom-color-label');
      if (customLabel) customLabel.dataset.active = 'false';
    });
    options.append(button);
  });
  const customLabel = element('label', 'custom-color-label');
  customLabel.title = '自定义颜色';
  customLabel.dataset.active = String(brush.color === -1);
  const customDot = element('span', 'custom-color-dot');
  customDot.style.setProperty('--custom-color', brush.customColor);
  const colorInput = element('input', 'custom-color-input');
  colorInput.type = 'color';
  colorInput.value = brush.customColor;
  colorInput.setAttribute('aria-label', '选择自定义颜色');
  const applyCustom = () => {
    brush.customColor = colorInput.value;
    brush.color = -1;
    customDot.style.setProperty('--custom-color', colorInput.value);
    customLabel.dataset.active = 'true';
    options.querySelectorAll('.swatch').forEach((swatch) => swatch.setAttribute('aria-pressed', 'false'));
    saveCustomColors();
  };
  colorInput.addEventListener('input', applyCustom);
  colorInput.addEventListener('change', applyCustom);
  customLabel.append(customDot, colorInput);
  options.append(customLabel);
  const select = element('select', 'width-select');
  select.setAttribute('aria-label', '笔触粗细');
  widthChoices[mode].forEach(([value, label]) => select.add(new Option(label, value)));
  select.value = brush.width;
  select.addEventListener('change', () => { brush.width = Number(select.value); });
  options.append(select);
  if (mode === 'pen' || mode === 'pencil') {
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
  const capDpr = androidTouchZoom ? 1.75 : 2.5;
  const capPixels = androidTouchZoom ? Math.round(maxPixels * 0.5) : maxPixels;
  return Math.min(devicePixelRatio || 1, capDpr, Math.sqrt(capPixels / (width * height)));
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

const pencilPatternCache = new Map();
let pencilGrainMask = null;

function getPencilGrainMask() {
  if (pencilGrainMask) return pencilGrainMask;
  const size = 96;
  const mask = document.createElement('canvas');
  mask.width = size;
  mask.height = size;
  const ctx = mask.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 0x5f3759df;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Build coarse paper-tooth grid so graphite catches paper ridges organically.
  const grid = 24;
  const coarse = new Float32Array(grid * grid);
  for (let i = 0; i < coarse.length; i++) coarse[i] = rand();
  const sampleCoarse = (x, y) => {
    const gx = (x / size) * grid;
    const gy = (y / size) * grid;
    const x0 = Math.floor(gx) % grid;
    const y0 = Math.floor(gy) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const tx = gx - Math.floor(gx);
    const ty = gy - Math.floor(gy);
    const a = coarse[y0 * grid + x0] * (1 - tx) + coarse[y0 * grid + x1] * tx;
    const b = coarse[y1 * grid + x0] * (1 - tx) + coarse[y1 * grid + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tooth = sampleCoarse(x, y);
      const fine = rand();
      const grit = tooth * 0.58 + fine * 0.42;
      // Paper valleys stay open (alpha 0); ridges catch dense graphite.
      const alpha = grit < 0.34 ? 0 : Math.min(255, Math.round(((grit - 0.34) / 0.66) ** 1.15 * 255));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  pencilGrainMask = mask;
  return mask;
}

function getPencilPattern(inkContext, color) {
  let tile = pencilPatternCache.get(color);
  if (!tile) {
    const mask = getPencilGrainMask();
    tile = document.createElement('canvas');
    tile.width = mask.width;
    tile.height = mask.height;
    const ctx = tile.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, tile.width, tile.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    if (pencilPatternCache.size > 24) {
      pencilPatternCache.delete(pencilPatternCache.keys().next().value);
    }
    pencilPatternCache.set(color, tile);
  }
  return inkContext.createPattern(tile, 'repeat');
}

function drawPencilFlecks(inkContext, points, width, height, size, color) {
  inkContext.fillStyle = color;
  let carry = 0;
  const step = Math.max(2.2, size * 0.85);
  for (let i = 1; i < points.length; i++) {
    const x0 = points[i - 1].x * width;
    const y0 = points[i - 1].y * height;
    const x1 = points[i].x * width;
    const y1 = points[i].y * height;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (!dist) continue;
    for (let d = carry; d < dist; d += step) {
      const t = d / dist;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      const h1 = Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
      const h2 = Math.sin(px * 39.346 + py * 11.135) * 24634.6345;
      const rx = (h1 - Math.floor(h1) - 0.5) * size * 1.35;
      const ry = (h2 - Math.floor(h2) - 0.5) * size * 1.35;
      const r = Math.max(0.45, size * (0.12 + (h1 - Math.floor(h1)) * 0.14));
      inkContext.fillRect(px + rx, py + ry, r, r);
    }
    carry = (carry + dist) % step;
  }
}

function drawStroke(ink, inkContext, stroke) {
  if (!stroke.points.length) return;
  const { width, height } = ink;
  const [first, ...next] = stroke.points;
  const size = stroke.width * width;
  inkContext.save();
  const isPencil = stroke.mode === 'pencil';
  const pencilPattern = isPencil ? getPencilPattern(inkContext, stroke.color) : null;
  inkContext.globalAlpha = stroke.mode === 'marker' ? .34 : isPencil ? .86 : 1;
  inkContext.strokeStyle = pencilPattern || stroke.color;
  inkContext.fillStyle = pencilPattern || stroke.color;
  inkContext.lineCap = stroke.mode === 'marker' ? 'square' : 'round';
  inkContext.lineJoin = 'round';
  inkContext.lineWidth = isPencil ? size * 1.22 : size;
  if (first.pressure !== undefined) {
    drawPressureStroke(inkContext, stroke.points, width, height, isPencil ? size * 1.2 : size);
    if (isPencil) {
      inkContext.globalAlpha = .32;
      drawPencilFlecks(inkContext, stroke.points, width, height, size, stroke.color);
    }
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
    if (isPencil) {
      // Dense core graphite pass + subtle rough edge flecks for authentic paper-tooth feel.
      inkContext.globalAlpha = .42;
      inkContext.lineWidth = size * .66;
      inkContext.stroke();
      inkContext.globalAlpha = .28;
      drawPencilFlecks(inkContext, stroke.points, width, height, size, stroke.color);
    }
  }
  inkContext.restore();
}

let inkCacheVersion = 0;
function invalidateInkCache() {
  inkCacheVersion++;
}

function drawInk(view) {
  const { ink, number } = view;
  if (!ink) return;
  const context = ink.getContext('2d');
  const activeStroke = gesture?.view === view ? gesture.stroke : null;

  // During active handwriting, cache committed strokes offscreen so each frame only blits + draws 1 active stroke.
  if (activeStroke && ink.width > 0 && ink.height > 0) {
    const cacheKey = `${source.id}:${number}:${ink.width}x${ink.height}:${inkCacheVersion}:${annotations.strokes.length}`;
    if (!view.inkCache || view.inkCacheKey !== cacheKey) {
      if (!view.inkCache) view.inkCache = document.createElement('canvas');
      if (view.inkCache.width !== ink.width) view.inkCache.width = ink.width;
      if (view.inkCache.height !== ink.height) view.inkCache.height = ink.height;
      const cacheCtx = view.inkCache.getContext('2d');
      cacheCtx.clearRect(0, 0, ink.width, ink.height);
      for (const stroke of annotations.strokes) {
        if (stroke.page === number) drawStroke(ink, cacheCtx, stroke);
      }
      view.inkCacheKey = cacheKey;
    }
    context.clearRect(0, 0, ink.width, ink.height);
    context.drawImage(view.inkCache, 0, 0);
    drawStroke(ink, context, activeStroke);
    return;
  }

  context.clearRect(0, 0, ink.width, ink.height);
  for (const stroke of annotations.strokes) {
    if (stroke.page === number) drawStroke(ink, context, stroke);
  }
  view.inkCacheKey = '';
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

/* Hold-to-Snap Smart Geometric Shapes (Line, Circle, Ellipse, Triangle, Rectangle, Square, Polygon) */
const shapeHoldDelayMs = 460;

function dist2D(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointToSegDist2D(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sq = dx * dx + dy * dy;
  const t = sq ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / sq, 0, 1) : 0;
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

function rdpSimplify(pts, epsilon) {
  if (pts.length <= 2) return pts.slice();
  let maxDist = 0;
  let index = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointToSegDist2D(pts[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(pts.slice(0, index + 1), epsilon);
    const right = rdpSimplify(pts.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function sampleSegment2D(a, b, steps) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

function samplePolygon2D(vertices, closed = true) {
  const out = [];
  const count = closed ? vertices.length : vertices.length - 1;
  for (let i = 0; i < count; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    const seg = sampleSegment2D(a, b, 10);
    if (out.length) seg.shift();
    out.push(...seg);
  }
  return out;
}

function sampleEllipse2D(cx, cy, rx, ry, segments = 72) {
  const out = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return out;
}

function snapAxisEndpoint(start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (!len) return end;
  const angle = Math.atan2(dy, dx);
  const nearest = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(angle - nearest) <= (5 * Math.PI) / 180) {
    return { x: start.x + Math.cos(nearest) * len, y: start.y + Math.sin(nearest) * len };
  }
  return end;
}

function toNormalizedPoints(pts2D, aspect) {
  return pts2D.map((p) => ({
    x: clamp(p.x, 0, 1),
    y: clamp(p.y / aspect, 0, 1),
  }));
}

function polygonFitError(pts, vertices) {
  let sum = 0;
  for (const p of pts) {
    let best = Infinity;
    for (let i = 0; i < vertices.length; i++) {
      const d = pointToSegDist2D(p, vertices[i], vertices[(i + 1) % vertices.length]);
      if (d < best) best = d;
    }
    sum += best;
  }
  return sum / pts.length;
}

function fitOrientedRect(pts, vertices) {
  let longest = 0;
  let angle = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    const len = dist2D(a, b);
    if (len > longest) {
      longest = len;
      angle = Math.atan2(b.y - a.y, b.x - a.x);
    }
  }
  const nearestAxis = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(angle - nearestAxis) <= (8 * Math.PI) / 180) angle = nearestAxis;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of pts) {
    const u = p.x * cos + p.y * sin;
    const v = -p.x * sin + p.y * cos;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  let w = maxU - minU;
  let h = maxV - minV;
  const cu = (minU + maxU) / 2;
  const cv = (minV + maxV) / 2;
  const isSquare = Math.min(w, h) / Math.max(w, h, 1e-6) >= 0.86;
  if (isSquare) {
    const side = (w + h) / 2;
    w = side;
    h = side;
  }
  const hw = w / 2;
  const hh = h / 2;
  const toXY = (u, v) => ({ x: u * cos - v * sin, y: u * sin + v * cos });
  return {
    isSquare,
    corners: [
      toXY(cu - hw, cv - hh),
      toXY(cu + hw, cv - hh),
      toXY(cu + hw, cv + hh),
      toXY(cu - hw, cv + hh),
    ],
  };
}

function recognizeSmartShape(rawPoints, aspect) {
  if (!rawPoints || rawPoints.length < 6) return null;
  const pts = rawPoints.map((p) => ({ x: p.x, y: p.y * aspect }));
  let pathLen = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) pathLen += dist2D(pts[i - 1], p);
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  const diag = Math.hypot(bw, bh);
  if (pathLen < 0.03 || diag < 0.025) return null;

  const start = pts[0];
  const end = pts[pts.length - 1];
  const chord = dist2D(start, end);
  let maxLineDev = 0;
  for (const p of pts) {
    const d = pointToSegDist2D(p, start, end);
    if (d > maxLineDev) maxLineDev = d;
  }

  // 1. Straight line (open & straight)
  if (chord >= 0.03 && chord / pathLen >= 0.82 && maxLineDev <= Math.max(0.028, chord * 0.12)) {
    const snappedEnd = snapAxisEndpoint(start, end);
    return {
      kind: 'line',
      label: '直线',
      start2D: start,
      points: toNormalizedPoints(sampleSegment2D(start, snappedEnd, 14), aspect),
    };
  }

  // 2. Closed geometric shapes (Circle, Ellipse, Triangle, Rectangle, Square, Polygon)
  const isClosed = chord <= Math.max(0.095, diag * 0.36) && diag >= 0.04;
  if (isClosed) {
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p.x; cy += p.y; }
    cx /= pts.length;
    cy /= pts.length;
    const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
    const stdR = Math.sqrt(radii.reduce((acc, r) => acc + (r - meanR) ** 2, 0) / radii.length);
    const circularityErr = meanR > 1e-5 ? stdR / meanR : 1;

    const rx = Math.max(bw / 2, 1e-4);
    const ry = Math.max(bh / 2, 1e-4);
    const ecx = (minX + maxX) / 2;
    const ecy = (minY + maxY) / 2;
    let ellipseErr = 0;
    for (const p of pts) {
      ellipseErr += Math.abs(Math.hypot((p.x - ecx) / rx, (p.y - ecy) / ry) - 1);
    }
    ellipseErr /= pts.length;

    // Simplify closed polyline to detect corners
    const simplified = rdpSimplify(pts, diag * 0.068);
    if (simplified.length > 2 && dist2D(simplified[0], simplified[simplified.length - 1]) < diag * 0.24) {
      simplified.pop();
    }
    const merged = [];
    for (const v of simplified) {
      if (!merged.length || dist2D(merged[merged.length - 1], v) >= diag * 0.14) merged.push(v);
    }
    if (merged.length > 2 && dist2D(merged[0], merged[merged.length - 1]) < diag * 0.14) merged.pop();

    const polyErr = merged.length >= 3 ? polygonFitError(pts, merged) : Infinity;
    const aspectRatio = Math.min(bw, bh) / Math.max(bw, bh, 1e-6);

    // Prefer Circle if very round and clearly rounder than polygon
    if (circularityErr < 0.14 && aspectRatio >= 0.82 && circularityErr * meanR <= polyErr * 1.15) {
      return {
        kind: 'circle',
        label: '圆形',
        points: toNormalizedPoints(sampleEllipse2D(cx, cy, meanR, meanR, 72), aspect),
      };
    }

    // Triangle
    if (merged.length === 3 && polyErr < diag * 0.06) {
      return {
        kind: 'triangle',
        label: '三角形',
        points: toNormalizedPoints(samplePolygon2D(merged, true), aspect),
      };
    }

    // Rectangle / Square
    if (merged.length === 4 && polyErr < diag * 0.06) {
      const rect = fitOrientedRect(pts, merged);
      return {
        kind: 'rect',
        label: rect.isSquare ? '正方形' : '矩形',
        points: toNormalizedPoints(samplePolygon2D(rect.corners, true), aspect),
      };
    }

    // Circle / Ellipse fallback
    if (circularityErr < 0.18 && aspectRatio >= 0.82) {
      return {
        kind: 'circle',
        label: '圆形',
        points: toNormalizedPoints(sampleEllipse2D(cx, cy, meanR, meanR, 72), aspect),
      };
    }
    if (ellipseErr < 0.17) {
      return {
        kind: 'ellipse',
        label: '椭圆',
        points: toNormalizedPoints(sampleEllipse2D(ecx, ecy, rx, ry, 72), aspect),
      };
    }

    // Pentagon / Hexagon
    if (merged.length >= 5 && merged.length <= 6 && polyErr < diag * 0.06) {
      return {
        kind: 'polygon',
        label: `${merged.length}边形`,
        points: toNormalizedPoints(samplePolygon2D(merged, true), aspect),
      };
    }
  }

  // 3. Relaxed straight line fallback when user intentionally held still
  if (chord >= 0.03 && chord / pathLen >= 0.72 && maxLineDev <= Math.max(0.04, chord * 0.16)) {
    const snappedEnd = snapAxisEndpoint(start, end);
    return {
      kind: 'line',
      label: '直线',
      start2D: start,
      points: toNormalizedPoints(sampleSegment2D(start, snappedEnd, 14), aspect),
    };
  }
  return null;
}

function clearShapeHoldTimer(target = gesture) {
  if (target?.holdTimer) {
    clearTimeout(target.holdTimer);
    target.holdTimer = 0;
  }
}

function scheduleShapeHold(event) {
  if (!gesture?.stroke || gesture.snappedShape) return;
  clearShapeHoldTimer(gesture);
  gesture.holdOrigin = { x: event.clientX, y: event.clientY };
  const currentGesture = gesture;
  currentGesture.holdTimer = setTimeout(() => {
    currentGesture.holdTimer = 0;
    if (gesture !== currentGesture || !currentGesture.stroke || currentGesture.snappedShape) return;
    const { view } = currentGesture;
    const aspect = view.dimensions.height / view.dimensions.width;
    const recognized = recognizeSmartShape(currentGesture.stroke.points, aspect);
    if (!recognized) return;
    currentGesture.snappedShape = recognized;
    currentGesture.stroke.points = recognized.points;
    drawInk(view);
    navigator.vibrate?.(12);
    notify(`已形成规则${recognized.label}`, 1300);
  }, shapeHoldDelayMs);
}

function releaseGesture() {
  if (!gesture) return;
  clearShapeHoldTimer(gesture);
  const finished = gesture;
  gesture = null;
  const { ink } = finished.view;
  if (ink?.hasPointerCapture(finished.pointer)) ink.releasePointerCapture(finished.pointer);
  if (finished.stroke) commit({ ...annotations, strokes: [...annotations.strokes, finished.stroke] });
  else if (finished.previous !== annotations) commit(annotations, finished.previous);
}

function cancelInkGesture() {
  clearShapeHoldTimer(gesture);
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
    gesture = { view, pointer: event.pointerId, previous: annotations, pressureEnabled: (mode === 'pen' || mode === 'pencil') && penPressure && event.pointerType === 'pen', holdTimer: 0, holdOrigin: null, snappedShape: null };
    if (mode === 'erase') eraseAt(view, point);
    else {
      const brush = brushes[mode];
      gesture.stroke = {
        id: newAnnotationId(), page: view.number, mode, color: currentBrushColor(mode),
        width: brush.width / view.sheet.clientWidth, points: [strokePoint(event, ink, gesture.pressureEnabled)],
      };
      scheduleShapeHold(event);
      drawInk(view);
    }
  });
  ink.addEventListener('pointermove', (event) => {
    if (gesture?.view !== view || gesture.pointer !== event.pointerId) return;
    if (!gesture.stroke) {
      eraseAt(view, position(event, ink));
      return;
    }
    if (gesture.snappedShape) {
      if (gesture.snappedShape.kind === 'line') {
        const aspect = view.dimensions.height / view.dimensions.width;
        const p = position(event, ink);
        const end2D = snapAxisEndpoint(gesture.snappedShape.start2D, { x: p.x, y: p.y * aspect });
        gesture.stroke.points = toNormalizedPoints(sampleSegment2D(gesture.snappedShape.start2D, end2D, 14), aspect);
        if (!inkFrame) inkFrame = requestAnimationFrame(() => {
          inkFrame = 0;
          drawInk(view);
        });
      }
      return;
    }
    const events = event.getCoalescedEvents?.() ?? [];
    for (const item of events.length ? events : [event]) appendStrokePoint(item);
    if (!gesture.holdOrigin || Math.hypot(event.clientX - gesture.holdOrigin.x, event.clientY - gesture.holdOrigin.y) > 7) {
      scheduleShapeHold(event);
    }
    if (!inkFrame) inkFrame = requestAnimationFrame(() => {
      inkFrame = 0;
      drawInk(view);
    });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    ink.addEventListener(type, (event) => {
      if (gesture?.view !== view || gesture.pointer !== event.pointerId) return;
      if (type === 'pointerup' && gesture.stroke && !gesture.snappedShape) appendStrokePoint(event);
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
  invalidateInkCache();
  for (const view of layout === 'continuous' ? visibleViews : [single]) {
    drawInk(view);
    renderPins(view);
  }
  if (miniDoc && miniDoc.id === source.id) drawMiniInk();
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
  const article = element('article', `text-page scaled-page paper-${paperStyle}`);
  for (const { text, type } of documentSource.pages[number - 1]) {
    article.append(element('div', `text-line ${type}`, text || '\u00a0'));
  }
  return article;
}

let blankSaveTimer = 0;
function scheduleBlankNoteSave(documentSource) {
  clearTimeout(blankSaveTimer);
  blankSaveTimer = setTimeout(() => {
    if (documentSource.kind !== 'blank') return;
    documentSource.blankNote.updatedAt = Date.now();
    void library.rememberBlankNote(documentSource.blankNote);
  }, 450);
}

function pagePaperFor(documentSource, number) {
  return documentSource.blankNote?.pagePapers?.[number - 1]
    || documentSource.blankNote?.paperStyle
    || paperStyle;
}

function renderBlankPage(documentSource, number) {
  const styleId = pagePaperFor(documentSource, number);
  const pageBox = element('div', `blank-page scaled-page paper-${styleId}`);
  const editor = element('textarea', 'blank-editor');
  editor.value = documentSource.blankNote?.pages?.[number - 1] ?? '';
  editor.placeholder = '在此直接输入文字，或点击上方「中性笔 / 铅笔 / 马克笔」自由手写…';
  editor.setAttribute('aria-label', `第 ${number} 页空白笔记内容`);
  editor.addEventListener('input', () => {
    if (!documentSource.blankNote) return;
    documentSource.blankNote.pages[number - 1] = editor.value;
    setUnsavedState(true);
    const item = $('page-list').children[number - 1];
    const strong = item?.querySelector('.mini-page strong');
    if (strong) strong.textContent = editor.value.trim().slice(0, 16) || '空白页';
    scheduleBlankNoteSave(documentSource);
  });
  pageBox.append(editor);
  return pageBox;
}

function renderBlankExportPage(documentSource, number) {
  const styleId = pagePaperFor(documentSource, number);
  const article = element('article', `blank-page scaled-page paper-${styleId}`);
  const text = documentSource.blankNote?.pages?.[number - 1] ?? '';
  for (const line of text.split(/\r\n|\r|\n/)) {
    article.append(element('div', 'text-line', line || '\u00a0'));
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
    } else if (source.kind === 'blank') {
      const text = source.blankNote?.pages?.[number - 1]?.trim() ?? '';
      preview.append(miniPage(text.slice(0, 16) || '空白页', `笔记 · 第 ${number} 页`));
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
      } else if (documentSource.kind === 'blank') {
        content.replaceChildren(renderBlankPage(documentSource, number));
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
  if (view.inkCache) view.inkCache.width = view.inkCache.height = 0;
  view.content = view.ink = view.inkCache = view.pins = view.ready = null;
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

let pageSaveTimer = 0;
function schedulePageSave() {
  clearTimeout(pageSaveTimer);
  pageSaveTimer = setTimeout(() => save(), 600);
}

function updateCurrentPage(number) {
  if (number === page) return;
  clearPendingPageTap();
  page = number;
  pageUpdatedAt = Date.now();
  updateNavigation();
  updateZoom();
  schedulePageSave();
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

async function generatePdfCover(pdf) {
  try {
    const first = await pdf.getPage(1);
    const original = first.getViewport({ scale: 1 });
    const vp = first.getViewport({ scale: Math.min(260 / original.width, 350 / original.height) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(vp.width));
    canvas.height = Math.max(1, Math.ceil(vp.height));
    await first.render({ canvas, viewport: vp }).promise;
    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return null;
  }
}

function generateImageCover(picture) {
  try {
    const scaleFactor = Math.min(260 / picture.naturalWidth, 350 / picture.naturalHeight, 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.naturalWidth * scaleFactor));
    canvas.height = Math.max(1, Math.round(picture.naturalHeight * scaleFactor));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}

async function parseRichDocument(ext, file, data) {
  if (ext === 'epub' || file.type === 'application/epub+zip') return parseEpub(data);
  if (ext === 'mobi' || ext === 'prc' || ext === 'azw') return parseMobi(data);
  if (ext === 'docx') return parseDocx(data);
  if (ext === 'html' || ext === 'htm' || ext === 'xhtml' || file.type === 'text/html') return parseHtmlDocument(data, false);
  if (ext === 'fb2') return parseHtmlDocument(data, true);
  if (ext === 'rtf') return parseRtf(data);
  return null;
}

const richDocExts = new Set(['epub', 'mobi', 'prc', 'azw', 'docx', 'html', 'htm', 'xhtml', 'fb2', 'rtf']);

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
  const isRichDoc = richDocExts.has(ext) || file.type === 'application/epub+zip' || file.type === 'text/html';
  const isText = ['txt', 'md', 'markdown'].includes(ext) || file.type === 'text/plain' || file.type === 'text/markdown';
  const isImage = file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'svg'].includes(ext);
  if (!isPdf && !isRichDoc && !isText && !isImage) {
    notify('支持 PDF、EPUB、MOBI、DOCX、TXT、Markdown、HTML、RTF、FB2、图片及 .rdr 笔记包。');
    return;
  }
  notify('正在打开文件…', 18000);
  let next;
  let cover = null;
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
        cover = generateImageCover(picture);
        const normalizer = Math.min(794 / picture.naturalWidth, 1800 / picture.naturalHeight);
        next = { kind: 'image', count: 1, label: '图片', url, dimensions: {
          width: picture.naturalWidth * normalizer, height: picture.naturalHeight * normalizer,
        } };
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    } else if (isRichDoc) {
      const parsed = await parseRichDocument(ext, file, data);
      if (request !== openRevision) return;
      cover = parsed.cover ?? null;
      next = { kind: 'text', count: parsed.pages.length, label: parsed.label, pages: parsed.pages };
    } else {
      const markdown = ext !== 'txt' && ['md', 'markdown'].includes(ext);
      const pages = parseText(decodeSmartText(data), markdown);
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
    $('blank-page-controls').hidden = true;
    $('blank-toolbar-group').hidden = true;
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
    void library.remember(file, id, next.label, cover);
    if (isPdf) {
      void generatePdfCover(next.pdf).then((pdfCover) => {
        if (pdfCover) void library.saveCover(id, pdfCover);
      });
    }
    await showPage();
    return true;
  } catch (error) {
    if (request !== openRevision) return;
    notify(error?.name === 'PasswordException' ? '暂不支持打开需要密码的 PDF。' : (error?.message || '无法打开文件，请确认文件完整且格式受支持。'), 5000);
  }
}

async function createBlankId() {
  const random = new Uint8Array(32);
  globalThis.crypto.getRandomValues(random);
  try {
    return hex(await digest(random));
  } catch {
    return hex(random);
  }
}

async function openBlankNote(blankNote) {
  if (!blankNote) return;
  openRevision++;
  if (openingTask) void openingTask.destroy().catch(() => {});
  if (gesture) releaseGesture();
  if (source.url) URL.revokeObjectURL(source.url);
  if (source.pdf) void source.pdf.loadingTask.destroy().catch(() => {});
  const pages = Array.isArray(blankNote.pages) && blankNote.pages.length ? [...blankNote.pages] : [''];
  const defaultStyle = blankNote.paperStyle || paperStyle;
  const pagePapers = Array.isArray(blankNote.pagePapers) && blankNote.pagePapers.length === pages.length
    ? [...blankNote.pagePapers]
    : pages.map(() => defaultStyle);
  const normalized = {
    id: blankNote.id,
    title: blankNote.title || '未命名笔记',
    paperStyle: defaultStyle,
    pagePapers,
    pages,
    updatedAt: Date.now(),
  };
  source = {
    id: normalized.id,
    kind: 'blank',
    title: normalized.title,
    label: '笔记',
    count: normalized.pages.length,
    blankNote: normalized,
  };
  setPaperStyle(normalized.paperStyle, { skipBlankSave: true });
  $('blank-page-controls').hidden = false;
  $('blank-toolbar-group').hidden = false;
  $('delete-blank-page').disabled = source.count <= 1;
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
  void library.rememberBlankNote(normalized).then(() => {
    if (appMode === 'notebook') void renderNotebookList();
  });
  await showPage();
}

const blankNoteDialog = $('blank-note-dialog');
function openBlankNoteDialog() {
  closeMobilePanels();
  closePopovers();
  const today = new Date().toISOString().slice(0, 10);
  $('blank-note-title').value = `空白笔记 ${today}`;
  const select = $('blank-note-paper');
  select.replaceChildren(...paperStyles.map((item) => new Option(item.label, item.id)));
  select.value = paperStyle;
  blankNoteDialog.showModal();
  $('blank-note-title').select();
}

$('new-blank-note').addEventListener('click', openBlankNoteDialog);
for (const id of ['close-blank-note', 'cancel-blank-note']) $(id).addEventListener('click', () => blankNoteDialog.close());
$('blank-note-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = $('blank-note-title').value.trim() || '未命名笔记';
  const chosenPaper = $('blank-note-paper').value || paperStyle;
  blankNoteDialog.close();
  const id = await createBlankId();
  await openBlankNote({ id, title, paperStyle: chosenPaper, pages: [''], updatedAt: Date.now() });
  notify('已创建空白笔记，可直接输入文字或切换笔刷手写。');
});

function ensureBlankPagePapers() {
  if (source.kind !== 'blank') return [];
  const bn = source.blankNote;
  if (!Array.isArray(bn.pagePapers) || bn.pagePapers.length !== bn.pages.length) {
    bn.pagePapers = bn.pages.map((_, idx) => bn.pagePapers?.[idx] || bn.paperStyle || paperStyle);
  }
  return bn.pagePapers;
}

async function insertBlankPage(insertIndex, initialText = '', initialPaper = null) {
  if (source.kind !== 'blank') return;
  const bn = source.blankNote;
  const papers = ensureBlankPagePapers();
  const idx = clamp(insertIndex, 0, bn.pages.length);
  const styleToUse = initialPaper || bn.paperStyle || paperStyle;
  bn.pages.splice(idx, 0, initialText);
  papers.splice(idx, 0, styleToUse);
  source.count = bn.pages.length;
  const shiftFrom = idx + 1;
  annotations = {
    strokes: annotations.strokes.map((s) => (s.page >= shiftFrom ? { ...s, page: s.page + 1 } : s)),
    notes: annotations.notes.map((n) => (n.page >= shiftFrom ? { ...n, page: n.page + 1 } : n)),
  };
  $('delete-blank-page').disabled = source.count <= 1;
  save();
  void library.rememberBlankNote(bn);
  renderPageList();
  if (layout === 'continuous') buildStack();
  await goTo(idx + 1);
  if (appMode === 'notebook') void renderNotebookList();
}

async function deleteCurrentBlankPage() {
  if (source.kind !== 'blank' || source.count <= 1) return false;
  if (!window.confirm(`删除第 ${page} 页及其手写和位置笔记？`)) return false;
  const removed = page;
  const bn = source.blankNote;
  const papers = ensureBlankPagePapers();
  bn.pages.splice(removed - 1, 1);
  papers.splice(removed - 1, 1);
  source.count = bn.pages.length;
  const nextStrokes = annotations.strokes
    .filter((s) => s.page !== removed)
    .map((s) => (s.page > removed ? { ...s, page: s.page - 1 } : s));
  const nextNotes = annotations.notes
    .filter((n) => n.page !== removed)
    .map((n) => (n.page > removed ? { ...n, page: n.page - 1 } : n));
  annotations = { strokes: nextStrokes, notes: nextNotes };
  page = Math.min(removed, source.count);
  $('delete-blank-page').disabled = source.count <= 1;
  save();
  void library.rememberBlankNote(bn);
  renderPageList();
  if (layout === 'continuous') buildStack();
  await showPage();
  if (appMode === 'notebook') void renderNotebookList();
  return true;
}

async function moveCurrentBlankPage(delta) {
  if (source.kind !== 'blank') return;
  const target = page + delta;
  if (target < 1 || target > source.count) return;
  const bn = source.blankNote;
  const papers = ensureBlankPagePapers();
  const a = page - 1;
  const b = target - 1;
  [bn.pages[a], bn.pages[b]] = [bn.pages[b], bn.pages[a]];
  [papers[a], papers[b]] = [papers[b], papers[a]];
  const swapPage = (p) => (p === page ? target : p === target ? page : p);
  annotations = {
    strokes: annotations.strokes.map((s) => ({ ...s, page: swapPage(s.page) })),
    notes: annotations.notes.map((n) => ({ ...n, page: swapPage(n.page) })),
  };
  page = target;
  save();
  void library.rememberBlankNote(bn);
  renderPageList();
  if (layout === 'continuous') buildStack();
  await showPage();
}

const pageEditDialog = $('page-edit-dialog');
function syncPageEditDialog() {
  if (source.kind !== 'blank') return;
  $('page-edit-location').textContent = `第 ${page} / ${source.count} 页`;
  $('edit-note-title').value = source.blankNote.title || source.title;
  const select = $('edit-page-paper');
  select.replaceChildren(...paperStyles.map((item) => new Option(item.label, item.id)));
  select.value = pagePaperFor(source, page);
  $('page-move-up').disabled = page <= 1;
  $('page-move-down').disabled = page >= source.count;
  $('page-delete-cur').disabled = source.count <= 1;
}

function openPageEditDialog() {
  if (source.kind !== 'blank') return;
  closeMobilePanels();
  closePopovers();
  syncPageEditDialog();
  pageEditDialog.showModal();
}

$('add-blank-page').addEventListener('click', () => void insertBlankPage(source.count));
$('toolbar-add-page').addEventListener('click', () => void insertBlankPage(page));
$('edit-blank-page').addEventListener('click', openPageEditDialog);
$('toolbar-edit-page').addEventListener('click', openPageEditDialog);
$('delete-blank-page').addEventListener('click', () => void deleteCurrentBlankPage());

for (const id of ['close-page-edit', 'cancel-page-edit']) {
  $(id).addEventListener('click', () => pageEditDialog.close());
}
$('page-insert-after').addEventListener('click', async () => {
  await insertBlankPage(page);
  syncPageEditDialog();
  notify(`已在第 ${page} 页插入新空白页。`);
});
$('page-append-end').addEventListener('click', async () => {
  await insertBlankPage(source.count);
  syncPageEditDialog();
  notify(`已在末尾新建第 ${page} 页。`);
});
$('page-duplicate').addEventListener('click', async () => {
  if (source.kind !== 'blank') return;
  const text = source.blankNote.pages[page - 1] ?? '';
  const style = pagePaperFor(source, page);
  await insertBlankPage(page, text, style);
  syncPageEditDialog();
  notify(`已复制当前页为第 ${page} 页。`);
});
$('page-clear-ink').addEventListener('click', () => {
  if (!window.confirm(`清空第 ${page} 页的全部手写笔迹？（可通过撤销恢复）`)) return;
  commit({ ...annotations, strokes: annotations.strokes.filter((s) => s.page !== page) });
  notify(`已清空第 ${page} 页手写笔迹。`);
});
$('page-move-up').addEventListener('click', async () => {
  await moveCurrentBlankPage(-1);
  syncPageEditDialog();
});
$('page-move-down').addEventListener('click', async () => {
  await moveCurrentBlankPage(1);
  syncPageEditDialog();
});
$('page-delete-cur').addEventListener('click', async () => {
  if (await deleteCurrentBlankPage()) syncPageEditDialog();
});
$('page-edit-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (source.kind !== 'blank') return;
  const nextTitle = $('edit-note-title').value.trim() || '未命名笔记';
  const nextPaper = $('edit-page-paper').value || paperStyle;
  const papers = ensureBlankPagePapers();
  source.blankNote.title = nextTitle;
  source.title = nextTitle;
  papers[page - 1] = nextPaper;
  $('document-title').textContent = nextTitle;
  $('document-title').title = nextTitle;
  pageEditDialog.close();
  await saveAllNow({ silent: true });
  await showPage({ resetScroll: false });
  notify('页面设置已保存。');
});

$('save-now').addEventListener('click', () => void saveAllNow());
$('toolbar-save').addEventListener('click', () => void saveAllNow());

const library = createLibrary({
  openFile,
  openNotes: previewImportedNotes,
  openBlankNote,
  createBlankNote: openBlankNoteDialog,
  openInMiniWindow: (record) => openRecordInMiniWindow(record),
  triggerLocalFile: () => $('file-input').click(),
  getCurrentId: () => source.id,
  getAppMode: () => appMode,
  notify,
  icon,
});

/* App Mode Switch: Reading Mode vs Notebook-Only Mode */
const appModeKey = 'yebian:app-mode';
let appMode = 'reading';
let lastReadingDoc = null;
try {
  const savedAppMode = localStorage.getItem(appModeKey);
  if (savedAppMode === 'reading' || savedAppMode === 'notebook') appMode = savedAppMode;
} catch {
  // Session-only preference.
}

async function renderNotebookList() {
  const box = $('notebook-list');
  if (!box) return;
  try {
    const notes = (await library.listAll()).filter((r) => Boolean(r.blankNote));
    if (!notes.length) {
      box.replaceChildren(element('p', 'empty-notes', '还没有空白笔记，点击上方「新建空白笔记」开始记录。'));
      return;
    }
    box.replaceChildren(...notes.map((rec) => {
      const btn = element('button', 'notebook-item' + (source.id === rec.id ? ' active' : ''));
      btn.type = 'button';
      const time = new Date(rec.lastOpened).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
      btn.append(
        element('strong', '', rec.name),
        element('small', '', `${rec.blankNote.pages?.length || 1} 页 · 更新于 ${time}`),
      );
      btn.addEventListener('click', () => {
        closeMobilePanels();
        void openBlankNote(rec.blankNote);
      });
      return btn;
    }));
  } catch {
    box.replaceChildren(element('p', 'empty-notes', '无法读取笔记本列表。'));
  }
}

async function openDemoDocument() {
  openRevision++;
  if (openingTask) void openingTask.destroy().catch(() => {});
  if (gesture) releaseGesture();
  if (source.url) URL.revokeObjectURL(source.url);
  if (source.pdf) void source.pdf.loadingTask.destroy().catch(() => {});
  source = demo;
  $('blank-page-controls').hidden = true;
  $('blank-toolbar-group').hidden = true;
  clearPendingPageTap();
  viewControls.hidden = true;
  manualZoom = null;
  undoStack = [];
  redoStack = [];
  restore();
  setMode('read');
  $('document-title').textContent = source.title;
  $('document-title').title = source.title;
  $('file-type').textContent = source.label;
  renderPageList();
  await showPage();
}

async function setAppMode(next, { initial = false } = {}) {
  if (next !== 'reading' && next !== 'notebook') return;
  const previous = appMode;
  appMode = next;
  document.body.dataset.appMode = next;
  $('mode-reading').setAttribute('aria-pressed', String(next === 'reading'));
  $('mode-notebook').setAttribute('aria-pressed', String(next === 'notebook'));
  $('header-new-note').hidden = next !== 'notebook';
  try { localStorage.setItem(appModeKey, next); } catch { /* ignore */ }

  if (next === 'notebook') {
    if (!initial && previous === 'reading' && source.kind !== 'blank') {
      lastReadingDoc = source.kind === 'demo' ? { kind: 'demo' } : { kind: 'file', file: source.file, id: source.id };
    }
    if (source.kind !== 'blank') {
      let existing = [];
      try {
        existing = (await library.listAll()).filter((r) => Boolean(r.blankNote));
      } catch {
        existing = [];
      }
      if (existing.length) {
        await openBlankNote(existing[0].blankNote);
      } else {
        const id = await createBlankId();
        const today = new Date().toISOString().slice(0, 10);
        await openBlankNote({ id, title: `笔记本 ${today}`, paperStyle, pages: [''], updatedAt: Date.now() });
      }
    }
    await renderNotebookList();
    if (!initial) notify('已切换至笔记模式（仅显示笔记本）。');
  } else if (!initial && previous === 'notebook') {
    if (lastReadingDoc?.kind === 'file' && lastReadingDoc.file) {
      await openFile(lastReadingDoc.file, { id: lastReadingDoc.id });
    } else if (lastReadingDoc?.kind === 'demo' || source.kind === 'blank') {
      await openDemoDocument();
    }
    notify('已切换至阅读模式。');
  }
}

$('mode-reading').addEventListener('click', () => void setAppMode('reading'));
$('mode-notebook').addEventListener('click', () => void setAppMode('notebook'));
$('header-new-note').addEventListener('click', openBlankNoteDialog);

/* Floating Mini-Window (Books / Files / Notes / Images) */
const miniWin = $('mini-window');
const miniHeader = $('mini-header');
const miniBody = $('mini-body');
const miniFooter = $('mini-footer');
const miniPicker = $('mini-shelf-picker');
const miniPickerList = $('mini-shelf-list');
const miniToggleBtn = $('toggle-miniwin');
let miniDoc = null;
let miniPageNum = 1;
let miniZoom = 1;
let miniRevision = 0;
let miniSaveTimer = 0;
let miniDrag = null;
let miniView = null;
let miniAnnotations = { strokes: [], notes: [] };
let miniUndoStack = [];
let miniRedoStack = [];
let miniGesture = null;
let miniInkFrame = 0;

function miniUsesMainAnnotations() {
  return Boolean(miniDoc?.id && miniDoc.id === source.id);
}

function getMiniAnnotations() {
  return miniUsesMainAnnotations() ? annotations : miniAnnotations;
}

function loadMiniAnnotations(id) {
  miniUndoStack = [];
  miniRedoStack = [];
  miniAnnotations = { strokes: [], notes: [] };
  if (!id || id === source.id) return;
  try {
    const data = readAnnotations(id);
    if (data) miniAnnotations = { strokes: data.strokes, notes: data.notes };
  } catch {
    // Fallback to empty annotations.
  }
}

function saveMiniAnnotations() {
  if (!miniDoc?.id || miniUsesMainAnnotations()) return;
  try {
    localStorage.setItem(storageKey(miniDoc.id), JSON.stringify({
      ...miniAnnotations,
      page: miniPageNum,
      pageUpdatedAt: Date.now(),
    }));
  } catch {
    notify('浏览器存储空间不足，小窗手写批注未能保存。');
  }
}

function commitMini(next, previous) {
  if (miniUsesMainAnnotations()) {
    commit(next, previous);
    return;
  }
  activeHistoryTarget = 'mini';
  miniUndoStack.push(previous);
  if (miniUndoStack.length > 60) miniUndoStack.shift();
  miniRedoStack = [];
  miniAnnotations = next;
  drawMiniInk();
  saveMiniAnnotations();
  updateHistoryControls();
}

function resizeMiniInk() {
  if (!miniView?.ink || !miniView.sheet) return;
  const w = Math.max(1, miniView.sheet.clientWidth);
  const h = Math.max(1, miniView.sheet.clientHeight);
  const ratio = pixels(w, h, 4_000_000);
  const pw = Math.max(1, Math.round(w * ratio));
  const ph = Math.max(1, Math.round(h * ratio));
  if (miniView.ink.width !== pw) miniView.ink.width = pw;
  if (miniView.ink.height !== ph) miniView.ink.height = ph;
  miniView.dimensions = { width: w, height: h };
  drawMiniInk();
}

function drawMiniInk() {
  if (!miniView?.ink) return;
  const { ink } = miniView;
  const ctx = ink.getContext('2d');
  ctx.clearRect(0, 0, ink.width, ink.height);
  const data = getMiniAnnotations();
  for (const stroke of data.strokes) {
    if (stroke.page === miniPageNum) drawStroke(ink, ctx, stroke);
  }
  if (miniGesture?.stroke) drawStroke(ink, ctx, miniGesture.stroke);
}

function eraseMiniAt(point) {
  const data = getMiniAnnotations();
  const aspect = miniView.dimensions.height / Math.max(1, miniView.dimensions.width);
  const strokes = data.strokes.filter((stroke) => {
    if (stroke.page !== miniPageNum) return true;
    return !stroke.points.some((end, index) => {
      const start = stroke.points[Math.max(0, index - 1)];
      const proximity = stroke.width * Math.max(widthFactor(start), widthFactor(end)) / 2 + 12 / Math.max(1, miniView.sheet.clientWidth);
      return segmentDistance(point, start, end, aspect) <= proximity;
    });
  });
  if (strokes.length === data.strokes.length) return;
  if (miniUsesMainAnnotations()) {
    annotations = { ...annotations, strokes };
    for (const v of layout === 'continuous' ? visibleViews : [single]) drawInk(v);
  } else {
    miniAnnotations = { ...miniAnnotations, strokes };
  }
  drawMiniInk();
}

function scheduleMiniShapeHold(event) {
  if (!miniGesture?.stroke || miniGesture.snappedShape) return;
  clearShapeHoldTimer(miniGesture);
  miniGesture.holdOrigin = { x: event.clientX, y: event.clientY };
  const current = miniGesture;
  current.holdTimer = setTimeout(() => {
    current.holdTimer = 0;
    if (miniGesture !== current || !current.stroke || current.snappedShape || !miniView) return;
    const aspect = miniView.dimensions.height / Math.max(1, miniView.dimensions.width);
    const recognized = recognizeSmartShape(current.stroke.points, aspect);
    if (!recognized) return;
    current.snappedShape = recognized;
    current.stroke.points = recognized.points;
    drawMiniInk();
    navigator.vibrate?.(12);
    notify(`已形成规则${recognized.label}`, 1300);
  }, shapeHoldDelayMs);
}

function releaseMiniGesture() {
  if (!miniGesture) return;
  clearShapeHoldTimer(miniGesture);
  const finished = miniGesture;
  miniGesture = null;
  const inkEl = finished.ink;
  if (inkEl?.hasPointerCapture(finished.pointer)) inkEl.releasePointerCapture(finished.pointer);
  const currentData = getMiniAnnotations();
  if (finished.stroke) {
    commitMini({ ...currentData, strokes: [...currentData.strokes, finished.stroke] }, finished.previous);
  } else if (finished.previous !== currentData) {
    commitMini(currentData, finished.previous);
  }
}

function bindMiniInk(view) {
  const { ink } = view;
  ink.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || mode === 'read' || mode === 'note' || miniGesture) return;
    const point = position(event, ink);
    ink.setPointerCapture(event.pointerId);
    const prev = getMiniAnnotations();
    miniGesture = {
      ink,
      pointer: event.pointerId,
      previous: prev,
      pressureEnabled: (mode === 'pen' || mode === 'pencil') && penPressure && event.pointerType === 'pen',
      holdTimer: 0,
      holdOrigin: null,
      snappedShape: null,
    };
    if (mode === 'erase') {
      eraseMiniAt(point);
    } else {
      const brush = brushes[mode];
      miniGesture.stroke = {
        id: newAnnotationId(),
        page: miniPageNum,
        mode,
        color: currentBrushColor(mode),
        width: brush.width / Math.max(1, view.sheet.clientWidth),
        points: [strokePoint(event, ink, miniGesture.pressureEnabled)],
      };
      scheduleMiniShapeHold(event);
      drawMiniInk();
    }
  });
  ink.addEventListener('pointermove', (event) => {
    if (miniGesture?.ink !== ink || miniGesture.pointer !== event.pointerId) return;
    if (!miniGesture.stroke) {
      eraseMiniAt(position(event, ink));
      return;
    }
    if (miniGesture.snappedShape) {
      if (miniGesture.snappedShape.kind === 'line') {
        const aspect = view.dimensions.height / Math.max(1, view.dimensions.width);
        const p = position(event, ink);
        const end2D = snapAxisEndpoint(miniGesture.snappedShape.start2D, { x: p.x, y: p.y * aspect });
        miniGesture.stroke.points = toNormalizedPoints(sampleSegment2D(miniGesture.snappedShape.start2D, end2D, 14), aspect);
        if (!miniInkFrame) miniInkFrame = requestAnimationFrame(() => {
          miniInkFrame = 0;
          drawMiniInk();
        });
      }
      return;
    }
    const events = event.getCoalescedEvents?.() ?? [];
    for (const item of events.length ? events : [event]) {
      const { points } = miniGesture.stroke;
      const last = points.at(-1);
      const pt = strokePoint(item, ink, miniGesture.pressureEnabled, last.pressure);
      const dist = Math.hypot((pt.x - last.x) * view.sheet.clientWidth, (pt.y - last.y) * view.sheet.clientHeight);
      if (dist >= .65 || Math.abs((pt.pressure ?? .5) - (last.pressure ?? .5)) >= .04) points.push(pt);
    }
    if (!miniGesture.holdOrigin || Math.hypot(event.clientX - miniGesture.holdOrigin.x, event.clientY - miniGesture.holdOrigin.y) > 7) {
      scheduleMiniShapeHold(event);
    }
    if (!miniInkFrame) miniInkFrame = requestAnimationFrame(() => {
      miniInkFrame = 0;
      drawMiniInk();
    });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    ink.addEventListener(type, (event) => {
      if (miniGesture?.ink !== ink || miniGesture.pointer !== event.pointerId) return;
      if (type === 'pointerup' && miniGesture.stroke && !miniGesture.snappedShape) {
        const { points } = miniGesture.stroke;
        const last = points.at(-1);
        points.push(strokePoint(event, ink, miniGesture.pressureEnabled, last.pressure));
      }
      releaseMiniGesture();
    });
  }
}

function mountMiniSheet(contentNode, { fullDoc = false } = {}) {
  if (miniGesture) releaseMiniGesture();
  const sheetEl = element('div', 'mini-sheet' + (fullDoc ? ' mini-sheet-doc' : ''));
  sheetEl.dataset.mode = mode;
  const inkEl = element('canvas', 'ink mini-ink');
  inkEl.setAttribute('aria-label', '小窗手写批注层');
  sheetEl.append(contentNode, inkEl);
  miniBody.replaceChildren(sheetEl);
  miniView = { sheet: sheetEl, ink: inkEl, dimensions: { width: 1, height: 1 } };
  bindMiniInk(miniView);
  requestAnimationFrame(resizeMiniInk);
}

async function loadPdfDocument(data) {
  const offline = globalThis.yebianOfflinePdf;
  const vendor = offline ? null : new URL('./vendor/', import.meta.url);
  if (!pdfModule) {
    pdfModule = (offline ? import(offline.module) : import('./vendor/pdf.min.mjs')).then((library) => {
      library.GlobalWorkerOptions.workerSrc = offline?.worker ?? new URL('pdf.worker.min.mjs', vendor).href;
      return library;
    }).catch((error) => { pdfModule = null; throw error; });
  }
  const lib = await pdfModule;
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
  return lib.getDocument({ data, cMapPacked: true, ...builtInPdfAssets }).promise;
}

function disposeMiniDoc() {
  if (miniGesture) releaseMiniGesture();
  miniView = null;
  if (!miniDoc) return;
  if (miniDoc.url) URL.revokeObjectURL(miniDoc.url);
  if (miniDoc.pdf) void miniDoc.pdf.loadingTask.destroy().catch(() => {});
  miniDoc = null;
}

function setMiniVisible(show) {
  miniWin.hidden = !show;
  miniToggleBtn.setAttribute('aria-pressed', String(show));
  if (!show) {
    miniPicker.hidden = true;
    $('mini-pick-shelf').setAttribute('aria-expanded', 'false');
  }
}

function updateMiniFooter() {
  if (!miniDoc) {
    miniFooter.hidden = true;
    return;
  }
  miniFooter.hidden = false;
  $('mini-page-info').textContent = `${miniPageNum} / ${miniDoc.count}`;
  $('mini-prev').disabled = miniPageNum <= 1;
  $('mini-next').disabled = miniPageNum >= miniDoc.count;
  $('mini-add-page').hidden = miniDoc.kind !== 'blank';
  $('mini-zoom-label').textContent = `${Math.round(miniZoom * 100)}%`;
  $('mini-zoom-out').disabled = miniZoom <= 0.5;
  $('mini-zoom-in').disabled = miniZoom >= 2.2;
}

async function renderMiniContent() {
  const rev = ++miniRevision;
  if (!miniDoc) return;
  $('mini-title').textContent = miniDoc.title;
  $('mini-title').title = miniDoc.title;
  $('mini-badge').textContent = miniDoc.label;
  $('mini-badge').hidden = false;
  updateMiniFooter();

  if (miniDoc.kind === 'image') {
    const img = element('img');
    img.src = miniDoc.url;
    img.alt = miniDoc.title;
    img.style.width = `${Math.round(Math.max(160, (miniBody.clientWidth - 28) * miniZoom))}px`;
    img.addEventListener('load', resizeMiniInk, { once: true });
    mountMiniSheet(img);
    return;
  }

  if (miniDoc.kind === 'text') {
    const box = element('div', 'mini-text-doc');
    box.style.fontSize = `${Math.round(14 * miniZoom)}px`;
    const lines = miniDoc.pages[miniPageNum - 1] ?? [];
    box.textContent = lines.map((line) => line.text).join('\n');
    mountMiniSheet(box, { fullDoc: true });
    return;
  }

  if (miniDoc.kind === 'blank') {
    const editor = element('textarea', 'mini-note-editor');
    editor.style.fontSize = `${Math.round(15 * miniZoom)}px`;
    editor.value = miniDoc.blankNote.pages[miniPageNum - 1] ?? '';
    editor.placeholder = '在小窗中自由记录文字，或直接选用上方画笔手写…';
    editor.addEventListener('input', () => {
      miniDoc.blankNote.pages[miniPageNum - 1] = editor.value;
      clearTimeout(miniSaveTimer);
      miniSaveTimer = setTimeout(() => {
        if (miniDoc?.kind !== 'blank') return;
        miniDoc.blankNote.updatedAt = Date.now();
        void library.rememberBlankNote(miniDoc.blankNote);
      }, 400);
    });
    mountMiniSheet(editor, { fullDoc: true });
    return;
  }

  if (miniDoc.kind === 'pdf') {
    miniBody.replaceChildren(element('p', 'empty-notes', '正在渲染页面…'));
    try {
      const pdfPage = await miniDoc.pdf.getPage(miniPageNum);
      if (rev !== miniRevision || !miniDoc) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const targetWidth = Math.max(180, (miniBody.clientWidth - 28) * miniZoom);
      const cssScale = targetWidth / base.width;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const vp = pdfPage.getViewport({ scale: cssScale * dpr });
      const canvas = element('canvas');
      canvas.width = Math.max(1, Math.ceil(vp.width));
      canvas.height = Math.max(1, Math.ceil(vp.height));
      canvas.style.width = `${Math.round(targetWidth)}px`;
      canvas.style.height = `${Math.round(base.height * cssScale)}px`;
      await pdfPage.render({ canvas, viewport: vp }).promise;
      if (rev !== miniRevision) return;
      mountMiniSheet(canvas);
    } catch {
      if (rev === miniRevision) miniBody.replaceChildren(element('p', 'empty-notes', '小窗页面渲染失败。'));
    }
  }
}

async function openFileInMiniWindow(file, { saveToShelf = true, id: knownId = null } = {}) {
  if (!file) return;
  setMiniVisible(true);
  miniPicker.hidden = true;
  $('mini-pick-shelf').setAttribute('aria-expanded', 'false');
  const ext = file.name.split('.').pop().toLowerCase();
  const isPdf = ext === 'pdf' || file.type === 'application/pdf';
  const isRichDoc = richDocExts.has(ext) || file.type === 'application/epub+zip' || file.type === 'text/html';
  const isText = ['txt', 'md', 'markdown'].includes(ext) || file.type === 'text/plain' || file.type === 'text/markdown';
  const isImage = file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'svg'].includes(ext);
  if (!isPdf && !isRichDoc && !isText && !isImage) {
    notify('小窗支持打开 PDF、EPUB、MOBI、DOCX、TXT、Markdown、HTML、RTF、图片或空白笔记。');
    return;
  }
  miniBody.replaceChildren(element('p', 'empty-notes', '正在打开…'));
  try {
    const data = await file.arrayBuffer();
    const docId = knownId ?? hex(await digest(data));
    let next;
    let cover = null;
    if (isPdf) {
      const pdf = await loadPdfDocument(new Uint8Array(data));
      next = { id: docId, kind: 'pdf', title: file.name, label: 'PDF', count: pdf.numPages, pdf };
      if (saveToShelf) {
        void library.remember(file, docId, 'PDF').then(() => generatePdfCover(pdf).then((c) => c && library.saveCover(docId, c)));
      }
    } else if (isImage) {
      const url = URL.createObjectURL(file);
      const pic = new Image();
      pic.src = url;
      await pic.decode();
      cover = generateImageCover(pic);
      next = { id: docId, kind: 'image', title: file.name, label: '图片', count: 1, url };
      if (saveToShelf) {
        void library.remember(file, docId, '图片', cover);
      }
    } else if (isRichDoc) {
      const parsed = await parseRichDocument(ext, file, data);
      next = { id: docId, kind: 'text', title: file.name, label: parsed.label, count: parsed.pages.length, pages: parsed.pages };
      if (saveToShelf) {
        void library.remember(file, docId, parsed.label, parsed.cover ?? null);
      }
    } else {
      const markdown = ext !== 'txt' && ['md', 'markdown'].includes(ext);
      const pages = parseText(decodeSmartText(data), markdown);
      const label = markdown ? 'MD' : 'TXT';
      next = { id: docId, kind: 'text', title: file.name, label, count: pages.length, pages };
      if (saveToShelf) {
        void library.remember(file, docId, label);
      }
    }
    disposeMiniDoc();
    miniDoc = next;
    miniPageNum = 1;
    miniZoom = 1;
    loadMiniAnnotations(docId);
    await renderMiniContent();
  } catch {
    miniBody.replaceChildren(element('p', 'empty-notes', '无法在小窗中打开该文件。'));
  }
}

async function openBlankInMiniWindow(blankNote) {
  setMiniVisible(true);
  miniPicker.hidden = true;
  $('mini-pick-shelf').setAttribute('aria-expanded', 'false');
  disposeMiniDoc();
  const pages = Array.isArray(blankNote.pages) && blankNote.pages.length ? [...blankNote.pages] : [''];
  miniDoc = {
    id: blankNote.id,
    kind: 'blank',
    title: blankNote.title || '未命名笔记',
    label: '笔记',
    count: pages.length,
    blankNote: { ...blankNote, pages },
  };
  miniPageNum = 1;
  miniZoom = 1;
  loadMiniAnnotations(blankNote.id);
  await renderMiniContent();
}

async function openRecordInMiniWindow(record) {
  if (record.blankNote) await openBlankInMiniWindow(record.blankNote);
  else if (record.file) await openFileInMiniWindow(record.file, { saveToShelf: false, id: record.id });
  else notify('该条目仅包含导入的批注，未附带原文件。');
}

async function toggleMiniShelfPicker() {
  const willShow = miniPicker.hidden;
  miniPicker.hidden = !willShow;
  $('mini-pick-shelf').setAttribute('aria-expanded', String(willShow));
  if (!willShow) return;
  miniPickerList.replaceChildren(element('li', 'empty-notes', '正在读取书架…'));
  try {
    const files = (await library.listAll()).filter((r) => r.file || r.blankNote);
    if (!files.length) {
      miniPickerList.replaceChildren(element('li', 'empty-notes', '书架暂无可打开的文件，可点击上方上传打开本地文件。'));
      return;
    }
    miniPickerList.replaceChildren(...files.map((rec) => {
      const li = element('li');
      const btn = element('button', 'mini-shelf-item');
      btn.type = 'button';
      btn.append(element('span', '', rec.name), element('span', 'file-type', rec.blankNote ? '笔记' : rec.label));
      btn.addEventListener('click', () => void openRecordInMiniWindow(rec));
      li.append(btn);
      return li;
    }));
  } catch {
    miniPickerList.replaceChildren(element('li', 'empty-notes', '无法读取书架列表。'));
  }
}

miniToggleBtn.addEventListener('click', () => setMiniVisible(miniWin.hidden));
$('mini-close').addEventListener('click', () => setMiniVisible(false));
$('mini-pick-shelf').addEventListener('click', () => void toggleMiniShelfPicker());
$('mini-empty-shelf').addEventListener('click', () => void toggleMiniShelfPicker());
$('mini-picker-close').addEventListener('click', () => {
  miniPicker.hidden = true;
  $('mini-pick-shelf').setAttribute('aria-expanded', 'false');
});
for (const id of ['mini-open-file', 'mini-empty-file']) {
  $(id).addEventListener('click', () => $('mini-file-input').click());
}
$('mini-file-input').addEventListener('change', (event) => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file) void openFileInMiniWindow(file);
});
for (const id of ['mini-new-note', 'mini-empty-note']) {
  $(id).addEventListener('click', async () => {
    const idStr = await createBlankId();
    const today = new Date().toISOString().slice(0, 10);
    const note = { id: idStr, title: `随手笔记 ${today}`, paperStyle, pages: [''], updatedAt: Date.now() };
    void library.rememberBlankNote(note);
    await openBlankInMiniWindow(note);
  });
}
$('mini-save').addEventListener('click', () => void saveAllNow());
$('mini-add-page').addEventListener('click', async () => {
  if (!miniDoc || miniDoc.kind !== 'blank') return;
  miniDoc.blankNote.pages.push('');
  if (Array.isArray(miniDoc.blankNote.pagePapers)) {
    miniDoc.blankNote.pagePapers.push(miniDoc.blankNote.paperStyle || paperStyle);
  }
  miniDoc.count = miniDoc.blankNote.pages.length;
  miniPageNum = miniDoc.count;
  void library.rememberBlankNote(miniDoc.blankNote);
  if (source.kind === 'blank' && source.id === miniDoc.id) {
    source.blankNote.pages = [...miniDoc.blankNote.pages];
    source.count = source.blankNote.pages.length;
    $('delete-blank-page').disabled = source.count <= 1;
    renderPageList();
  }
  await renderMiniContent();
  notify(`小窗笔记已新增第 ${miniPageNum} 页。`);
});
$('mini-prev').addEventListener('click', () => {
  if (!miniDoc || miniPageNum <= 1) return;
  miniPageNum--;
  void renderMiniContent();
});
$('mini-next').addEventListener('click', () => {
  if (!miniDoc || miniPageNum >= miniDoc.count) return;
  miniPageNum++;
  void renderMiniContent();
});
$('mini-zoom-out').addEventListener('click', () => {
  miniZoom = clamp(Math.round((miniZoom - 0.15) * 100) / 100, 0.5, 2.2);
  void renderMiniContent();
});
$('mini-zoom-in').addEventListener('click', () => {
  miniZoom = clamp(Math.round((miniZoom + 0.15) * 100) / 100, 0.5, 2.2);
  void renderMiniContent();
});

miniHeader.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button, input')) return;
  const rect = miniWin.getBoundingClientRect();
  miniDrag = { pointer: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
  miniWin.style.left = `${rect.left}px`;
  miniWin.style.top = `${rect.top}px`;
  miniWin.style.right = 'auto';
  miniWin.classList.add('dragging');
  miniHeader.setPointerCapture(event.pointerId);
});
miniHeader.addEventListener('pointermove', (event) => {
  if (miniDrag?.pointer !== event.pointerId) return;
  const maxX = Math.max(0, window.innerWidth - miniWin.offsetWidth);
  const maxY = Math.max(0, window.innerHeight - 44);
  miniWin.style.left = `${clamp(event.clientX - miniDrag.offsetX, 0, maxX)}px`;
  miniWin.style.top = `${clamp(event.clientY - miniDrag.offsetY, 0, maxY)}px`;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  miniHeader.addEventListener(type, (event) => {
    if (miniDrag?.pointer !== event.pointerId) return;
    if (miniHeader.hasPointerCapture(event.pointerId)) miniHeader.releasePointerCapture(event.pointerId);
    miniDrag = null;
    miniWin.classList.remove('dragging');
  });
}
new ResizeObserver(() => {
  if (!miniWin.hidden && miniView) resizeMiniInk();
}).observe(miniBody);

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
  const article = documentSource.kind === 'demo'
    ? renderSample(number)
    : documentSource.kind === 'blank'
      ? renderBlankExportPage(documentSource, number)
      : renderTextPage(documentSource, number);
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

/* Appearance: Paper Styles & Low-Saturation Nature Reading Backgrounds */
const paperStyleKey = 'yebian:paper-style';
const readingBgKey = 'yebian:reading-bg';
const paperStyles = [
  { id: 'plain', label: '素白', preview: 'paper-plain' },
  { id: 'lined', label: '横线', preview: 'paper-lined' },
  { id: 'grid', label: '方格', preview: 'paper-grid' },
  { id: 'dot', label: '点阵', preview: 'paper-dot' },
  { id: 'cornell', label: '康奈尔', preview: 'paper-cornell' },
  { id: 'botanical-leaf', label: '银杏叶', preview: 'paper-botanical-leaf' },
  { id: 'botanical-bamboo', label: '竹影笺', preview: 'paper-botanical-bamboo' },
  { id: 'fauna-crane', label: '松鹤留白', preview: 'paper-fauna-crane' },
];
const readingBackgrounds = [
  { id: 'botanical-fern', label: '蕨叶晨雾', color: '#ecf1eb' },
  { id: 'botanical-ginkgo', label: '秋杏素笺', color: '#f2efe7' },
  { id: 'fauna-birds', label: '林间飞鸟', color: '#ebf0f2' },
  { id: 'fauna-deer', label: '静谧鹿林', color: '#efede7' },
  { id: 'botanical-lotus', label: '荷塘微风', color: '#eaf1ed' },
  { id: 'solid-mist', label: '浅灰纯色', color: '#eff1ee' },
  { id: 'solid-warm', label: '暖米纯色', color: '#f3eee4' },
];

let paperStyle = 'plain';
let readingBg = 'botanical-fern';
try {
  const savedPaper = localStorage.getItem(paperStyleKey);
  if (paperStyles.some((item) => item.id === savedPaper)) paperStyle = savedPaper;
  const savedBg = localStorage.getItem(readingBgKey);
  if (readingBackgrounds.some((item) => item.id === savedBg)) readingBg = savedBg;
} catch {
  // Session-only preference.
}

function setPaperStyle(next, { skipBlankSave = false } = {}) {
  if (!paperStyles.some((item) => item.id === next)) return;
  paperStyle = next;
  document.body.dataset.paper = next;
  try { localStorage.setItem(paperStyleKey, next); } catch { /* ignore */ }
  document.querySelectorAll('#paper-style-grid .style-chip').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.style === next));
  });
  const classNames = paperStyles.map((item) => `paper-${item.id}`);
  document.querySelectorAll('.blank-page, .text-page').forEach((node) => {
    node.classList.remove(...classNames);
    node.classList.add(`paper-${next}`);
  });
  if (source.kind === 'blank' && !skipBlankSave) {
    source.blankNote.paperStyle = next;
    const papers = ensureBlankPagePapers();
    papers[page - 1] = next;
    setUnsavedState(true);
    scheduleBlankNoteSave(source);
  }
}

function setReadingBg(next) {
  if (!readingBackgrounds.some((item) => item.id === next)) return;
  readingBg = next;
  document.body.dataset.readingBg = next;
  try { localStorage.setItem(readingBgKey, next); } catch { /* ignore */ }
  document.querySelectorAll('#reading-bg-grid .style-chip').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.bg === next));
  });
}

function initAppearanceControls() {
  const paperGrid = $('paper-style-grid');
  paperGrid.replaceChildren(...paperStyles.map((item) => {
    const btn = element('button', 'style-chip');
    btn.type = 'button';
    btn.dataset.style = item.id;
    btn.setAttribute('aria-pressed', String(item.id === paperStyle));
    const preview = element('span', `style-preview ${item.preview}`);
    btn.append(preview, element('span', '', item.label));
    btn.addEventListener('click', () => setPaperStyle(item.id));
    return btn;
  }));

  const bgGrid = $('reading-bg-grid');
  bgGrid.replaceChildren(...readingBackgrounds.map((item) => {
    const btn = element('button', 'style-chip');
    btn.type = 'button';
    btn.dataset.bg = item.id;
    btn.setAttribute('aria-pressed', String(item.id === readingBg));
    const preview = element('span', 'style-preview');
    preview.style.backgroundColor = item.color;
    btn.append(preview, element('span', '', item.label));
    btn.addEventListener('click', () => setReadingBg(item.id));
    return btn;
  }));

  document.body.dataset.paper = paperStyle;
  document.body.dataset.readingBg = readingBg;
}

/* Scientific Eye-Care Mode (Visual Ergonomics + 20-20-20 Rule) */
const eyecareKey = 'yebian:eyecare';
const eyecarePresets = [
  { id: 'off', label: '关闭', color: '#ffffff', warmth: 0, brightness: 100 },
  { id: 'sage', label: '豆沙绿护眼', color: '#dcead9', warmth: 8, brightness: 96 },
  { id: 'sepia', label: '羊皮纸暖光', color: '#f3e7cf', warmth: 22, brightness: 94 },
  { id: 'night', label: '夜间低眩光', color: '#27302a', warmth: 16, brightness: 86 },
];
let eyecareState = { preset: 'off', warmth: 0, brightness: 100, timer202020: false };
try {
  const saved = JSON.parse(localStorage.getItem(eyecareKey));
  if (saved && eyecarePresets.some((p) => p.id === saved.preset)) {
    eyecareState = {
      preset: saved.preset,
      warmth: clamp(Number(saved.warmth) || 0, 0, 50),
      brightness: clamp(Number(saved.brightness) || 100, 70, 100),
      timer202020: Boolean(saved.timer202020),
    };
  }
} catch {
  // Session-only preference.
}

let restWorkInterval = 0;
let restBreakInterval = 0;
let restRemainingWork = 20 * 60;
let restRemainingBreak = 20;

function formatClock(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function stopRestTimer() {
  clearInterval(restWorkInterval);
  clearInterval(restBreakInterval);
  restWorkInterval = 0;
  restBreakInterval = 0;
  $('rest-banner').hidden = true;
  $('eyecare-countdown').hidden = true;
}

function startRestBreak() {
  clearInterval(restWorkInterval);
  restWorkInterval = 0;
  restRemainingBreak = 20;
  $('rest-seconds').textContent = String(restRemainingBreak);
  $('rest-banner').hidden = false;
  restBreakInterval = setInterval(() => {
    restRemainingBreak--;
    if (restRemainingBreak <= 0) {
      clearInterval(restBreakInterval);
      restBreakInterval = 0;
      $('rest-banner').hidden = true;
      if (eyecareState.timer202020) startRestWorkCycle();
    } else {
      $('rest-seconds').textContent = String(restRemainingBreak);
    }
  }, 1000);
}

function startRestWorkCycle() {
  stopRestTimer();
  restRemainingWork = 20 * 60;
  $('eyecare-countdown').textContent = formatClock(restRemainingWork);
  $('eyecare-countdown').hidden = false;
  if (document.hidden) return;
  restWorkInterval = setInterval(() => {
    restRemainingWork--;
    if (restRemainingWork <= 0) {
      startRestBreak();
    } else if (!$('eyecare-popover').hidden) {
      $('eyecare-countdown').textContent = formatClock(restRemainingWork);
    }
  }, 1000);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Release timers completely when Android app is backgrounded to avoid CPU wakeups.
    clearInterval(restWorkInterval);
    clearInterval(restBreakInterval);
    restWorkInterval = 0;
    restBreakInterval = 0;
    return;
  }
  if (eyecareState.timer202020 && !restWorkInterval && !restBreakInterval) {
    if ($('rest-banner').hidden) {
      $('eyecare-countdown').textContent = formatClock(restRemainingWork);
      restWorkInterval = setInterval(() => {
        restRemainingWork--;
        if (restRemainingWork <= 0) startRestBreak();
        else if (!$('eyecare-popover').hidden) $('eyecare-countdown').textContent = formatClock(restRemainingWork);
      }, 1000);
    }
  }
});

function saveEyecare() {
  try { localStorage.setItem(eyecareKey, JSON.stringify(eyecareState)); } catch { /* ignore */ }
}

function applyEyecare() {
  document.body.dataset.eyecare = eyecareState.preset;
  document.body.classList.toggle('ec-dimmed', eyecareState.brightness < 100);
  const warmthAlpha = (eyecareState.warmth / 100) * 0.62;
  document.documentElement.style.setProperty('--ec-warmth', warmthAlpha.toFixed(3));
  document.documentElement.style.setProperty('--ec-brightness', (eyecareState.brightness / 100).toFixed(2));
  $('eyecare-overlay').hidden = eyecareState.warmth <= 0;
  $('eyecare-warmth').value = eyecareState.warmth;
  $('eyecare-warmth-value').textContent = `${eyecareState.warmth}%`;
  $('eyecare-brightness').value = eyecareState.brightness;
  $('eyecare-brightness-value').textContent = `${eyecareState.brightness}%`;
  $('eyecare-202020').checked = eyecareState.timer202020;

  const activePreset = eyecarePresets.find((p) => p.id === eyecareState.preset);
  const isActive = eyecareState.preset !== 'off' || eyecareState.warmth > 0 || eyecareState.brightness < 100 || eyecareState.timer202020;
  $('eyecare-badge').textContent = isActive ? (activePreset && activePreset.id !== 'off' ? activePreset.label : '自定义护眼') : '未开启';
  $('toggle-eyecare').setAttribute('aria-pressed', String(isActive));
  document.querySelectorAll('#eyecare-preset-grid .eyecare-preset').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === eyecareState.preset));
  });
}

function initEyecareControls() {
  const grid = $('eyecare-preset-grid');
  grid.replaceChildren(...eyecarePresets.map((preset) => {
    const btn = element('button', 'eyecare-preset');
    btn.type = 'button';
    btn.dataset.preset = preset.id;
    const dot = element('span', 'eyecare-dot');
    dot.style.backgroundColor = preset.color;
    btn.append(dot, element('span', '', preset.label));
    btn.addEventListener('click', () => {
      eyecareState.preset = preset.id;
      eyecareState.warmth = preset.warmth;
      eyecareState.brightness = preset.brightness;
      applyEyecare();
      saveEyecare();
    });
    return btn;
  }));

  $('eyecare-warmth').addEventListener('input', (event) => {
    eyecareState.warmth = Number(event.target.value);
    applyEyecare();
    saveEyecare();
  });
  $('eyecare-brightness').addEventListener('input', (event) => {
    eyecareState.brightness = Number(event.target.value);
    applyEyecare();
    saveEyecare();
  });
  $('eyecare-202020').addEventListener('change', (event) => {
    eyecareState.timer202020 = event.target.checked;
    if (eyecareState.timer202020) startRestWorkCycle();
    else stopRestTimer();
    applyEyecare();
    saveEyecare();
  });
  $('rest-dismiss').addEventListener('click', () => {
    $('rest-banner').hidden = true;
    clearInterval(restBreakInterval);
    restBreakInterval = 0;
    if (eyecareState.timer202020) startRestWorkCycle();
  });

  applyEyecare();
  if (eyecareState.timer202020) startRestWorkCycle();
}

function closePopovers() {
  for (const [btnId, popId] of [['toggle-appearance', 'appearance-popover'], ['toggle-eyecare', 'eyecare-popover']]) {
    $(popId).hidden = true;
    $(btnId).setAttribute('aria-expanded', 'false');
  }
}

for (const [btnId, popId] of [['toggle-appearance', 'appearance-popover'], ['toggle-eyecare', 'eyecare-popover']]) {
  $(btnId).addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = $(popId).hidden;
    closePopovers();
    $(popId).hidden = !willOpen;
    $(btnId).setAttribute('aria-expanded', String(willOpen));
  });
}

document.addEventListener('pointerdown', (event) => {
  if (!$('appearance-popover').hidden || !$('eyecare-popover').hidden) {
    if (!event.target.closest('#appearance-popover, #eyecare-popover, #toggle-appearance, #toggle-eyecare')) {
      closePopovers();
    }
  }
});

initAppearanceControls();
initEyecareControls();

function isOverlayPanelMode() {
  return readingFullscreen || matchMedia('(max-width: 820px)').matches;
}

function syncSidebars() {
  document.body.classList.toggle('pages-collapsed', pagesCollapsed);
  document.body.classList.toggle('notes-collapsed', notesCollapsed);
  if (isOverlayPanelMode()) {
    $('toggle-pages').setAttribute('aria-expanded', String($('pages-panel').classList.contains('open')));
    $('toggle-notes').setAttribute('aria-expanded', String($('notes-panel').classList.contains('open')));
  } else {
    $('toggle-pages').setAttribute('aria-expanded', String(!pagesCollapsed));
    $('toggle-notes').setAttribute('aria-expanded', String(!notesCollapsed));
  }
}

function closeMobilePanels() {
  for (const panel of ['pages-panel', 'notes-panel']) $(panel).classList.remove('open');
  syncSidebars();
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
  document.body.classList.toggle('ui-hidden', fullscreenZen);
  zenToggle.setAttribute('aria-pressed', String(fullscreenZen));
  zenReveal.hidden = !fullscreenZen;
  fullscreenToggle.setAttribute('aria-label', fullscreenLabel);
  fullscreenToggle.setAttribute('aria-pressed', String(readingFullscreen));
  fullscreenToggle.title = `${fullscreenLabel} (F)`;
  fullscreenToggle.firstElementChild.innerHTML = icon(readingFullscreen ? 'collapse' : 'expand');
  syncSidebars();
}

function setToolbarHidden(hidden) {
  if (hidden) {
    clearToolbarDrag();
    closeMobilePanels();
    closePopovers();
  }
  if (readingFullscreen) fullscreenToolbarHidden = hidden;
  else {
    toolbarHidden = hidden;
    try { localStorage.setItem(toolbarKey, String(hidden)); } catch { /* Session-only preference. */ }
  }
  syncReadingDisplay();
}

function setFullscreenZen(enabled) {
  fullscreenZen = enabled;
  if (enabled) {
    clearToolbarDrag();
    closeMobilePanels();
    closePopovers();
    viewControls.hidden = true;
    notify('已隐藏全部 UI · 可继续阅读或手写，按 U / Esc 或轻触右上角恢复显示。', 3600);
  }
  syncReadingDisplay();
}

function setReadingFullscreen(enabled) {
  clearPendingPageTap();
  clearToolbarDrag();
  closeMobilePanels();
  closePopovers();
  viewControls.hidden = true;
  if (enabled) {
    fullscreenToolbarHidden = false;
  }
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
  closePopovers();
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
    closePopovers();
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
zenToggle.addEventListener('click', () => setFullscreenZen(!fullscreenZen));
zenReveal.addEventListener('click', () => setFullscreenZen(false));
fullscreenToggle.addEventListener('click', () => void toggleFullscreen());
syncReadingDisplay();

function toggleSidebar(side) {
  const panelId = side === 'pages' ? 'pages-panel' : 'notes-panel';
  if (isOverlayPanelMode()) {
    const willOpen = !$(panelId).classList.contains('open');
    closeMobilePanels();
    $(panelId).classList.toggle('open', willOpen);
    syncSidebars();
    return;
  }
  if (side === 'pages') {
    pagesCollapsed = !pagesCollapsed;
    try { localStorage.setItem(pagesHiddenKey, String(pagesCollapsed)); } catch { /* ignore */ }
  } else {
    notesCollapsed = !notesCollapsed;
    try { localStorage.setItem(notesHiddenKey, String(notesCollapsed)); } catch { /* ignore */ }
  }
  syncSidebars();
}

$('toggle-pages').addEventListener('click', () => toggleSidebar('pages'));
$('toggle-notes').addEventListener('click', () => toggleSidebar('notes'));
$('collapse-pages').addEventListener('click', () => {
  if (isOverlayPanelMode()) closeMobilePanels();
  else {
    pagesCollapsed = true;
    try { localStorage.setItem(pagesHiddenKey, 'true'); } catch { /* ignore */ }
    syncSidebars();
  }
});
$('collapse-notes').addEventListener('click', () => {
  if (isOverlayPanelMode()) closeMobilePanels();
  else {
    notesCollapsed = true;
    try { localStorage.setItem(notesHiddenKey, 'true'); } catch { /* ignore */ }
    syncSidebars();
  }
});
matchMedia('(max-width: 820px)').addEventListener('change', syncSidebars);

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
  return !fullscreenZen && !suppressPageTap && !event.target.closest('button, a, input, textarea, select, .ink, .tool-popover, .zen-reveal') && !window.getSelection()?.toString();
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
  const brush = mode === 'pen' || mode === 'pencil' || mode === 'marker' || mode === 'erase';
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
  if (!noteDialog.open && !blankNoteDialog.open && !pageEditDialog.open && !library.isOpen && !exportDialog.open && !importPreview.open) void openFile(event.dataTransfer.files[0]);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toolbarDrag) {
    clearToolbarDrag();
    return;
  }
  if (event.key === 'Escape' && library.isOpen) {
    library.close();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    void saveAllNow();
    return;
  }
  if (noteDialog.open || blankNoteDialog.open || pageEditDialog.open || library.isOpen || exportDialog.open || importPreview.open || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
    event.preventDefault();
    historyMove(key === 'z' && !event.shiftKey);
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (key === 't' || key === 'f' || key === 'u') {
    event.preventDefault();
    if (!event.repeat) {
      if (key === 't') setToolbarHidden(!annotationTools.hidden);
      else if (key === 'f') void toggleFullscreen();
      else setFullscreenZen(!fullscreenZen);
    }
    return;
  }
  const shortcuts = { v: 'read', p: 'pen', c: 'pencil', h: 'marker', e: 'erase', n: 'note' };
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
    if (!$('appearance-popover').hidden || !$('eyecare-popover').hidden) closePopovers();
    else if (fullscreenZen) setFullscreenZen(false);
    else if (readingFullscreen) void toggleFullscreen();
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
if (appMode === 'notebook') {
  void setAppMode('notebook', { initial: true });
} else {
  document.body.dataset.appMode = 'reading';
  void showPage();
}
