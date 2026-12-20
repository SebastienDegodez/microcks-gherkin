import { readFileSync } from 'node:fs';
import type { TagSchemaSource } from '../application/ports.js';

/** The schema shipped in the package, at schemas/tags.schema.json. */
export class PackagedTagSchema implements TagSchemaSource {
  private readonly file = new URL('../../schemas/tags.schema.json', import.meta.url);

  read(): string {
    return readFileSync(this.file, 'utf8');
  }
}
