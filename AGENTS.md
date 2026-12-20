# AGENTS.md

Humans: start with [README.md](README.md).

- Work with Skraft v2: acceptance design first, then software engineer.
- Commands: `npm ci`, `npm run lint`, `npm test`, `npm run build`.
- Code is cut in vertical slices, one folder per feature under `src/`
  (`src/tag-schema/`…); `src/cli/` only routes commands; `src/shared/` holds
  what several slices use. No layered (clean) architecture.
- Tag grammar: [docs/tags.md](docs/tags.md). Decisions: [docs/adr/](docs/adr/).
- `README.md` and `README.fr.md` change together. No version numbers in Markdown.
