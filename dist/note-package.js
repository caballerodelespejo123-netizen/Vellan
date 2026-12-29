const magic = new Uint8Array([89, 69, 66, 73, 65, 78, 13, 10]); // YEBIAN\r\n
const version = 1;
const digestOffset = 14;
const headerSize = digestOffset + 32;
const maxManifest = 16 * 1024 * 1024;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const labels = new Set(['PDF', 'MD', 'TXT', '图片', '示例', '笔记', 'EPUB', 'MOBI', 'DOCX', 'HTML', 'RTF', 'FB2']);

export function isNotePackage(file) {
  return /\.(rdr|yebian)$/i.test(file.name);
}

export function packageDownloadName(title) {
  const safe = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 100).trim() || 'Vellan 笔记';
  return safe + '.rdr';
}

export async function digest(bytes) {
  if (globalThis.crypto?.subtle) return globalThis.crypto.subtle.digest('SHA-256', bytes);
  if (globalThis.yebianNativeSha256) return globalThis.yebianNativeSha256(bytes);
  throw new Error('当前浏览器无法校验文件，请使用新版阅读器。');
}

export function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function newAnnotationId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const value = hex(bytes);
  return [value.slice(0, 8), value.slice(8, 12), value.slice(12, 16), value.slice(16, 20), value.slice(20)].join('-');
}

async function fileHash(file) {
  return hex(await digest(await file.arrayBuffer()));
}

