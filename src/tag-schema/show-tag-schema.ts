import { tagSchemaText } from '../shared/tag-schema.js';
import type { Terminal } from '../shared/terminal.js';

/** Prints the JSON schema of the tags shipped in the package. */
export function showTagSchema(terminal: Terminal): number {
  terminal.out(tagSchemaText());
  return 0;
}
