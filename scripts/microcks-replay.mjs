#!/usr/bin/env node
// Checks that a running Microcks serves every example of the APIExamples
// files of a folder, once imported with the Microcks CLI with their contract.
// Request-response examples are replayed against the mock: over HTTP, over
// gRPC when the contract is a .proto, posted as they are to the GraphQL
// endpoint when it is a .graphql. Events are listened to: over WebSocket on
// the async minion, or on Kafka through the console consumer of the broker's
// container, as the contract's server says.
// Usage: node scripts/microcks-replay.mjs <folder> <contract> [microcks-url]
// Environment: MICROCKS_WS (ws://localhost:8081), KAFKA_CONTAINER (kafka),
// MICROCKS_GRPC (localhost:9090).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as grpc from '@grpc/grpc-js';
import { loadSync } from '@grpc/proto-loader';
import { parse } from 'yaml';

const [folder, contractFile, microcks = 'http://localhost:8585'] = process.argv.slice(2);
if (!folder || !contractFile) {
  console.error('Usage: node scripts/microcks-replay.mjs <folder> <contract> [microcks-url]');
  process.exit(2);
}
const websocket = process.env.MICROCKS_WS ?? 'ws://localhost:8081';
const kafkaContainer = process.env.KAFKA_CONTAINER ?? 'kafka';
const grpcTarget = process.env.MICROCKS_GRPC ?? 'localhost:9090';
const proto = contractFile.endsWith('.proto');
const graphql = contractFile.endsWith('.graphql');
const contract = proto || graphql ? {} : parse(readFileSync(contractFile, 'utf8'));
const protocols = new Set(Object.values(contract.servers ?? {}).map((server) => server.protocol));

async function replay(name, version, operation, examples) {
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
  }
}

// Microcks takes and gives gRPC messages as JSON, with the field names
// protobuf gives them in JSON (lowerCamelCase) and no default values.
function grpcClient(name) {
  const definition = grpc.loadPackageDefinition(loadSync(contractFile, { longs: String, enums: String }));
  const Service = name.split('.').reduce((node, key) => node?.[key], definition);
  assert.ok(Service, `${name} is not a service of ${contractFile}`);
  return new Service(grpcTarget, grpc.credentials.createInsecure());
}

async function call(name, version, operation, examples) {
  const client = grpcClient(name);
  for (const [exampleName, { request = {}, response = {} }] of Object.entries(examples)) {
    const reply = await new Promise((resolve, reject) => {
      client[operation](request.body ?? {}, (error, message) => (error ? reject(error) : resolve(message)));
    });
    assert.deepEqual(reply, response.body ?? {}, `${exampleName}: body`);
    console.log(`ok ${name} ${version} ${operation} ${exampleName}`);
  }
  client.close();
}

// The example's body holds the query and its variables, as a client sends them.
async function ask(name, version, operation, examples) {
  const url = `${microcks}/graphql/${encodeURIComponent(name)}/${encodeURIComponent(version)}`;
  for (const [exampleName, { request = {}, response }] of Object.entries(examples)) {
    assert.ok(request.body?.query, `${exampleName}: no query in the request body to send`);
    const reply = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...request.headers },
      body: JSON.stringify(request.body),
    });
    const body = await reply.text();
    assert.equal(reply.status, 200, `${exampleName}: status (${body})`);
    assert.deepEqual(JSON.parse(body), response.body, `${exampleName}: body`);
    console.log(`ok ${operation} ${exampleName} → ${reply.status}`);
  }
}

// Microcks publishes every example of an operation at each tick: listen
// until each one went by, or fail after a while.
function overWebSocket(name, version, target, expected) {
  const url = `${websocket}/api/ws/${encodeURIComponent(name)}/${encodeURIComponent(version)}/${target}`;
  return new Promise((resolve, reject) => {
    const received = [];
    const socket = new WebSocket(url);
    const timer = setTimeout(() => {
      socket.close();
      reject(new Error(`${url}: only received ${JSON.stringify(received)}`));
    }, 30_000);
    socket.addEventListener('message', ({ data }) => {
      received.push({ payload: JSON.parse(String(data)) });
      if (received.length >= expected) {
        clearTimeout(timer);
        socket.close();
        resolve(received);
      }
    });
  });
}

function onKafka(name, version, target, expected) {
  const topic = `${name}-${version}-${target.replaceAll('/', '-')}`;
  const output = execFileSync('docker', [
    'exec', kafkaContainer, '/opt/kafka/bin/kafka-console-consumer.sh',
    '--bootstrap-server', 'localhost:9092', '--topic', topic,
    '--max-messages', String(expected), '--timeout-ms', '30000',
    '--formatter-property', 'print.headers=true',
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  // Each message is a line: its headers, a tab, then its payload.
  return output.split('\n').filter((line) => line.includes('\t')).map((line) => {
    const [headers, payload] = line.split('\t');
    const pairs = headers === 'NO_HEADERS' ? [] : headers.split(',').map((pair) => [pair.slice(0, pair.indexOf(':')), pair.slice(pair.indexOf(':') + 1)]);
    return { headers: Object.fromEntries(pairs), payload: JSON.parse(payload) };
  });
}

async function listen(name, version, operation, examples) {
  const target = operation.slice(operation.indexOf(' ') + 1);
  const expected = Object.values(examples).map(({ eventMessage }) => eventMessage);
  // Enough messages for every example to go by twice, whatever the order.
  const count = expected.length * 2;
  const received = protocols.has('kafka')
    ? onKafka(name, version, target, count)
    : await overWebSocket(name, version, target, count);
  for (const [exampleName, { eventMessage }] of Object.entries(examples)) {
    const seen = received.some((message) => {
      try {
        assert.deepEqual(message.payload, eventMessage.payload);
        if (eventMessage.headers && message.headers) assert.deepEqual(message.headers, eventMessage.headers);
        return true;
      } catch {
        return false;
      }
    });
    assert.ok(seen, `${exampleName}: not received in ${JSON.stringify(received)}`);
    console.log(`ok ${operation} ${exampleName} received`);
  }
}

let checked = 0;
for (const file of readdirSync(folder).map((name) => join(folder, name))) {
  const document = parse(readFileSync(file, 'utf8'));
  if (document.kind !== 'APIExamples') continue;
  const { name, version } = document.metadata;
  for (const [operation, examples] of Object.entries(document.operations)) {
    const events = Object.values(examples).some((example) => example.eventMessage);
    const check = proto ? call : graphql ? ask : replay;
    await (events ? listen : check)(name, version, operation, examples);
    checked += Object.keys(examples).length;
  }
}
assert.ok(checked > 0, 'no example was checked');
console.log(`${checked} example(s) served by Microcks as expected`);
