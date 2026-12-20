import { readFileSync } from 'node:fs';

const packagedSchema = new URL('../../schemas/tags.schema.json', import.meta.url);

/** The JSON schema of the tags, as shipped in the package. */
export function tagSchemaText(): string {
  return readFileSync(packagedSchema, 'utf8');
}
