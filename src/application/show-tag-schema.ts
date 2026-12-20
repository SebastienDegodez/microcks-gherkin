import type { TagSchemaSource, Terminal } from './ports.js';

export class ShowTagSchema {
  constructor(
    private readonly tagSchema: TagSchemaSource,
    private readonly terminal: Terminal,
  ) {}

  execute(): void {
    // RED: behaviour comes with the software engineer.
  }
}
