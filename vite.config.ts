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
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const outputSrcAssets = path.join(outputDir, 'src/assets');
          // Root-relative URLs like /src/assets/images/... can be persisted in the database.
          await fs.cp(srcAssets, outputSrcAssets, { recursive: true });

          const legacyPortraitDir = path.join(srcAssets, 'images');
          const sourceDirs = [path.resolve(import.meta.dirname, 'public', portraitDir), legacyPortraitDir];
          const outputPortraitDir = path.join(outputDir, portraitDir);
          await fs.mkdir(outputPortraitDir, { recursive: true });
          const packed = new Set<string>();
          for (const sourceDir of sourceDirs) {
            for (const file of await fs.readdir(sourceDir, { withFileTypes: true })) {
              const { name } = file;
              if (!file.isFile() || !name.endsWith('.jpg') || packed.has(name)) continue;
              const source = path.join(sourceDir, name);
              const jpeg = path.join(outputPortraitDir, name);
              const webp = jpeg.replace(/\.jpg$/, '.webp');
              // The resolver maps legacy /src/assets/images paths here. Keep both URLs.
              if (sourceDir === legacyPortraitDir && (await fs.stat(source)).size === 0) {
                const slug = name.match(/^([\w-]+)_portrait_\d+\.jpg$/)?.[1].replaceAll('_', '-');
                const fallback = `${slug}-illustration.jpg`;
                if (!slug || !packed.has(fallback)) {
                  this.warn(`Empty legacy portrait with no bundled illustration: ${name}`);
                  continue;
                }
                const fallbackJpeg = path.join(outputPortraitDir, fallback);
                await Promise.all([
                  fs.copyFile(fallbackJpeg, jpeg),
                  fs.copyFile(fallbackJpeg.replace(/\.jpg$/, '.webp'), webp),
                  fs.copyFile(fallbackJpeg, path.join(outputSrcAssets, 'images', name)),
                ]);
              } else {
                const image = sharp(source).autoOrient().resize({
                  width: portraitMaxPx, height: portraitMaxPx, fit: 'inside', withoutEnlargement: true,
                });
                await Promise.all([
                  image.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(jpeg),
                  image.clone().webp({ quality: 78 }).toFile(webp),
                ]);
              }
              packed.add(name);
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': import.meta.dirname,
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase') || id.includes('@firebase')) {
                return 'vendor-firebase';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) {
                return 'vendor-react';
              }
            }
            if (id.includes('/src/lib/reviewedForecasts.ts')) {
              return 'data-reviewed-forecasts';
            }
          },
        },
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
