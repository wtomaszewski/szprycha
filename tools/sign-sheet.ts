import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
import { signArt } from './sign-art.ts';
const art = signArt();
const cols = 8,
  cell = 72,
  scale = 3;
const out = new PNG({
  width: cols * cell * scale,
  height: Math.ceil(art.length / cols) * cell * scale,
});
for (let i = 0; i < out.data.length; i += 4) {
  out.data[i] = 0x29;
  out.data[i + 1] = 0x36;
  out.data[i + 2] = 0x6f;
  out.data[i + 3] = 255;
}
art.forEach(([, img], n) => {
  const ox = (n % cols) * cell + 4,
    oy = Math.floor(n / cols) * cell + 4;
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      const s = (y * img.width + x) * 4;
      if (!img.data[s + 3]) continue;
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const d =
            (((oy + y) * scale + dy) * out.width + (ox + x) * scale + dx) * 4;
          out.data.set(img.data.subarray(s, s + 4), d);
        }
    }
});
writeFileSync(
  process.argv[2] ?? 'docs/screenshots/311/znaki.png',
  PNG.sync.write(out),
);
console.log(art.map(([c]) => c).join(' '));
