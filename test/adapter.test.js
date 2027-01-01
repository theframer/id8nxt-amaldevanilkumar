import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/openai-compatible.js';

test('configured adapter handles a mocked completion without network access', async t => {
  const names = ['AI_BASE_URL', 'AI_MODEL', 'AI_ALLOW_LIVE', 'AI_API_KEY'];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  Object.assign(process.env, { AI_BASE_URL: 'http://localhost:1234/v1', AI_MODEL: 'test-model', AI_ALLOW_LIVE: '1' });
  delete process.env.AI_API_KEY;
  t.after(() => names.forEach(name => {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }));
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'http://localhost:1234/v1/chat/completions');
    assert.equal(JSON.parse(options.body).model, 'test-model');
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ intent: 'service_status', draft: 'Example draft' }) } }] }) };
  });
  assert.deepEqual(await generate({ subject: 'Status', body: 'Example', ticket: {} }), { intent: 'service_status', draft: 'Example draft' });
  assert.equal(fetch.mock.callCount(), 1);
});
