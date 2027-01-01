import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { processInbox } from './triage.js';
import { loadProvider } from './provider.js';

try {
  const input = process.argv[2] ?? 'data/sample.json';
  const data = JSON.parse(await readFile(input, 'utf8'));
  const results = await processInbox(data, await loadProvider());
  await mkdir('output', { recursive: true });
  await writeFile('output/results.json', JSON.stringify(results, null, 2) + '\n');
  const counts = Object.fromEntries(['auto_eligible', 'staff_review', 'no_reply']
    .map(key => [key, results.filter(r => r.decision === key).length]));
  console.log(`Processed ${results.length} emails. ${JSON.stringify(counts)}\nSaved output/results.json. No emails were sent.`);
} catch (error) {
  console.error(`Processing failed: ${error.message}`);
  process.exitCode = 1;
}
