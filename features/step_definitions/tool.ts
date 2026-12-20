import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Given, Then, When, World, setWorldConstructor } from '@cucumber/cucumber';
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { TagSchemaSource, Terminal } from '../../src/application/ports.js';
import { run } from '../../src/cli/run.js';

const publishedSchemaFile = new URL('../../schemas/tags.schema.json', import.meta.url);

class PublishedTagSchema implements TagSchemaSource {
  read(): string {
    return readFileSync(publishedSchemaFile, 'utf8');
  }
}

class RecordingTerminal implements Terminal {
  readonly printed: string[] = [];
  readonly errors: string[] = [];
  out(text: string): void {
    this.printed.push(text);
  }
  err(text: string): void {
    this.errors.push(text);
  }
}

class ToolWorld extends World {
  terminal = new RecordingTerminal();
  exitCode: number | undefined;
  tagDocument: Record<string, unknown> = {};
  accepted: boolean | undefined;

  runTool(...args: string[]): void {
    this.exitCode = run(args, { tagSchema: new PublishedTagSchema(), terminal: this.terminal });
  }
}

setWorldConstructor(ToolWorld);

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
  const schema = JSON.parse(this.terminal.printed.join('')) as object;
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  this.accepted = validate(this.tagDocument);
});

Then('the schema accepts it', function (this: ToolWorld) {
  assert.equal(this.accepted, true);
});

Then('the schema refuses it', function (this: ToolWorld) {
  assert.equal(this.accepted, false);
});
