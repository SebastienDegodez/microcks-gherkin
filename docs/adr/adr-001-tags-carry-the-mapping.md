---
adr: 001
title: Tags in the .feature carry the whole mapping
status: Proposed
chosen: JSON tags that merge
decision: >
  We will read everything needed to generate Microcks examples from English
  tags in the .feature files, with JSON arguments that merge by precision,
  and no side file.
supersedes: null
date: 2026-12-20
ratified_by: null
---

# ADR-001: Tags in the .feature carry the whole mapping

**Status:** Proposed
**Date:** 2026-12-20

## Context

Teams already describe API behaviour in Gherkin. Turning those scenarios into
Microcks `APIExamples` and `APIMetadata` needs, per scenario: the API and
version, the operation, where each column goes in the request and the
response, the status, the media type, and sometimes a translation from a
business word (`Claire`) to an API value (`c-042`).

The mapping is not one to one: a field can be a constant, a column, a
composition of columns, or a translated column. One column can feed several
fields.

Gherkin constrains what a tag can be: no whitespace, no `@`, and ` #` starts
a comment. Cucumber, Reqnroll and other runners ignore tags they don't use,
so tags have no effect on test execution.

The tool must work outside any platform, from a `.feature` file alone.

## Decision

We will read the mapping only from tags written in English in the `.feature`
files: `@api`, `@get`/`@post`/…, `@request`, `@response`, `@status`, `@media`,
`@values`, `@example`, `@dispatch`, `@no-example`, with a JSON argument where
a structure is needed. Tags of the same name merge as one JSON: objects key by
key, other values replaced; the most precise level wins (`Examples` >
`Scenario` > `Rule` > `Feature`), and the last written wins within a level.
The grammar is published as a JSON schema.

## Consequences

**Positive:**
- One file to read and review: the scenario and its mock live side by side.
- A long JSON splits into several short tags without changing its meaning.
- Editors and agents can check tags against the published schema.
- Any team using Gherkin can adopt it; nothing ties it to one platform.

**Negative / trade-offs:**
- JSON in tags is dense; a text with spaces needs a table cell or `\u0020`.
- A team that cannot edit its `.feature` files cannot use the tool as is.
- A tag reaches an `Examples` block, never a single row: a special case takes
  its own block.

**Neutral:**
- The older `@operation:VERB_/path` stays accepted.
- Business text stays in the team's language; only tags are English.

## Alternatives Rejected

| Alternative | Reason rejected |
|---|---|
| A side mapping file (YAML) next to the features | Two files drift apart; the reviewer of a scenario no longer sees its mock. Kept in mind only for teams that cannot edit their features |
| Reading the response from `Then` steps with patterns | Step wording varies by team and language; patterns would be a second grammar to learn and to keep in sync |
| One tag per field (`@body.pastry(<pastry>)`) | Paths and values with dots, brackets and quotes become an ad hoc syntax; JSON is already known and has a schema language |
| Concatenating arrays when tags merge | Makes order depend on where tags sit; replacing keeps "most precise wins" true for every value |
