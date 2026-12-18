import assert from 'node:assert/strict';
import { Resolver } from 'node:dns/promises';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import { test } from 'node:test';
import { readCrawlOriginals } from '../src/lib/crawlOriginalSources.ts';

const date = '2026-12-18';
const publisher = 'https://publisher.org';

test('discovery redirects cannot swap publishers or exceed two distinct pages on one publisher', async t => {
  const fanIn = new Map(['a', 'b', 'c', 'd'].map((part, index) => [`https://${part}.index.org/link`, `${publisher}/article-${index}`]));
  const intraHost = new Map([[`${publisher}/link`, `${publisher}/original`]]);
  for (const [name, urls, redirects, wantRequest, wantOriginals] of [
    ['cross-publisher fan-in', [...fanIn.keys()], fanIn, [...fanIn.keys()], []],
    ['same-site target over budget', [`${publisher}/link`, `${publisher}/other`], intraHost,
      [`${publisher}/link`, `${publisher}/other`], [`${publisher}/other`]],
    ['same-site target within budget', [`${publisher}/link`], intraHost,
      [`${publisher}/link`, `${publisher}/original`], [`${publisher}/original`]],
  ] as const) await t.test(name, async t => {
    const visited: string[] = [];
    t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.215.14']);
    t.mock.method(https, 'get', (url: URL, _options: object, receive: (response: EventEmitter) => void) => {
      visited.push(url.href);
      const location = redirects.get(url.href);
      if (location) {
        receive(Object.assign(new EventEmitter(), { statusCode: 302, headers: { location }, destroy() {} }));
      } else {
        const response = Object.assign(new EventEmitter(), { statusCode: 200, headers: { 'content-type': 'text/html' } });
        receive(response);
        queueMicrotask(() => {
          response.emit('data', Buffer.from(`<html><head><meta property="article:published_time" content="${date}"></head><body><article><p>Avery Wells: We expect demand to change next year.</p></article></body></html>`));
          response.emit('end');
        });
      }
      return new EventEmitter();
    });
    const read = await readCrawlOriginals(urls.map(url => ({ url, publishedAt: date })), { from: date, to: date });
    assert.deepEqual([...visited].sort(), [...wantRequest].sort());
    assert.deepEqual(read.map(item => item.url), wantOriginals);
  });
});
