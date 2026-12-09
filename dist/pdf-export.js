const noteFont = '15px system-ui, "Noto Sans CJK SC", sans-serif';
const noteLine = 22;
const margin = 17;

function createPdf() {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  const pages = [];
  let length = 0;

  function append(value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(bytes);
    length += bytes.size ?? bytes.byteLength;
  }

  function object(id, ...contents) {
    offsets[id] = length;
    append(id + ' 0 obj\n');
    for (const content of contents) append(content);
    append('\nendobj\n');
  }

  append('%PDF-1.4\n');
  append(new Uint8Array([37, 226, 227, 207, 211, 10]));

  return {
    addPage(jpeg, canvas, width, height) {
      const id = 3 + pages.length * 3;
      const w = width.toFixed(3);
      const h = height.toFixed(3);
      const stream = 'q\n' + w + ' 0 0 ' + h + ' 0 0 cm\n/Image Do\nQ\n';
      object(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h +
        '] /Resources << /XObject << /Image ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>');
      object(id + 1, '<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.size + ' >>\nstream\n', jpeg, '\nendstream');
      object(id + 2, '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream');
      pages.push(id + ' 0 R');
    },
    finish() {
      object(1, '<< /Type /Catalog /Pages 2 0 R >>');
      object(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.join(' ') + '] >>');
      const xref = length;
      append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
      for (let id = 1; id < offsets.length; id++) append(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
      append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      return new Blob(chunks, { type: 'application/pdf' });
    },
  };
}

function jpegFrom(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((file) => {
      if (file?.type === 'image/jpeg') resolve(file);
      else reject(new Error('无法将页面编码为 PDF 图像。'));
    }, 'image/jpeg', .95);
  });
}

