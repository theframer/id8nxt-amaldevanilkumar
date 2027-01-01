import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

test('static export includes every result and working local links', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const build = spawnSync(process.execPath, ['scripts/build-pages.js'], { cwd: root, encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const counts = { 'index.html': 24, 'auto_eligible.html': 8, 'staff_review.html': 15, 'no_reply.html': 1 };
  for (const [file, count] of Object.entries(counts)) {
    const html = await readFile(new URL(`../site/${file}`, import.meta.url), 'utf8');
    assert.equal((html.match(/<details>/g) ?? []).length, count);
    for (const match of html.matchAll(/href="\.\/([^"]+)"/g)) {
      await access(new URL(`../site/${match[1]}`, import.meta.url));
    }
    assert.doesNotMatch(html, /href="\/\?filter=/);
  }
});
