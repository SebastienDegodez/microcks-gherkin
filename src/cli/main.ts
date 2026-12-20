#!/usr/bin/env node
import { ProcessTerminal } from '../shared/terminal.js';
import { run } from './run.js';

process.exitCode = run(process.argv.slice(2), new ProcessTerminal());
