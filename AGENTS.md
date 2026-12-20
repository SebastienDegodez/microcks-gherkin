# AGENTS.md

Guidance for coding agents. Humans: start with [README.md](README.md).

## What this is

A TypeScript npm package and CLI, `microcks-gherkin`, that reads tagged
`.feature` files and writes Microcks `APIExamples` and `APIMetadata`. Today
only `microcks-gherkin schema` exists; `lint` and `generate` come next.

- Tag grammar: [docs/tags.md](docs/tags.md), machine form
  [schemas/tags.schema.json](schemas/tags.schema.json).
- Decisions: [docs/adr/decisions-index.md](docs/adr/decisions-index.md).

## Commands

| Goal | Command |
|---|---|
| Install | `npm ci` |
| Lint and type-check | `npm run lint` |
| Acceptance tests | `npm test` |
| Build `dist/` | `npm run build` |

## Layout (hexagonal)

```
src/
  domain/          pure rules, no I/O (arrives with lint)
  application/     use cases and the ports they need (ports.ts)
  infrastructure/  adapters: files, terminal, parsers
  cli/             run.ts parses arguments; main.ts wires adapters (composition root)
features/          acceptance tests: .feature + step_definitions/ (Cucumber.js)
schemas/           published JSON schema of the tags, shipped in the package
docs/              tag grammar and ADRs
```

- Dependencies point inwards: `cli` → `application` → `domain`;
  `infrastructure` implements `application` ports. `domain` imports nothing
  outside itself.
- A use case never calls another use case.
- A constructor takes fewer than 7 parameters.

## How work is done

- ATDD, Skraft v2: the acceptance `.feature` and its failing steps come first
  (one `test(...)` commit), then the code that makes them pass.
- Acceptance tests enter through `run()` or a use case, in process, with
  in-memory adapters. No test touches the network.
- A surviving mutant is fixed only by adding a test when that test asserts
  something a user cares about; otherwise change the code.
- No version numbers in Markdown: the truth is `package.json`.
- `README.md` (English) and `README.fr.md` (French) say the same thing; change
  both in the same pull request.
- ADRs never link to an issue or a pull request.

## Gherkin tags: what the parser allows

A tag holds no whitespace and no `@`; ` #` starts a comment. Use table cells
or JSON escapes (`\u0020`, `\u0040`) for such text.
