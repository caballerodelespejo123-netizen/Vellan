const { app, BrowserWindow, Menu, protocol, session } = require('electron');
const { createReadStream, mkdirSync } = require('node:fs');
const { stat } = require('node:fs/promises');
const path = require('node:path');
const { Readable } = require('node:stream');

const origin = 'yebian://reader';
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
};
protocol.registerSchemesAsPrivileged([
  { scheme: 'yebian', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

async function serveReader(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const url = new URL(request.url);
  if (url.hostname !== 'reader' || url.port || url.username || url.password) return new Response(null, { status: 404 });
  const root = app.isPackaged ? path.join(process.resourcesPath, 'reader') : path.resolve(__dirname, '../../dist');
  try {
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const candidate = path.resolve(root, relative);
    if (!candidate.startsWith(root + path.sep)) return new Response(null, { status: 404 });
    const file = await stat(candidate);
    if (!file.isFile()) return new Response(null, { status: 404 });
    const type = mimeTypes[path.extname(candidate)] || 'application/octet-stream';
    const data = request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(candidate));
    return new Response(data, {
      headers: { 'Content-Type': type, 'Content-Length': String(file.size), 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

let window;
function createWindow() {
  window = new BrowserWindow({
    width: 1320, height: 880, minWidth: 440, minHeight: 520,
    title: 'Vellan',
    backgroundColor: '#eff1ee',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, target) => {
    if (!target.startsWith(origin + '/')) event.preventDefault();
  });
  void window.loadURL(origin + '/');
}

app.setAppUserModelId('app.yebian.reader');
if (process.platform === 'win32') {
  const profile = path.join(app.getPath('appData'), '页边阅读器');
  mkdirSync(profile, { recursive: true });
  app.setPath('userData', profile);
}
app.setName('Vellan');
app.whenReady().then(() => {
  protocol.handle('yebian', serveReader);
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, callback) => callback({ cancel: true }));
  session.defaultSession.on('will-download', (_event, item) => {
    const pdf = item.getFilename().toLowerCase().endsWith('.pdf');
    const type = pdf ? { name: '带批注的 PDF', extensions: ['pdf'] } : { name: 'Vellan 笔记包', extensions: ['rdr'] };
    item.setSaveDialogOptions({ title: `保存${type.name}`, filters: [type] });
  });
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
app.on('window-all-closed', () => app.quit());
