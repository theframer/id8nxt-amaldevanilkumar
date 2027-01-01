import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { processInbox } from './triage.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const labels = { auto_eligible: 'Auto-eligible', staff_review: 'Staff review', no_reply: 'No reply' };
const sample = JSON.parse(await readFile(new URL('../data/sample.json', import.meta.url), 'utf8'));
const results = await processInbox(sample);
const emails = new Map(sample.inbox.map(mail => [mail.id, mail]));

export function renderPage(filter) {
  const selected = Object.hasOwn(labels, filter) ? filter : 'all';
  const cards = Object.entries(labels).map(([key, label]) =>
    `<a class="card" href="/?filter=${key}"><strong>${results.filter(r => r.decision === key).length}</strong>${label}</a>`).join('');
  const rows = results.filter(r => selected === 'all' || r.decision === selected).map(r => {
    const mail = emails.get(r.message_id);
    return `<details><summary><span class="badge ${r.decision}">${labels[r.decision]}</span> <b>${escape(mail.subject)}</b> <small>${escape(r.message_id)}</small></summary>
      <p><b>Ticket</b> ${escape(r.matched_ticket_id ?? 'No match')}</p>
      <p><b>Intent</b> ${escape(r.intent)}</p><p><b>Reasons</b> ${escape(r.risk_reasons.join(', ') || 'No rule flags')}</p>
      <p><b>Reply draft</b> ${escape(r.reply_draft ?? 'No draft generated')}</p></details>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kelvin Support Email Automation</title>
  <style>body{font:16px/1.5 system-ui,sans-serif;color:#172536;background:#f4f6fa;margin:0}main{max-width:900px;margin:32px auto;padding:0 20px}h1{line-height:1.2}a{color:#18549b}.cards{display:flex;gap:12px;flex-wrap:wrap}.card,details{background:white;border:1px solid #d5deea;border-radius:9px;padding:16px}.card{flex:1;min-width:130px;text-decoration:none}.card strong{display:block;font-size:28px}details{margin:10px 0}summary{cursor:pointer}small{color:#53657a}.badge{display:inline-block;padding:3px 9px;border-radius:12px;font-size:13px;background:#e7edf5}.auto_eligible{background:#dff4e7}.staff_review{background:#fff0d5}nav{margin:20px 0}.muted{color:#53657a}</style></head>
  <body><main><h1>Kelvin Support Email Automation</h1><p class="muted">Local demo · ${results.length} sample emails · Template mode · No emails sent</p>
  <div class="cards">${cards}</div><nav><a href="/">All results</a> · <a href="/?filter=auto_eligible">Auto-eligible</a> · <a href="/?filter=staff_review">Staff review</a> · <a href="/?filter=no_reply">No reply</a></nav>
  <h2>${selected === 'all' ? 'Email results' : labels[selected]}</h2><p>Expand a result to see its reasoning and draft.</p>${rows}</main></body></html>`;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (req.method !== 'GET' || url.pathname !== '/') { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" });
  res.end(renderPage(url.searchParams.get('filter')));
});
const port = Number(process.env.PORT ?? 8766);
server.listen(port, '127.0.0.1', () => console.log(`Kelvin demo: http://127.0.0.1:${port}`));
}
