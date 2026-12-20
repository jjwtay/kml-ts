# Contributing

kml-ts is an npm workspaces monorepo: every package lives in `packages/*`,
and this site lives in `docs/`. The conventions are in
[AGENTS.md](https://github.com/jjwtay/kml-ts/blob/main/AGENTS.md); in short,
changes are test-driven, strictly typed, linted with oxlint and formatted
with oxfmt.

## Commands

```sh
npm install
npm run generate    # types from schemas/, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # this site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

`.github/workflows/ci.yml` runs `npm run check` on every pull request and on
every push to `main`.

## Generated code

Everything under `packages/*/src/generated/` is written by
`npm run generate` and committed. Do not edit it; change the generator
(`scripts/generate/`), or update `@xmlez/xsd-codegen` and `@xmlez/xml-docs`,
and run the script again. `npm run generate:check`, part of `npm run check`,
fails when the committed modules are out of date.

The schemas in `schemas/<host>/<path>` are unmodified copies of the published
files, laid out by their URL, so generation never uses the network. To add a
schema, save it at the path of its URL and add a target to
`scripts/generate/targets.ts`.
