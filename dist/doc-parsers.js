// Pure offline parsers for EPUB, MOBI/PRC, DOCX, HTML/HTM, FB2, RTF, and UTF-8/GB18030 TXT/MD.

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
const utf8Loose = new TextDecoder('utf-8');

export function decodeSmartText(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  }
  try {
    return utf8Decoder.decode(bytes);
  } catch {
    try {
      return new TextDecoder('gb18030').decode(bytes);
    } catch {
      return utf8Loose.decode(bytes);
    }
  }
}

async function inflateRaw(compressed) {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('当前浏览器不支持内置解压，请更新系统 WebView。');
  }
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function unzipEntries(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('无效的压缩文档结构。');

  const cdCount = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  const entries = new Map();
  let ptr = cdOffset;

  for (let i = 0; i < cdCount && ptr + 46 <= bytes.length; i++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOffset = view.getUint32(ptr + 42, true);
    const name = utf8Loose.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith('/')) continue;
    entries.set(name, async () => {
      if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('损坏的 ZIP 条目。');
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(start, start + compSize);
      if (method === 0) return slice;
      if (method === 8) return inflateRaw(slice);
      throw new Error(`不支持的压缩方式 (${method})。`);
    });
  }
  return entries;
}

function resolvePath(baseDir, relPath) {
  const clean = relPath.split('#')[0].split('?')[0];
  const parts = (baseDir ? baseDir + '/' + clean : clean).split('/');
  const out = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}

function htmlToBlocks(htmlString) {
  const doc = new DOMParser().parseFromString(htmlString, 'text/html');
  doc.querySelectorAll('script, style, noscript, svg').forEach((n) => n.remove());
  const blocks = [];
  const blockTags = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'DIV', 'LI', 'BLOCKQUOTE', 'PRE', 'TR']);

  function walk(node) {
    if (node.nodeType === 3) {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      if (t) blocks.push({ text: t, type: '' });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (/^H[1-6]$/.test(tag)) {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      if (t) blocks.push({ text: t, type: 'heading' });
      return;
    }
    if (tag === 'BLOCKQUOTE') {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      if (t) blocks.push({ text: t, type: 'quote' });
      return;
    }
    if (tag === 'LI') {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      if (t) blocks.push({ text: '• ' + t, type: '' });
      return;
    }
    if (tag === 'P' || tag === 'PRE') {
      const raw = tag === 'PRE' ? node.textContent : node.textContent.replace(/\s+/g, ' ').trim();
      if (raw) blocks.push({ text: raw, type: '' });
      return;
    }
    const hasBlockChild = [...node.children].some((child) => blockTags.has(child.tagName));
    if (hasBlockChild) {
      for (const child of node.childNodes) walk(child);
    } else {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      if (t) blocks.push({ text: t, type: '' });
    }
  }

  if (doc.body) walk(doc.body);
  return blocks;
}

export function paginateBlocks(blocks) {
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '750 18px "Noto Sans CJK SC", sans-serif';
  const lines = [];
  for (const block of blocks) {
    const type = block.type || '';
    const subLines = String(block.text ?? '').split(/\r\n|\r|\n/);
    for (const rawLine of subLines) {
      let line = '';
      for (const character of rawLine.replace(/\t/g, '    ')) {
        if (line && measure.measureText(line + character).width > 620) {
          lines.push({ text: line, type });
          line = '';
        }
        line += character;
      }
      lines.push({ text: line, type });
    }
    if (type === 'heading' || block.gap) lines.push({ text: '', type: '' });
  }
  const pages = [];
  for (let start = 0; start < lines.length; start += 32) {
    pages.push(lines.slice(start, start + 32));
  }
  return pages.length ? pages : [[{ text: '', type: '' }]];
}

