import assert from 'node:assert/strict';
import test from 'node:test';
import { Type } from '@google/genai';
import { generateDeepSeekContent } from './deepseek.ts';

test('DeepSeek receives the text history and JSON schema', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, 'https://api.deepseek.com/chat/completions');
    assert.equal(new Headers(options.headers).get('authorization'), 'Bearer test-key');
    assert.equal(options.redirect, 'error');
    const body = JSON.parse(String(options.body));
    assert.equal(body.model, 'deepseek-flash');
    assert.deepEqual(body.response_format, { type: 'json_object' });
    assert.match(body.messages[0].content, /"type":"object"/);
    assert.deepEqual(body.messages.slice(1), [
      { role: 'assistant', content: 'Previous answer' },
      { role: 'user', content: 'Latest question' },
    ]);
    return Response.json({ choices: [{ message: { content: '{"answer":"Example"}' } }] });
  });
  const result = await generateDeepSeekContent('test-key', {
    contents: [
      { role: 'model', parts: [{ text: 'Previous answer' }] },
      { role: 'user', parts: [{ text: 'Latest question' }] },
    ],
    config: { responseMimeType: 'application/json', responseSchema: { type: Type.OBJECT } },
  }, 5_000);
  assert.equal(result.text, '{"answer":"Example"}');
});

test('DeepSeek web tools preserve provider grounding and reject an unread page', async (t) => {
  const source = { url: 'https://example.com/published', title: 'Original publication' };
  t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
    const isSearch = body.tools[0].type === 'deepseek_web_search';
    assert.equal(body.response_format, undefined);
    return Response.json({ choices: [{ message: {
      content: 'Example text',
      server_tool_calls: [{ calls: isSearch ? [
        { status: 'completed', type: 'deepseek_web_search', sources: [source] },
      ] : [] }],
    } }] });
  });
  const search = await generateDeepSeekContent('test-key', {
    contents: 'Search', config: { tools: [{ googleSearch: {} }] },
  }, 5_000);
  assert.deepEqual(search.candidates?.[0]?.groundingMetadata?.groundingChunks, [
    { web: { uri: source.url, title: source.title } },
  ]);
  const read = await generateDeepSeekContent('test-key', {
    contents: 'Read URL', config: { tools: [{ urlContext: {} }] },
  }, 5_000);
  assert.equal(read.text, '');
});

test('DeepSeek errors do not pass the provider body or key through to the caller', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'test-key' }, { status: 401 }));
  await assert.rejects(generateDeepSeekContent('test-key', { contents: 'Question' }, 5_000),
    (error: Error & { code: string }) => error.code === 'AUTH_ERROR' && !error.message.includes('test-key'));
});
