#!/usr/bin/env node
// Replays every request of an example's APIExamples against a running
// Microcks, where the example was imported with the Microcks CLI, and
// checks each response.
// Usage: node scripts/microcks-replay.mjs <example-folder> [microcks-url]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const [folder, microcks = 'http://localhost:8585'] = process.argv.slice(2);
if (!folder) {
  console.error('Usage: node scripts/microcks-replay.mjs <example-folder> [microcks-url]');
  process.exit(2);
}

const expected = join(folder, 'expected');
const generated = readdirSync(expected).map((name) => join(expected, name));

let checked = 0;
for (const file of generated) {
  const document = parse(readFileSync(file, 'utf8'));
  if (document.kind !== 'APIExamples') continue;
  const { name, version } = document.metadata;
  for (const [operation, examples] of Object.entries(document.operations)) {
    const [method, path] = operation.split(' ');
    for (const [exampleName, { request = {}, response }] of Object.entries(examples)) {
      const url = `${microcks}/rest/${encodeURIComponent(name)}/${encodeURIComponent(version)}${path}`;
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
