#!/usr/bin/env node
import { PackagedTagSchema } from '../infrastructure/packaged-tag-schema.js';
import { ProcessTerminal } from '../infrastructure/process-terminal.js';
import { run } from './run.js';

process.exitCode = run(process.argv.slice(2), {
  tagSchema: new PackagedTagSchema(),
  terminal: new ProcessTerminal(),
});
