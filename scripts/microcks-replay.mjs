#!/usr/bin/env node
// Replays every request of the APIExamples files of a folder against a
// running Microcks, where they were imported with the Microcks CLI, and
// checks each response.
// Usage: node scripts/microcks-replay.mjs <folder> [microcks-url]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const [folder, microcks = 'http://localhost:8585'] = process.argv.slice(2);
if (!folder) {
  console.error('Usage: node scripts/microcks-replay.mjs <folder> [microcks-url]');
  process.exit(2);
}

const generated = readdirSync(folder).map((name) => join(folder, name));

let checked = 0;
for (const file of generated) {
  const document = parse(readFileSync(file, 'utf8'));
  if (document.kind !== 'APIExamples') continue;
  const { name, version } = document.metadata;
  for (const [operation, examples] of Object.entries(document.operations)) {
    const [method, path] = operation.split(' ');
    for (const [exampleName, { request = {}, response }] of Object.entries(examples)) {
      // Parameters named in the path fill it, the others go in the query.
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(request.parameters ?? {})) {
        if (!path.includes(`{${key}}`)) query.append(key, String(value));
      }
      const filled = path.replaceAll(/\{([^}]+)\}/gu, (_, key) => encodeURIComponent(String(request.parameters[key])));
      const search = query.size > 0 ? `?${query}` : '';
      const url = `${microcks}/rest/${encodeURIComponent(name)}/${encodeURIComponent(version)}${filled}${search}`;
      const reply = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...request.headers },
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
      });
      const body = await reply.text();
      assert.equal(String(reply.status), String(response.status), `${exampleName}: status (${body})`);
      if (response.body !== undefined) {
        assert.deepEqual(JSON.parse(body), response.body, `${exampleName}: body`);
      }
      console.log(`ok ${operation} ${exampleName} → ${reply.status}`);
      checked += 1;
    }
  }
}
assert.ok(checked > 0, 'no example was checked');
console.log(`${checked} example(s) served by Microcks as expected`);
