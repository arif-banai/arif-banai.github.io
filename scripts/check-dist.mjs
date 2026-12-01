#!/usr/bin/env node
// Post-build sanity checks on dist/.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const pages = ['index', 'status/index', 'api/index', 'bot/index', 'line/index', 'card/index', '1999/index', 'receipt/index'];
const problems = [];

for (const p of pages) {
  if (!existsSync(join(dist, `${p}.html`))) problems.push(`missing page dist/${p}.html`);
}
for (const bad of ['MusicBot', 'musicbot']) {
  if (existsSync(join(dist, bad))) problems.push(`dist/${bad} exists: it would shadow the MusicBot docs site`);
}
for (const ep of ['experience', 'experience-all', 'projects', 'status', 'hobbies', 'education']) {
  const f = join(dist, 'api', `${ep}.json`);
  if (!existsSync(f)) { problems.push(`missing dist/api/${ep}.json`); continue; }
  try { JSON.parse(readFileSync(f, 'utf8')); } catch { problems.push(`dist/api/${ep}.json is not valid JSON`); }
}

if (problems.length) {
  console.error(`check-dist failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`check-dist ok: ${pages.length} pages, api json valid, no /MusicBot`);