export async function parseEpub(buffer) {
  const entries = await unzipEntries(buffer);
  const getEntry = (path) => {
    const decoded = (() => { try { return decodeURIComponent(path); } catch { return path; } })();
    return entries.get(path) || entries.get(decoded);
  };
  const containerFn = getEntry('META-INF/container.xml');
  if (!containerFn) throw new Error('EPUB 缺少 container.xml，文件可能已损坏。');
  const containerXml = new DOMParser().parseFromString(utf8Loose.decode(await containerFn()), 'application/xml');
  const opfPath = containerXml.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfPath) throw new Error('无法定位 EPUB 目录文件。');

  const opfFn = getEntry(opfPath);
  if (!opfFn) throw new Error('EPUB 缺少 OPF 清单文件。');
  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
  const opfDoc = new DOMParser().parseFromString(utf8Loose.decode(await opfFn()), 'application/xml');

  const title = opfDoc.querySelector('metadata title, dc\\:title, title')?.textContent?.trim() || '';
  const manifest = new Map();
  let coverHref = '';
  let coverId = opfDoc.querySelector('meta[name="cover"]')?.getAttribute('content') || '';

  opfDoc.querySelectorAll('manifest > item').forEach((item) => {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    const mediaType = item.getAttribute('media-type') || '';
    const props = item.getAttribute('properties') || '';
    if (id && href) manifest.set(id, { href, mediaType, props });
    if (props.split(/\s+/).includes('cover-image') || (coverId && id === coverId)) {
      coverHref = href;
    }
  });

  let cover = null;
  if (coverHref) {
    try {
      const coverFn = getEntry(resolvePath(opfDir, coverHref));
      if (coverFn) {
        const imgBytes = await coverFn();
        const blob = new Blob([imgBytes]);
        const url = URL.createObjectURL(blob);
        try {
          const pic = new Image();
          pic.src = url;
          await pic.decode();
          const scale = Math.min(260 / pic.naturalWidth, 350 / pic.naturalHeight, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(pic.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(pic.naturalHeight * scale));
          canvas.getContext('2d').drawImage(pic, 0, 0, canvas.width, canvas.height);
          cover = canvas.toDataURL('image/jpeg', 0.78);
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    } catch {
      cover = null;
    }
  }

  const spineIds = [...opfDoc.querySelectorAll('spine > itemref')].map((el) => el.getAttribute('idref')).filter(Boolean);
  const blocks = [];
  if (title) blocks.push({ text: title, type: 'heading', gap: true });

  for (const id of spineIds) {
    const item = manifest.get(id);
    if (!item) continue;
    const chapterFn = getEntry(resolvePath(opfDir, item.href));
    if (!chapterFn) continue;
    const html = decodeSmartText(await chapterFn());
    const chapterBlocks = htmlToBlocks(html);
    if (chapterBlocks.length) {
      blocks.push(...chapterBlocks, { text: '', type: '' });
    }
  }

  if (!blocks.length) throw new Error('未能从该 EPUB 提取到可读文本（可能是加密或纯图版 EPUB）。');
  return { pages: paginateBlocks(blocks), title, cover, label: 'EPUB' };
}

function decodePalmDocLz77(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const b = src[i++];
    if (b === 0 || (b >= 0x09 && b <= 0x7f)) {
      out.push(b);
    } else if (b >= 0x01 && b <= 0x08) {
      for (let j = 0; j < b && i < src.length; j++) out.push(src[i++]);
    } else if (b >= 0x80 && b <= 0xbf) {
      if (i >= src.length) break;
      const pair = (b << 8) | src[i++];
      const dist = (pair >> 3) & 0x07ff;
      const len = (pair & 0x07) + 3;
      const start = out.length - dist;
      for (let j = 0; j < len; j++) {
        out.push(start + j >= 0 && start + j < out.length ? out[start + j] : 0x20);
      }
    } else {
      out.push(0x20, b ^ 0x80);
    }
  }
  return new Uint8Array(out);
}

function stripMobiTrailing(rec, extraFlags) {
  let end = rec.length;
  for (let bit = 1; bit < 16; bit++) {
    if ((extraFlags & (1 << bit)) === 0) continue;
    let size = 0;
    let shift = 0;
    let pos = end - 1;
    while (pos >= 0) {
      const byte = rec[pos--];
      size |= (byte & 0x7f) << shift;
      shift += 7;
      if (byte & 0x80) break;
    }
    end = Math.max(0, end - size);
  }
  if (extraFlags & 1) {
    if (end > 0) end = Math.max(0, end - ((rec[end - 1] & 0x03) + 1));
  }
  return rec.subarray(0, end);
}

export function parseMobi(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 86) throw new Error('无效的 MOBI 文件。');

  const numRecords = view.getUint16(76, false);
  if (numRecords < 2 || 78 + numRecords * 8 > bytes.length) throw new Error('MOBI 记录表损坏。');
  const offsets = [];
  for (let i = 0; i < numRecords; i++) {
    offsets.push(view.getUint32(78 + i * 8, false));
  }
  const getRecord = (idx) => bytes.subarray(offsets[idx], idx + 1 < numRecords ? offsets[idx + 1] : bytes.length);

  const rec0 = getRecord(0);
  const v0 = new DataView(rec0.buffer, rec0.byteOffset, rec0.byteLength);
  const compression = v0.getUint16(0, false);
  const textRecordCount = v0.getUint16(8, false);
  const encryption = v0.getUint16(12, false);
  if (encryption !== 0) throw new Error('该 MOBI 文件受 DRM 加密保护，暂不支持直接打开。');
  if (compression !== 1 && compression !== 2) {
    throw new Error('该 MOBI 使用了暂不支持的压缩方式（如 HuffCDIC/KF8），建议转换为 EPUB 或 TXT。');
  }

  let encoding = 65001;
  let title = '';
  let extraFlags = 0;
  if (rec0.length >= 132 && utf8Loose.decode(rec0.subarray(16, 20)) === 'MOBI') {
    const headerLen = v0.getUint32(20, false);
    encoding = v0.getUint32(28, false);
    const fullNameOffset = v0.getUint32(84, false);
    const fullNameLen = v0.getUint32(88, false);
    if (fullNameLen > 0 && fullNameOffset + fullNameLen <= rec0.length) {
      title = utf8Loose.decode(rec0.subarray(fullNameOffset, fullNameOffset + fullNameLen)).trim();
    }
    if (headerLen >= 228 && rec0.length >= 244) {
      extraFlags = v0.getUint16(242, false);
    }
  }

  const chunks = [];
  let totalLen = 0;
  const limit = Math.min(textRecordCount, numRecords - 1);
  for (let i = 1; i <= limit; i++) {
    let raw = getRecord(i);
    if (extraFlags) raw = stripMobiTrailing(raw, extraFlags);
    const decoded = compression === 2 ? decodePalmDocLz77(raw) : raw;
    chunks.push(decoded);
    totalLen += decoded.length;
  }

  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  const html = encoding === 1252
    ? new TextDecoder('windows-1252').decode(merged)
    : decodeSmartText(merged);
  const blocks = htmlToBlocks(html);
  if (!blocks.length) throw new Error('未能从该 MOBI 文件提取到可读内容。');
  if (title) blocks.unshift({ text: title, type: 'heading', gap: true });
  return { pages: paginateBlocks(blocks), title, cover: null, label: 'MOBI' };
}

