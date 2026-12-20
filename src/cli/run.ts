import type { TagSchemaSource, Terminal } from '../application/ports.js';
import { ShowTagSchema } from '../application/show-tag-schema.js';

export interface Dependencies {
  readonly tagSchema: TagSchemaSource;
  readonly terminal: Terminal;
}

const usage = `Usage: microcks-gherkin <command>

Commands:
  schema    Print the JSON schema of the tags`;

export const exitCodes = { success: 0, usageError: 2 } as const;

export function run(args: readonly string[], dependencies: Dependencies): number {
  const [command] = args;
  if (command === 'schema') {
    new ShowTagSchema(dependencies.tagSchema, dependencies.terminal).execute();
    return exitCodes.success;
  }
  const complaint = command === undefined ? 'A command is missing.' : `"${command}" is not a command.`;
  dependencies.terminal.err(`${complaint}\n\n${usage}`);
  return exitCodes.usageError;
}