function documentCanvas(width, height) {
  // Render one page at a time to stay within mobile canvas limits.
  const factor = Math.min(2, 2500 / Math.max(width, height), Math.sqrt(4_500_000 / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * factor));
  canvas.height = Math.max(1, Math.round(height * factor));
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('设备没有足够的空间绘制 PDF。');
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

function glyphs(text) {
  return segmenter ? Array.from(segmenter.segment(text), ({ segment }) => segment) : Array.from(text);
}

const segmenter = globalThis.Intl?.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

function wrapNote(text, width, measure) {
  const lines = [];
  for (const paragraph of text.split(/\r\n|\r|\n/)) {
    let line = '';
    for (const glyph of glyphs(paragraph)) {
      if (line && measure.measureText(line + glyph).width > width) {
        lines.push(line);
        line = '';
      }
      line += glyph;
    }
    lines.push(line);
  }
  return lines;
}

function notePanels(notes, width, height, measure) {
  if (!notes.length) return [];
  measure.font = noteFont;
  const lineBudget = Math.max(1, Math.floor((height - 68) / noteLine));
  const panels = [[]];
  let remaining = lineBudget;
  for (const { note, number } of notes) {
    const lines = wrapNote(note.text, width - margin * 2, measure);
    let start = 0;
    while (start < lines.length) {
      if (remaining < 2) {
        panels.push([]);
        remaining = lineBudget;
      }
      const end = Math.min(lines.length, start + remaining - 1);
      panels.at(-1).push({ label: String(number) + (start ? '（续）' : ''), lines: lines.slice(start, end) });
      remaining -= end - start + 1;
      start = end;
    }
  }
  return panels;
}

function paintNotePanel(context, x, width, height, notes, title) {
  context.fillStyle = '#f5f8f4';
  context.fillRect(x, 0, width, height);
  context.fillStyle = '#cad9ce';
  context.fillRect(x, 0, 1, height);
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillStyle = '#214733';
  context.font = '600 ' + noteFont;
  context.fillText(title, x + margin, 22);
  let y = 58;
  for (const note of notes) {
    context.fillStyle = '#2b684b';
    context.font = '700 ' + noteFont;
    context.fillText(note.label, x + margin, y);
    y += noteLine;
    context.fillStyle = '#25372d';
    context.font = noteFont;
    for (const line of note.lines) {
      context.fillText(line, x + margin, y);
      y += noteLine;
    }
  }
}

function paintPin(context, { note, number }, width, height) {
  const x = Math.min(.985, Math.max(.015, note.x)) * width;
  const y = Math.min(.987, Math.max(.013, note.y)) * height;
  const radius = Math.min(13, Math.max(6, width * .024), Math.min(x, width - x, y, height - y));
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = '#235b41';
  context.fill();
  context.lineWidth = 1.25;
  context.strokeStyle = '#ffffff';
  context.stroke();
  context.fillStyle = '#ffffff';
  context.font = '700 ' + Math.max(6, radius * 1.05) + 'px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(number), x, y + .5, radius * 1.65);
}

function asPdfPointScale(kind) {
  return kind === 'pdf' ? 1 : .75;
}

function checkCancelled(signal) {
  if (signal.aborted) throw signal.reason ?? new DOMException('Export cancelled.', 'AbortError');
}

export async function exportAnnotatedPdf({ source, annotations, getPage, drawStroke, onProgress, signal }) {
  const pdf = createPdf();
  const notes = new Map();
  const strokes = new Map();
  annotations.notes.forEach((note, index) => {
    if (!notes.has(note.page)) notes.set(note.page, []);
    notes.get(note.page).push({ note, number: index + 1 });
  });
  for (const stroke of annotations.strokes) {
    if (!strokes.has(stroke.page)) strokes.set(stroke.page, []);
    strokes.get(stroke.page).push(stroke);
  }
  await document.fonts?.ready;
  const measure = document.createElement('canvas').getContext('2d');
  const pointScale = asPdfPointScale(source.kind);
  for (let number = 1; number <= source.count; number++) {
    checkCancelled(signal);
    onProgress(number, source.count);
    const { dimensions, paint } = await getPage(source, number);
    const { width, height } = dimensions;
    const pageNotes = notes.get(number) ?? [];
    const column = pageNotes.length ? Math.max(215, Math.min(320, width * .42)) : 0;
    const exportHeight = column ? Math.max(height, 420) : height;
    const panels = notePanels(pageNotes, column, exportHeight, measure);
    const { canvas, context } = documentCanvas(width + column, exportHeight);
    try {
      checkCancelled(signal);
      const transform = context.getTransform();
      await paint(canvas, context, transform, signal);
      checkCancelled(signal);
      context.setTransform(transform);
      context.save();
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
      for (const stroke of strokes.get(number) ?? []) drawStroke(dimensions, context, stroke);
      for (const note of pageNotes) paintPin(context, note, width, height);
      context.restore();
      if (column) paintNotePanel(context, width, column, exportHeight, panels[0], '位置笔记');
      pdf.addPage(await jpegFrom(canvas), canvas, (width + column) * pointScale, exportHeight * pointScale);
    } finally {
      canvas.width = canvas.height = 0;
    }

    for (const panel of panels.slice(1)) {
      checkCancelled(signal);
      const { canvas: continuation, context: info } = documentCanvas(column, exportHeight);
      try {
        paintNotePanel(info, 0, column, exportHeight, panel, '第 ' + number + ' 页 · 位置笔记（续）');
        pdf.addPage(await jpegFrom(continuation), continuation, column * pointScale, exportHeight * pointScale);
      } finally {
        continuation.width = continuation.height = 0;
      }
    }
  }
  checkCancelled(signal);
  return pdf.finish();
}

export function paintTextPage(article, context) {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;top:0;left:-10000px;visibility:hidden;';
  host.setAttribute('aria-hidden', 'true');
  host.append(article);
  document.body.append(host);
  try {
    const origin = article.getBoundingClientRect();
    for (const child of [article, ...article.querySelectorAll('*')]) {
      const style = getComputedStyle(child);
      const { x, y, width, height } = child.getBoundingClientRect();
      const left = x - origin.x;
      const top = y - origin.y;
      context.fillStyle = style.backgroundColor;
      context.fillRect(left, top, width, height);
      const borderTop = parseFloat(style.borderTopWidth);
      if (borderTop) {
        context.fillStyle = style.borderTopColor;
        context.fillRect(left, top, width, borderTop);
      }
      const borderLeft = parseFloat(style.borderLeftWidth);
      if (borderLeft) {
        context.fillStyle = style.borderLeftColor;
        context.fillRect(left, top, borderLeft, height);
      }
      if (child.tagName === 'MARK') {
        context.fillStyle = '#f3d7689a';
        for (const rect of child.getClientRects()) {
          context.fillRect(rect.x - origin.x, rect.y - origin.y + rect.height * .49, rect.width, rect.height * .43);
        }
      }
    }
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const style = getComputedStyle(node.parentElement);
      context.font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      context.fillStyle = style.color;
      const metric = context.measureText('Mg');
      const ascent = metric.fontBoundingBoxAscent ?? parseFloat(style.fontSize) * .8;
      const descent = metric.fontBoundingBoxDescent ?? parseFloat(style.fontSize) * .2;
      let offset = 0;
      for (const glyph of glyphs(node.textContent)) {
        range.setStart(node, offset);
        offset += glyph.length;
        range.setEnd(node, offset);
        if (!glyph.trim()) continue;
        const box = range.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        const baseline = box.y - origin.y + (box.height - ascent - descent) / 2 + ascent;
        context.fillText(glyph, box.x - origin.x, baseline);
      }
    }
  } finally {
    host.remove();
  }
}
