import { checkTags } from '../shared/check-tags.js';
import { formatDiagnostic } from '../shared/diagnostic.js';
import { readFeatureFolder } from '../shared/feature-files.js';
import type { Terminal } from '../shared/terminal.js';

/** Checks the tags of every .feature file under a folder; 1 when a problem is found. */
export function lint(folder: string, terminal: Terminal): number {
  const { features, problems } = readFeatureFolder(folder);
  const all = [...problems, ...checkTags(features)];
  if (all.length === 0) {
    terminal.out('No problem found.');
    return 0;
  }
  for (const problem of all) terminal.out(formatDiagnostic(problem));
  terminal.out(`${all.length} problem(s) found.`);
  return 1;
}
