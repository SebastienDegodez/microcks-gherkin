# AGENTS.md

Humans: start with [README.md](README.md).

## Commands

`npm ci` · `npm run lint` · `npm test` · `npm run build`

Check an example against a real Microcks, as `.github/workflows/ci.yml`
does: start `microcks/microcks-uber` on port 8585, `generate` the example,
import the contract and the output with the Microcks CLI (`microcks import`),
then `node scripts/microcks-replay.mjs <output-folder>`.

Work is done when `npm run lint` and `npm test` pass.

## Rules

- Start every change with its acceptance scenario in `features/*.feature`,
  in business words. Commit it failing (`test(...)`), then write the code
  that makes it pass. Never edit a scenario's values to make it pass.
- One folder per feature under `src/` (`src/tag-schema/`…). A slice never
  imports another slice; what two slices share goes in `src/shared/`.
  `src/cli/` only routes commands to slices.
- A constructor takes fewer than 7 parameters.
- Tests run in process, through `run()` or a slice's entry point. No network.
- Examples under `examples/` are files only (contract, `.feature`,
  `expected/`), never test code. `expected/` is written by hand before the
  code that generates it.
- A surviving mutant is not fixed by adding a test unless that test checks
  something a user sees; otherwise simplify the code.
- The tag grammar is [docs/tags.md](docs/tags.md) and
  [schemas/tags.schema.json](schemas/tags.schema.json): change both together.
- A choice that is hard to undo gets an ADR in `docs/adr/`. ADRs never link
  to an issue or a pull request.
- `README.md` and `README.fr.md` change together. No version numbers in
  Markdown: `package.json` is the truth.
- When a rule of the business is not written anywhere, stop and ask; never
  invent it.
