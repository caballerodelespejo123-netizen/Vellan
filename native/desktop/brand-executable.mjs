import { readFileSync, writeFileSync } from 'node:fs';
import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit';

const [, , executablePath, iconPath] = process.argv;
const executable = NtExecutable.from(readFileSync(executablePath), { ignoreCert: true });
const resources = NtExecutableResource.from(executable);
const icon = Data.IconFile.from(readFileSync(iconPath));
const icons = icon.icons.map(item => item.data);

for (const { id, lang } of resources.entries.filter(entry => entry.type === 14)) {
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries, id, lang, icons);
}

for (const version of Resource.VersionInfo.fromEntries(resources.entries)) {
  for (const language of version.getAllLanguagesForStringValues()) {
    version.setStringValues(language, {
      FileDescription: 'Vellan',
      ProductName: 'Vellan',
      InternalName: 'Vellan',
      OriginalFilename: 'Vellan.exe',
    });
  }
  version.outputToResourceEntries(resources.entries);
}

resources.outputResource(executable);
writeFileSync(executablePath, Buffer.from(executable.generate()));
