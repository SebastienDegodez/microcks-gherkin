import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { World, setWorldConstructor } from '@cucumber/cucumber';
import { run } from '../../src/cli/run.js';
import type { Terminal } from '../../src/shared/terminal.js';

class RecordingTerminal implements Terminal {
  readonly printed: string[] = [];
  readonly errors: string[] = [];
  out(text: string): void {
    this.printed.push(text);
  }
  err(text: string): void {
    this.errors.push(text);
  }
  everything(): string {
    return [...this.printed, ...this.errors].join('\n');
  }
}

export class ToolWorld extends World {
  terminal = new RecordingTerminal();
  exitCode: number | undefined;
  tagDocument: Record<string, unknown> = {};
  accepted: boolean | undefined;
  private featureFolder: string | undefined;
  private outputFolder: string | undefined;

  runTool(...args: string[]): void {
    this.exitCode = run(args, this.terminal);
  }

  features(): string {
    this.featureFolder ??= mkdtempSync(join(tmpdir(), 'features-'));
    return this.featureFolder;
  }

  output(): string {
    this.outputFolder ??= mkdtempSync(join(tmpdir(), 'generated-'));
    return this.outputFolder;
  }

  generatedFiles(): string[] {
    return readdirSync(this.output());
  }
}

setWorldConstructor(ToolWorld);
