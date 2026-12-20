import type { TagSchemaSource, Terminal } from '../application/ports.js';

export interface Dependencies {
  readonly tagSchema: TagSchemaSource;
  readonly terminal: Terminal;
}

export function run(_args: readonly string[], _dependencies: Dependencies): number {
  return -1;
}
