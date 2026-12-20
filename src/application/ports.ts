/** Where the published tag schema is read from. */
export interface TagSchemaSource {
  read(): string;
}

/** What the tool tells the person who runs it. */
export interface Terminal {
  out(text: string): void;
  err(text: string): void;
}