function timestamp(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function pageInRange(value, limit) {
  return Number.isSafeInteger(value) && value > 0 && value <= limit;
}

function coordinate(value) {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

function idValid(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9:_-]{1,120}$/.test(value);
}

function invalid() {
  return new Error('这不是有效的 Vellan 笔记包，或文件内容已经损坏。');
}

function parsePoint(point) {
  if (!coordinate(point?.x) || !coordinate(point.y)) throw invalid();
  const result = { x: point.x, y: point.y };
  if (point.pressure !== undefined) {
    if (!coordinate(point.pressure)) throw invalid();
    result.pressure = point.pressure;
  }
  return result;
}

function parseNote(note, lastPage) {
  if (!idValid(note?.id) || !pageInRange(note.page, lastPage)
      || typeof note.text !== 'string' || !note.text.trim() || note.text.length > 4000) throw invalid();
  const { x, y } = parsePoint(note);
  const result = { id: note.id, page: note.page, x, y, text: note.text };
  if (typeof note.updated === 'string' && Number.isFinite(Date.parse(note.updated))) result.updated = note.updated;
  return result;
}

function parseStroke(stroke, lastPage) {
  if (!pageInRange(stroke?.page, lastPage) || !['pen', 'pencil', 'marker'].includes(stroke.mode)
      || typeof stroke.color !== 'string' || !/^#[a-f\d]{6}$/i.test(stroke.color)
      || !coordinate(stroke.width) || stroke.width <= 0
      || !Array.isArray(stroke.points) || !stroke.points.length) throw invalid();
  const result = { page: stroke.page, mode: stroke.mode, color: stroke.color, width: stroke.width, points: stroke.points.map(parsePoint) };
  if (stroke.id !== undefined) {
    if (!idValid(stroke.id)) throw invalid();
    result.id = stroke.id;
  }
  return result;
}

function checkedManifest(data) {
  const doc = data?.document;
  if (!doc || typeof doc.id !== 'string' || !/^(?:[a-f\d]{64}|demo-v1)$/.test(doc.id)
      || typeof doc.name !== 'string' || !doc.name.trim() || doc.name.length > 512 || /[/\\\x00-\x1f]/.test(doc.name)
      || typeof doc.mime !== 'string' || doc.mime.length > 120 || /[^\x20-\x7e]/.test(doc.mime)
      || !labels.has(doc.label) || !pageInRange(doc.pages, 1000000)
      || !pageInRange(data.page, doc.pages) || !Array.isArray(data.notes) || !Array.isArray(data.strokes)
      || !(doc.originalSize === null || (Number.isSafeInteger(doc.originalSize) && doc.originalSize >= 0))
      || (doc.id === 'demo-v1' && doc.originalSize !== null)) throw invalid();
  return {
    document: { id: doc.id, name: doc.name, mime: doc.mime, label: doc.label, pages: doc.pages, originalSize: doc.originalSize },
    page: data.page,
    pageUpdatedAt: timestamp(data.pageUpdatedAt),
    notes: data.notes.map((note) => parseNote(note, doc.pages)),
    strokes: data.strokes.map((stroke) => parseStroke(stroke, doc.pages)),
  };
}

export async function encodeNotePackage({ document, page, pageUpdatedAt, notes, strokes, original }) {
  const manifest = checkedManifest({
    document: { ...document, originalSize: original ? original.size : null },
    page, pageUpdatedAt, notes, strokes,
  });
  const payload = encoder.encode(JSON.stringify(manifest));
  if (payload.length > maxManifest) throw new Error('笔记内容超过此版本笔记包的大小限制。');
  const header = new Uint8Array(headerSize);
  header.set(magic);
  const view = new DataView(header.buffer);
  view.setUint16(magic.length, version);
  view.setUint32(magic.length + 2, payload.length);
  header.set(new Uint8Array(await digest(payload)), digestOffset);
  return new Blob(original ? [header, payload, original] : [header, payload], { type: 'application/octet-stream' });
}

export async function decodeNotePackage(file) {
  if (file.size < headerSize) throw invalid();
  const header = new Uint8Array(await file.slice(0, headerSize).arrayBuffer());
  if (!magic.every((byte, index) => header[index] === byte)) throw invalid();
  const view = new DataView(header.buffer);
  if (view.getUint16(magic.length) !== version) throw new Error('此笔记包版本不受支持，请使用相同或更新的 Vellan。');
  const length = view.getUint32(magic.length + 2);
  const end = headerSize + length;
  if (!length || length > maxManifest || end > file.size) throw invalid();
  const content = await file.slice(headerSize, end).arrayBuffer();
  if (hex(await digest(content)) !== hex(header.slice(digestOffset))) throw invalid();
  let data;
  try {
    data = checkedManifest(JSON.parse(decoder.decode(content)));
  } catch {
    throw invalid();
  }
  if (file.size !== end + (data.document.originalSize ?? 0)) throw invalid();
  let original = null;
  if (data.document.originalSize !== null) {
    original = new File([file.slice(end)], data.document.name, { type: data.document.mime });
    if (await fileHash(original) !== data.document.id) throw new Error('笔记包内的原文件校验失败。');
  }
  return { ...data, original };
}

function strokeKey(stroke) {
  return JSON.stringify([stroke.page, stroke.mode, stroke.color, stroke.width,
    stroke.points.map((point) => [point.x, point.y, point.pressure ?? null])]);
}

export function mergeNotePackage(previous, incoming) {
  const notes = new Map((previous?.notes ?? []).map((note) => [note.id, note]));
  for (const note of incoming.notes) {
    const local = notes.get(note.id);
    const remoteTime = Date.parse(note.updated) || 0;
    const localTime = Date.parse(local?.updated) || 0;
    if (!local || remoteTime > localTime) notes.set(note.id, note);
  }
  const strokes = [...(previous?.strokes ?? [])];
  const ids = new Set(strokes.filter((stroke) => stroke.id).map((stroke) => stroke.id));
  const legacy = new Map();
  for (const stroke of strokes) {
    if (!stroke.id) {
      const key = strokeKey(stroke);
      legacy.set(key, (legacy.get(key) ?? 0) + 1);
    }
  }
  for (const stroke of incoming.strokes) {
    if (stroke.id) {
      if (!ids.has(stroke.id)) {
        strokes.push(stroke);
        ids.add(stroke.id);
      }
      continue;
    }
    const key = strokeKey(stroke);
    const remaining = legacy.get(key) ?? 0;
    if (remaining) legacy.set(key, remaining - 1);
    else strokes.push(stroke);
  }
  const resume = !previous || timestamp(incoming.pageUpdatedAt) >= timestamp(previous.pageUpdatedAt) ? incoming : previous;
  return { notes: [...notes.values()], strokes, page: resume.page, pageUpdatedAt: timestamp(resume.pageUpdatedAt) };
}
