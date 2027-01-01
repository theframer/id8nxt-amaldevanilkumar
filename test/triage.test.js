import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractTickets, processInbox } from '../src/triage.js';

const sample = JSON.parse(await readFile(new URL('../data/sample.json', import.meta.url), 'utf8'));

test('processes every sample with a unique result and no live sending', async () => {
  const results = await processInbox(sample);
  assert.equal(results.length, 24);
  assert.equal(new Set(results.map(r => r.message_id)).size, 24);
  assert.ok(results.every(r => ['auto_eligible', 'staff_review', 'no_reply'].includes(r.decision)));
  for (const id of ['m03', 'm07', 'm08', 'm11', 'm13', 'm14', 'm15', 'm20', 'm22']) {
    assert.equal(results.find(r => r.message_id === id).decision, 'staff_review', id);
  }
  assert.equal(results.find(r => r.message_id === 'm16').decision, 'no_reply');
});

test('matches complete ticket IDs only and handles missing or ambiguous tickets', async () => {
  assert.deepEqual(extractTickets('sr 40133 and SR-40133, SR-4011'), ['SR-40133']);
  const data = structuredClone(sample);
  data.inbox = [{ id: 'x', subject: 'Status', body: 'SR-40087 and SR-40112' }];
  const [result] = await processInbox(data);
  assert.equal(result.decision, 'staff_review');
  assert.equal(result.reply_draft, null);
});

test('unverified model drafts and provider failures require staff review', async () => {
  const data = { ...sample, inbox: [sample.inbox[4]] };
  const [unsafe] = await processInbox(data, async () => ({ intent: 'service_status', draft: 'A technician will arrive at 2 sharp.' }));
  assert.equal(unsafe.decision, 'staff_review');
  const [failed] = await processInbox(data, async () => { throw new Error('provider unavailable'); });
  assert.equal(failed.decision, 'staff_review');
  assert.equal(failed.reply_draft, null);
});

test('invalid input fails rather than producing misleading results', async () => {
  await assert.rejects(processInbox({ inbox: [] }), /Expected inbox/);
  const duplicate = { ...sample, inbox: [sample.inbox[0], sample.inbox[0]] };
  await assert.rejects(processInbox(duplicate), /duplicate email/);
});
