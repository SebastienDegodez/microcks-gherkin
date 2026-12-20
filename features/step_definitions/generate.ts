import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Then, When } from '@cucumber/cucumber';
import { parse } from 'yaml';
import type { ToolWorld } from './world.js';

interface ApiExamples {
  operations: Record<string, Record<string, { request?: { body?: unknown } }>>;
}

function readYaml(file: string): unknown {
  return parse(readFileSync(file, 'utf8'));
}

function generatedExamples(world: ToolWorld): ApiExamples {
  const file = world.generatedFiles().find((name) => name.endsWith('-examples.yaml'));
  assert.ok(file, `no APIExamples generated, only: ${world.generatedFiles().join(', ')}`);
  const examples: ApiExamples = parse(readFileSync(join(world.output(), file), 'utf8'));
  return examples;
}

When('the tester generates the examples of {string}', function (this: ToolWorld, folder: string) {
  this.runTool('generate', folder, '--out', this.output());
});

When('the tester generates the examples of the folder', function (this: ToolWorld) {
  this.runTool('generate', this.features(), '--out', this.output());
});

Then('the generated files are the ones of {string}', function (this: ToolWorld, expected: string) {
  const names = readdirSync(expected).toSorted();
  assert.deepEqual(this.generatedFiles().toSorted(), names, this.terminal.everything());
  for (const name of names) {
    assert.deepEqual(readYaml(join(this.output(), name)), readYaml(join(expected, name)), name);
    assert.ok(this.terminal.printed.includes(`wrote ${join(this.output(), name)}`), this.terminal.everything());
  }
});

Then(
  'the example {string} of {string} sends the body {}',
  function (this: ToolWorld, example: string, operation: string, body: string) {
    const sent = generatedExamples(this).operations[operation]?.[example]?.request?.body;
    assert.deepEqual(sent, JSON.parse(body));
  },
);

Then('no file is generated', function (this: ToolWorld) {
  assert.deepEqual(this.generatedFiles(), []);
});

Then('no {string} is generated', function (this: ToolWorld, name: string) {
  assert.ok(!this.generatedFiles().includes(name), `${name} was generated`);
});

Then(
  '{string} has only the examples {string}',
  function (this: ToolWorld, operation: string, names: string) {
    const examples = generatedExamples(this).operations[operation] ?? {};
    assert.deepEqual(Object.keys(examples), names.split(', '));
  },
);

Then('the tool warns {string}', function (this: ToolWorld, warning: string) {
  assert.ok(this.terminal.errors.join('\n').includes(warning), this.terminal.everything());
});

Then(
  'the example {string} of {string} is:',
  function (this: ToolWorld, example: string, operation: string, expected: string) {
    assert.deepEqual(generatedExamples(this).operations[operation]?.[example], JSON.parse(expected));
  },
);

function dispatcherOf(world: ToolWorld, operation: string): unknown {
  const metadata: { operations: Record<string, unknown> } = parse(
    readFileSync(join(world.output(), 'pastry-metadata.yaml'), 'utf8'),
  );
  return metadata.operations[operation];
}

Then(
  'the dispatcher of {string} is {string} with the rules {string}',
  function (this: ToolWorld, operation: string, dispatcher: string, rules: string) {
    assert.deepEqual(dispatcherOf(this, operation), { dispatcher, dispatcherRules: rules });
  },
);

Then(
  'the dispatcher of {string} is {string} with the rules:',
  function (this: ToolWorld, operation: string, dispatcher: string, rules: string) {
    assert.deepEqual(dispatcherOf(this, operation), { dispatcher, dispatcherRules: rules });
  },
);

Then('the generated files are {string}', function (this: ToolWorld, names: string) {
  assert.deepEqual(this.generatedFiles().toSorted(), names.split(', '));
});
