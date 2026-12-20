import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Given, Then, When } from '@cucumber/cucumber';
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { ToolWorld } from './world.js';

const publishedSchemaFile = new URL('../../schemas/tags.schema.json', import.meta.url);

When('the tester asks for the tag schema', function (this: ToolWorld) {
  this.runTool('schema');
});

When('the tester runs the command {string}', function (this: ToolWorld, command: string) {
  this.runTool(command);
});

Then('the tool prints the published tag schema', function (this: ToolWorld) {
  const published: unknown = JSON.parse(readFileSync(publishedSchemaFile, 'utf8'));
  assert.equal(this.terminal.printed.length, 1, 'the tool printed no schema');
  assert.deepEqual(JSON.parse(this.terminal.printed.join('')), published);
});

Then('the tool ends with exit code {int}', function (this: ToolWorld, code: number) {
  assert.equal(this.exitCode, code);
});

Then('the tool says that {string} is not a command', function (this: ToolWorld, command: string) {
  assert.match(this.terminal.errors.join('\n'), new RegExp(`"${command}" is not a command`));
});

Then('the tool lists the command {string}', function (this: ToolWorld, command: string) {
  assert.match(this.terminal.errors.join('\n'), new RegExp(`^\\s+${command}\\b`, 'm'));
});

Given(
  'the tag {string} with the argument {}',
  function (this: ToolWorld, tag: string, argument: string) {
    this.tagDocument = { [tag]: JSON.parse(argument) as unknown };
  },
);

When('the tag is checked against the published schema', function (this: ToolWorld) {
  this.runTool('schema');
  assert.equal(this.terminal.printed.length, 1, 'the tool printed no schema');
  const schema: unknown = JSON.parse(this.terminal.printed.join(''));
  assert.ok(typeof schema === 'object' && schema !== null, 'the schema is not a JSON object');
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  this.accepted = validate(this.tagDocument);
});

Then('the schema accepts it', function (this: ToolWorld) {
  assert.equal(this.accepted, true);
});

Then('the schema refuses it', function (this: ToolWorld) {
  assert.equal(this.accepted, false);
});

When('the tester runs {string}', function (this: ToolWorld, commandLine: string) {
  this.runTool(...commandLine.split(' ').filter((part) => part !== ''));
});
