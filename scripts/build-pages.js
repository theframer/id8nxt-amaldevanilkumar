import { mkdir, writeFile } from 'node:fs/promises';
import { renderPage } from '../src/web.js';

// GitHub Pages serves static files, so each filter gets its own HTML page.
await mkdir('site', { recursive: true });
for (const filter of ['all', 'auto_eligible', 'staff_review', 'no_reply']) {
  const filename = filter === 'all' ? 'index.html' : `${filter}.html`;
  const html = renderPage(filter)
    .replaceAll('href="/"', 'href="./index.html"')
    .replaceAll(/href="\/\?filter=(auto_eligible|staff_review|no_reply)"/g, 'href="./$1.html"')
    .replace('Local demo ·', 'Static demo ·');
  await writeFile(`site/${filename}`, html);
}
await writeFile('site/.nojekyll', '');
console.log('Built static demo in site/.');
