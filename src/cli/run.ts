import { generate } from '../generate/generate.js';
import { lint } from '../lint/lint.js';
import type { Terminal } from '../shared/terminal.js';
import { showTagSchema } from '../tag-schema/show-tag-schema.js';

const usage = `Usage: microcks-gherkin <command>

Commands:
  lint <features-folder>                  Check the tags of every .feature file
  generate <features-folder> [--out dir]  Write APIExamples and APIMetadata (default: current folder)
  schema                                  Print the JSON schema of the tags`;

export const exitCodes = { success: 0, usageError: 2 } as const;

function usageError(terminal: Terminal, complaint: string): number {
  terminal.err(`${complaint}\n\n${usage}`);
  return exitCodes.usageError;
}

function option(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

export function run(args: readonly string[], terminal: Terminal): number {
  const [command, folder] = args;
  switch (command) {
    case 'schema':
      showTagSchema(terminal);
      return exitCodes.success;
    case 'lint':
      return folder ? lint(folder, terminal) : usageError(terminal, 'lint needs a features folder.');
    case 'generate':
      return folder
        ? generate(folder, option(args, '--out') ?? '.', terminal)
        : usageError(terminal, 'generate needs a features folder.');
    case undefined:
      return usageError(terminal, 'A command is missing.');
    default:
      return usageError(terminal, `"${command}" is not a command.`);
  }
}
