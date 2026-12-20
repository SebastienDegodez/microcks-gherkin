import { readFileSync } from 'node:fs';
import type { Terminal } from '../shared/terminal.js';

const packagedSchema = new URL('../../schemas/tags.schema.json', import.meta.url);

/** Prints the JSON schema of the tags shipped in the package. */
export function showTagSchema(terminal: Terminal): void {
  terminal.out(readFileSync(packagedSchema, 'utf8'));
}
