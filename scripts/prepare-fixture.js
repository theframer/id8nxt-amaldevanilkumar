import { readFile, writeFile, mkdir } from 'node:fs/promises';

// Preserve risk cues while removing identifier values from the public fixture.
const source = JSON.parse(await readFile('client-inbox.json', 'utf8'));
const redact = text => text
  .replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, '[REDACTED ID NUMBER]')
  .replace(/\+91[\s-]*\d[\d\s-]{8,}\d/g, '[REDACTED PHONE]');
const fixture = {
  about: 'Official fictional sample, with personal identifier values redacted.',
  inbox: source.inbox.map(m => ({ ...m, subject: redact(m.subject), body: redact(m.body) })),
  open_tickets_export: source.open_tickets_export
};
await mkdir('data', { recursive: true });
await writeFile('data/sample.json', JSON.stringify(fixture, null, 2) + '\n');