export async function parseDocx(buffer) {
  const entries = await unzipEntries(buffer);
  const docFn = entries.get('word/document.xml');
  if (!docFn) throw new Error('无效的 DOCX 文件。');
  const xml = new DOMParser().parseFromString(utf8Loose.decode(await docFn()), 'application/xml');
  const paragraphs = xml.getElementsByTagName('w:p');
  const blocks = [];
  for (const p of paragraphs) {
    const texts = [];
    for (const t of p.getElementsByTagName('w:t')) texts.push(t.textContent);
    const line = texts.join('').trim();
    if (!line) continue;
    const style = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || '';
    const isHeading = /heading|title|标题/i.test(style);
    blocks.push({ text: line, type: isHeading ? 'heading' : '' });
  }
  if (!blocks.length) throw new Error('该 DOCX 文档没有可提取的文字内容。');
  return { pages: paginateBlocks(blocks), title: '', cover: null, label: 'DOCX' };
}

export function parseHtmlDocument(buffer, isFb2 = false) {
  const text = decodeSmartText(buffer);
  if (isFb2) {
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    const blocks = [];
    const title = xml.querySelector('book-title')?.textContent?.trim() || '';
    if (title) blocks.push({ text: title, type: 'heading', gap: true });
    xml.querySelectorAll('body title, body subtitle, body p').forEach((el) => {
      const content = el.textContent.replace(/\s+/g, ' ').trim();
      if (!content) return;
      blocks.push({ text: content, type: el.tagName.toLowerCase().includes('title') ? 'heading' : '' });
    });
    return { pages: paginateBlocks(blocks), title, cover: null, label: 'FB2' };
  }
  const blocks = htmlToBlocks(text);
  return { pages: paginateBlocks(blocks), title: '', cover: null, label: 'HTML' };
}

export function parseRtf(buffer) {
  const raw = decodeSmartText(buffer);
  let out = raw
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '    ')
    .replace(/\\u(-?\d+)\??/g, (_, code) => {
      const n = Number(code);
      return String.fromCharCode(n < 0 ? n + 65536 : n);
    })
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\{\\\*?[^{}]*\}/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '');
  const blocks = out.split(/\r\n|\r|\n/).map((line) => ({ text: line.trimEnd(), type: '' }));
  return { pages: paginateBlocks(blocks), title: '', cover: null, label: 'RTF' };
}
