import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { sha256 } from '@noble/hashes/sha2.js';

function base64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const data = String(reader.result);
      resolve(data.slice(data.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

async function saveExport(blob, name) {
  const folder = 'rdr-exports/' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
  const path = folder + '/' + name;
  const directory = Directory.Cache;
  const chunk = 768 * 1024;
  await Filesystem.mkdir({ path: folder, directory, recursive: true });
  try {
    for (let offset = 0; offset < blob.size; offset += chunk) {
      const options = { path, directory, data: await base64(blob.slice(offset, offset + chunk)) };
      if (offset === 0) await Filesystem.writeFile(options);
      else await Filesystem.appendFile(options);
    }
    const { uri } = await Filesystem.getUri({ path, directory });
    const pdf = blob.type === 'application/pdf';
    await Share.share({ files: [uri], title: pdf ? '带批注的 PDF' : 'Vellan 笔记包', dialogTitle: pdf ? '分享或保存 PDF' : '分享或保存 .rdr 文件' });
    return true;
  } catch (error) {
    if (/cancel/i.test(error?.message ?? '')) return false;
    throw error;
  }
}

if (Capacitor.isNativePlatform()) {
  globalThis.yebianNativeSha256 = (input) => sha256(new Uint8Array(input));
  globalThis.yebianNativeSave = saveExport;
}
