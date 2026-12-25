# Contributing

kml-ts is an npm workspaces monorepo: every package lives in `packages/*`,
and this site lives in `docs/`. The conventions are in
[AGENTS.md](https://github.com/jjwtay/kml-ts/blob/main/AGENTS.md); in short,
changes are test-driven, strictly typed, linted with oxlint and formatted
with oxfmt.

## Commands

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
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
files, laid out by their URL. To add a schema, save it at the path of its URL
and add a target to `scripts/generate/targets.ts`.

Google's `gx` schema and the xAL address schema of OASIS are marked "All
rights reserved", so they are not in the repository. `npm run generate` and
`npm run generate:check` download them the first time and keep them in
`node_modules/.cache/`, so they need the network once after each `npm ci`.
The SHA-256 of each is pinned in `scripts/generate/downloaded-schemas.ts`, and
generation fails when the published file is another one. To take a new
version, review what it changes, update the hash and generate again.

Where a schema is narrower than its publisher's documentation and real files,
`scripts/generate/schema-amendments.ts` changes it before the types are
generated. So far that is the values of `gx:altitudeMode`, and `gx:fovy`.

## Releasing

All `@kml-ts/*` packages share one version, managed with
[changesets](https://github.com/changesets/changesets):

```sh
npm run changeset   # describe a change that should be released; commit the file
npm run version     # apply pending changesets: versions, changelogs, lockfile
npm run release     # npm run check, then publish what is not on npm yet
```

Packages are published with only `dist`. In this repository each package's
`exports` also has a `@kml-ts/source` condition pointing at its TypeScript
source, so that tests never need a build; `scripts/source-condition.ts`
removes it from `package.json` while a package is packed (`prepack`) and
puts it back afterwards (`postpack`).

## Test fixtures

The parser's KML fixtures are in `packages/parser/tests/fixtures/`:

- `kml/` holds files written the way the builder writes KML (canonical
  values, schema order), so a round trip must give back the same KML exactly.
  Add a file there and list it in `kml-files.ts` with the versions it is read
  as.
- KMZ archives for the zip adapters are in
  `packages/zip-adapter-testing/fixtures/`, with the suite every adapter
  passes, `describeZipAdapter`, and `describeZipWriter` for one that writes. A new
  adapter package calls them from its tests.
- `describeRealKmzFiles`, called by the fflate adapter's tests only, reads real
  KMZ files: every link has to find its asset, and the KML has to survive two
  round trips. They are listed in
  `packages/zip-adapter-testing/src/internal/real-files.ts`. Those whose
  licence allows a copy are in `fixtures/`. Three of Google's do not have such
  terms, so the first `npm test` downloads them (about 10 MB) and keeps them in
  `node_modules/.cache/kml-ts-fixtures/`; that run needs a network connection.
- `third-party/` holds unmodified files written by others, with a README and
  the licence of each source. They are compared by what they contain: every
  element, attribute and value. Add a file there only when its licence allows
  redistribution, and list it in `third-party-files.ts`: in
  `THIRD_PARTY_FILES` when it is valid KML, and in `SLOPPY_THIRD_PARTY_FILES`
  when only the default read options read it. A file with elements
  that KML does not have goes in `THIRD_PARTY_FILES_WITH_UNKNOWN_ELEMENTS`.
