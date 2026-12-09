import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const www = new URL('www/', root);
const index = new URL('index.html', www);
await mkdir(www, { recursive: true });
execFileSync(process.execPath, [
  fileURLToPath(new URL('../../scripts/build-offline.mjs', import.meta.url)), fileURLToPath(index),
], { stdio: 'inherit' });
await build({
  entryPoints: [fileURLToPath(new URL('bridge.mjs', import.meta.url))],
  outfile: fileURLToPath(new URL('native-bridge.js', www)),
  bundle: true,
  target: ['safari15', 'chrome100'],
  format: 'iife',
  platform: 'browser',
  minify: true,
});
const nativeStyles = `
body { padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); }
.workspace { height: calc(100dvh - 69px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); }
.toast { top: calc(76px + env(safe-area-inset-top)); }
@media (max-width: 820px) {
  .page-sidebar, .notes-sidebar { top: calc(141px + env(safe-area-inset-top)); bottom: env(safe-area-inset-bottom); }
}
`;
const html = (await readFile(index, 'utf8'))
  .replace('initial-scale=1"', 'initial-scale=1,viewport-fit=cover"')
  .replace('<script type="module">', () => '<style>' + nativeStyles + '</style>\n<script src="./native-bridge.js"></script>\n<script type="module">')
  .replaceAll('.rdr,.yebian', '.rdr,.yebian,application/octet-stream')
  .replace('下载 .rdr', '分享 .rdr');
await writeFile(index, html);
