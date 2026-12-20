import { parseArgs } from 'node:util';
import { generate } from '../generate/generate.js';
import { lint } from '../lint/lint.js';
import type { Terminal } from '../shared/terminal.js';
import { showTagSchema } from '../tag-schema/show-tag-schema.js';

const usage = `Usage: microcks-gherkin <command>

Commands:
  lint <features-folder>                  Check the tags of every .feature file
  generate <features-folder> [--out dir]  Write APIExamples and APIMetadata (default: current folder)
  schema                                  Print the JSON schema of the tags`;

const usageError = 2;

export function run(args: readonly string[], terminal: Terminal): number {
  const { positionals, values } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: { out: { type: 'string', default: '.' } },
  });
  const [command, folder] = positionals;
  if (command === 'schema') return showTagSchema(terminal);
  if (command === 'lint' && folder) return lint(folder, terminal);
  if (command === 'generate' && folder) return generate(folder, values.out, terminal);
  terminal.err(usage);
  return usageError;
}
