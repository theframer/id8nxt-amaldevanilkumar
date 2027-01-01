import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/openai-compatible.js';

test('provider cannot make a request without explicit configuration', async () => {
  const previous = process.env.AI_ALLOW_LIVE;
  delete process.env.AI_ALLOW_LIVE;
  try {
    await assert.rejects(generate({}), /explicit configuration/);
  } finally {
    if (previous === undefined) delete process.env.AI_ALLOW_LIVE;
    else process.env.AI_ALLOW_LIVE = previous;
  }
});
