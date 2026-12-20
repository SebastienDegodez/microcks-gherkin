import type { TagSchemaSource, Terminal } from './ports.js';

/** Prints the published JSON schema of the tags. */
export class ShowTagSchema {
  constructor(
    private readonly tagSchema: TagSchemaSource,
    private readonly terminal: Terminal,
  ) {}

  execute(): void {
    this.terminal.out(this.tagSchema.read());
  }
}
