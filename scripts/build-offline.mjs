import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const output = process.argv[2];
if (!output) throw new Error('Usage: node scripts/build-offline.mjs <output.html>');
const root = new URL('../dist/', import.meta.url);
const read = (file) => readFile(new URL(file, root));
const text = async (file) => (await read(file)).toString('utf8');
const encoded = async (file) => (await read(file)).toString('base64');
const entries = {};
for (const directory of ['cmaps', 'standard_fonts', 'wasm']) {
  const files = await readdir(new URL(directory + '/', new URL('vendor/', root)), { withFileTypes: true });
  for (const file of files) {
    if (file.isFile()) entries[directory + '/' + file.name] = await encoded(`vendor/${directory}/${file.name}`);
  }
}
const modules = Object.fromEntries(await Promise.all(
  ['library.js', 'note-package.js', 'pdf-export.js', 'doc-parsers.js', 'reader.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs'].map(async (file) => [file, await encoded(file)]),
));
const bootstrap = `
const binaries = ${JSON.stringify(entries)};
const modules = ${JSON.stringify(modules)};
const bytes = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
const source = (file) => new TextDecoder().decode(bytes(modules[file]));
const asModule = (value) => URL.createObjectURL(new Blob([value], { type: 'text/javascript' }));
const moduleURLs = {};
for (const [file, code] of Object.entries(modules)) {
  if (file !== 'reader.js') moduleURLs[file] = asModule(bytes(code));
}
class BinaryDataFactory {
  async fetch({kind, filename}) {
    const directories = {cMapUrl: 'cmaps', standardFontDataUrl: 'standard_fonts', wasmUrl: 'wasm'};
    const key = directories[kind] + '/' + filename;
    if (!Object.hasOwn(binaries, key)) throw new Error('Missing bundled PDF resource');
    return bytes(binaries[key]);
  }
}
globalThis.yebianOfflinePdf = {
  module: moduleURLs['vendor/pdf.min.mjs'], worker: moduleURLs['vendor/pdf.worker.min.mjs'], BinaryDataFactory,
};
const code = source('reader.js').replace("'./library.js'", JSON.stringify(moduleURLs['library.js']))
  .replace("'./note-package.js'", JSON.stringify(moduleURLs['note-package.js']))
  .replace("'./pdf-export.js'", JSON.stringify(moduleURLs['pdf-export.js']))
  .replace("'./doc-parsers.js'", JSON.stringify(moduleURLs['doc-parsers.js']));
await import(asModule(code));
`;
const css = await text('style.css');
const license = (await text('vendor/LICENSE')).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const icon = 'data:image/png;base64,' + await encoded('vebian-icon.png');
const html = (await text('index.html'))
  .replaceAll('./vebian-icon.png', icon)
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./reader.js"></script>', () => '<script type="module">' + bootstrap + '</script>')
  .replace('</body>', () => '<template id="vendor-license">' + 'PDF.js · Apache License 2.0\n' + license + '</template>\n</body>');
const path = resolve(output);
await mkdir(dirname(path), { recursive: true });
await writeFile(path, html);
