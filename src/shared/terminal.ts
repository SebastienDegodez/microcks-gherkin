/** What the tool tells the person who runs it. */
export interface Terminal {
  out(text: string): void;
  err(text: string): void;
}

export class ProcessTerminal implements Terminal {
  out(text: string): void {
    process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
  }

  err(text: string): void {
    process.stderr.write(text.endsWith('\n') ? text : `${text}\n`);
  }
}
