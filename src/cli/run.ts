import type { Terminal } from '../shared/terminal.js';
import { showTagSchema } from '../tag-schema/show-tag-schema.js';

const usage = `Usage: microcks-gherkin <command>

Commands:
  schema    Print the JSON schema of the tags`;

export const exitCodes = { success: 0, usageError: 2 } as const;

export function run(args: readonly string[], terminal: Terminal): number {
  const [command] = args;
  if (command === 'schema') {
    showTagSchema(terminal);
    return exitCodes.success;
  }
  const complaint = command === undefined ? 'A command is missing.' : `"${command}" is not a command.`;
  terminal.err(`${complaint}\n\n${usage}`);
  return exitCodes.usageError;
}
