import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ToolWorld } from './world.js';

Given('the feature file {string}:', function (this: ToolWorld, name: string, content: string) {
  const file = join(this.features(), name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${content}\n`);
});

When('the tester lints the folder', function (this: ToolWorld) {
  this.runTool('lint', this.features());
});

Then('the tool says {string}', function (this: ToolWorld, text: string) {
  assert.ok(this.terminal.everything().includes(text), this.terminal.everything());
});

Then('the tool reports {string}', function (this: ToolWorld, problem: string) {
  const lines = this.terminal.everything().split('\n');
  assert.ok(
    lines.some((line) => line.endsWith(problem)),
    `"${problem}" not in:\n${this.terminal.everything()}`,
  );
});
