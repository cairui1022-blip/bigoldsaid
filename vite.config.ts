import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'vite';
import { BUILD_ASSET_NAME } from './src/lib/staticDelivery.ts';

const portraitDir = 'assets/portraits';
const portraitMaxPx = 256;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'production-assets',
        apply: 'build',
        enforce: 'post',
        async writeBundle(options, bundle) {
          const outputDir = options.dir ?? path.resolve(import.meta.dirname, 'dist');
          // Compress the written bytes: Vite can still rewrite preload references in generateBundle.
          await Promise.all(Object.keys(bundle).filter(filename =>
            filename.startsWith('assets/') && BUILD_ASSET_NAME.test(filename.slice('assets/'.length)),
          ).map(async filename => {
            const output = path.join(outputDir, filename);
            await fs.writeFile(`${output}.gz`, gzipSync(await fs.readFile(output), { level: 9 }));
          }));

          const { default: sharp } = await import('sharp');
          // Root-relative URLs like /src/assets/images/... can be persisted in the database.
          await fs.cp(path.resolve(import.meta.dirname, 'src/assets'), path.join(outputDir, 'src/assets'), { recursive: true });

          const sourceDir = path.resolve(import.meta.dirname, 'public', portraitDir);
          const outputPortraitDir = path.join(outputDir, portraitDir);
          await fs.mkdir(outputPortraitDir, { recursive: true });
          for (const name of (await fs.readdir(sourceDir)).filter(name => name.endsWith('.jpg'))) {
            // Keep framing and the original URL; only the production copies get resized.
            const image = sharp(path.join(sourceDir, name)).autoOrient().resize({
              width: portraitMaxPx, height: portraitMaxPx, fit: 'inside', withoutEnlargement: true,
            });
            await Promise.all([
              image.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(outputPortraitDir, name)),
              image.clone().webp({ quality: 78 }).toFile(path.join(outputPortraitDir, name.replace(/\.jpg$/, '.webp'))),
            ]);
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': import.meta.dirname,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
