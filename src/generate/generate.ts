import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { checkTags } from '../shared/check-tags.js';
import { formatDiagnostic } from '../shared/diagnostic.js';
import { readFeatureFolder } from '../shared/feature-files.js';
import type { Terminal } from '../shared/terminal.js';
import { casesOf } from './cases.js';
import { microcksFiles } from './microcks-files.js';

/** Writes the APIExamples and APIMetadata of the features into a folder. */
export function generate(folder: string, output: string, terminal: Terminal): number {
  const { features, problems } = readFeatureFolder(folder);
  const tagProblems = [...problems, ...checkTags(features)];
  const generated = tagProblems.length === 0 ? microcksFiles(casesOf(features)) : undefined;
  const all = [...tagProblems, ...(generated?.problems ?? [])];
  if (!generated || all.length > 0) {
    for (const problem of all) terminal.out(formatDiagnostic(problem));
    terminal.out(`${all.length} problem(s) found, nothing generated.`);
    return 1;
  }
  for (const warning of generated.warnings) terminal.err(`warning: ${warning}`);
  mkdirSync(output, { recursive: true });
  for (const file of generated.files) {
    const path = join(output, file.name);
    writeFileSync(path, stringify(file.content, { lineWidth: 0 }));
    terminal.out(`wrote ${path}`);
  }
  return 0;
}
