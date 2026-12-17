import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { localFonts } from './font-coverage.ts';
import { formats, hash, readManifest } from './voice/manifest.ts';

export async function auditAssets(root: string) {
  const errors: string[] = [];
  const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
  const registry = read('assets/LICENSES.md');
  for (const source of [
    'tools/gen-placeholders.ts',
    'tools/ui-art.ts',
    'tools/street-art.ts',
    'tools/portrait-art.ts',
    'tools/signal-symbols.ts',
    'tools/sprite-art.ts',
    'src/ui/Minimap.ts',
    'src/render/workshopArt.ts',
    'tools/voice/render.ts',
    'tools/radio/generate.ts',
  ]) {
    if (!registry.includes(source) || !existsSync(resolve(root, source)))
      errors.push('Missing generator or registry entry: ' + source);
  }
  const files = new Map<string, string | undefined>();
  const register = (path: string, digest?: string) =>
    files.set('assets/' + path, digest);
  for (const name of [
    'LICENSES.md',
    'manifest.json',
    'palette.hex',
    'voice/manifest.json',
    'generated/radio/manifest.json',
  ])
    register(name);

  const graphics: { assets: { file: string }[] } = JSON.parse(
    read('assets/manifest.json'),
  );
  for (const { file } of graphics.assets) {
    if (!/^generated\/(?:[\w-]+\/)*[\w-]+\.png$/.test(file))
      errors.push('Invalid graphic path: ' + file);
    else register(file);
  }
  const radio: { files: Record<string, string> } = JSON.parse(
    read('assets/generated/radio/manifest.json'),
  );
  for (const [file, digest] of Object.entries(radio.files))
    register('generated/radio/' + file, digest);
  const voice = await readManifest(root);
  for (const [id, recording] of Object.entries(voice.recorded)) {
    if (
      recording.provider !== 'azure' ||
      recording.voiceId !== 'pl-PL-ZofiaNeural'
    )
      errors.push('Unreviewed voice: ' + id);
    for (const format of formats)
      register('voice/pl/' + id + '.' + format, recording.files[format]);
  }
  for (const { directory, ttf } of localFonts) {
    const prefix = 'fonts/' + directory + '/';
    for (const name of [
      ttf,
      'OFL.txt',
      directory + '-latin-400-normal.woff2',
      directory + '-latin-ext-400-normal.woff2',
    ])
      register(prefix + name);
    for (const name of [ttf, 'OFL.txt', '*.woff2'])
      if (!registry.includes(prefix + name))
        errors.push('Missing font notice: ' + prefix + name);
  }

  for (const directory of ['assets', 'public', 'src', 'maps']) {
    const base = resolve(root, directory);
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (entry.isDirectory()) continue;
      const path = resolve(entry.parentPath, entry.name);
      const file = relative(root, path).split(sep).join('/');
      if (
        entry.isFile() &&
        (/^assets\/licenses\/[^/]+\.txt$/.test(file) ||
          /^src\/.+\.(ts|css|json)$/.test(file) ||
          /^maps\/[\w-]+\.tmj$/.test(file) ||
          file === 'assets/voice/pl/.gitkeep' ||
          file === 'public/_headers' ||
          file === 'public/data/content.json')
      )
        continue;
      const digest = files.get(file);
      if (!entry.isFile() || !files.delete(file))
        errors.push('Unregistered asset: ' + file);
      else if (digest !== undefined && hash(readFileSync(path)) !== digest)
        errors.push('Asset hash mismatch: ' + file);
    }
  }
  for (const file of files.keys()) errors.push('Missing asset: ' + file);
  return errors;
}
