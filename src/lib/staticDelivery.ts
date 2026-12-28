import express, { type Application, type Response } from 'express';
import { readdirSync } from 'node:fs';
import path from 'node:path';

// Vite's default JS/CSS names include an eight-character content hash.
export const BUILD_ASSET_NAME = /^[\w-]+-[\w-]{8}\.(js|css)$/;

function filesIn(dir: string): Set<string> {
  try {
    return new Set(readdirSync(dir, { withFileTypes: true }).filter(file => file.isFile()).map(file => file.name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return new Set();
  }
}

function missingAsset(res: Response) {
  return res.set('Cache-Control', 'no-store').status(404).type('text/plain').send('Not Found');
}

export function mountProductionFrontend(app: Application, distDir: string): void {
  const assetsDir = path.join(distDir, 'assets');
  const portraitDir = path.join(assetsDir, 'portraits');
  const assets = filesIn(assetsDir);
  const portraits = filesIn(portraitDir);

  app.get(/^\/assets\/([^/]+\.(?:js|css))$/, (req, res, next) => {
    const name = req.params[0];
    if (!BUILD_ASSET_NAME.test(name) || !assets.has(name)) return next();
    const gz = `${name}.gz`;
    const encoding = req.acceptsEncodings(...(assets.has(gz) ? ['gzip', 'identity'] : ['identity']));
    res.vary('Accept-Encoding');
    if (!encoding) return res.set('Cache-Control', 'no-store').status(406).end();
    const compressed = encoding === 'gzip';
    res.type(name.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8');
    if (compressed) res.set('Content-Encoding', 'gzip');
    return res.sendFile(compressed ? gz : name, {
      root: assetsDir, maxAge: '1y', immutable: true, acceptRanges: !compressed,
    });
  });

  app.get(/^\/assets\/portraits\/([\w-]+)\.jpg$/, (req, res, next) => {
    const webp = `${req.params[0]}.webp`;
    if (!portraits.has(webp)) return next();
    res.vary('Accept');
    // Older clients may send image/* or */* even though they cannot decode WebP.
    const supportsWebp = req.accepts().some(type => type.toLowerCase() === 'image/webp');
    if (supportsWebp && req.accepts('image/webp', 'image/jpeg') === 'image/webp') {
      return res.sendFile(webp, { root: portraitDir, maxAge: '7d' });
    }
    return next();
  });

  app.use(express.static(distDir, {
    index: false,
    redirect: false,
    setHeaders: (res, filename) => {
      if (filename.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.(?:webp|jpe?g|png|svg|ico|woff2?)$/i.test(filename)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  }));
  app.use(['/assets', '/src/assets'], (_req, res) => missingAsset(res));
  app.get('*', (req, res) => {
    if (path.posix.extname(req.path)) return missingAsset(res);
    return res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: distDir });
  });
}
