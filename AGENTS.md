# AGENTS.md

## Project Overview

This repository houses the `@kml-ts` packages: TypeScript types generated from the KML XML Schemas, one package per supported KML version, and a parser package built on them. Every package lives under `packages/*`.

- **`@kml-ts/kml22-gx`** (`packages/kml22-gx`): types for OGC KML 2.2 with the Google `gx` extension. Types only.
- **`@kml-ts/kml23`** (`packages/kml23`): types for OGC KML 2.3. Types only.
- **`@kml-ts/parser`** (`packages/parser`): parses and builds KML, choosing the version from the document, and reads and writes KMZ archives through the `ZipAdapter` interface it exports. Its entry points `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23` handle one version each.
- **`@kml-ts/geojson`** (`packages/geojson`): converts documents of `@kml-ts/parser`, which is a peer dependency, to GeoJSON and back.
- **`@kml-ts/zip-adapter-fflate`**, **`-jszip`**, **`-unzipit`**, **`-zip-js`** (`packages/zip-adapter-*`): one `ZipAdapter` each, backed by the zip library in its name, which is its only runtime dependency. `@kml-ts/parser` is a peer dependency.
- **`@kml-ts/zip-adapter-testing`** (`packages/zip-adapter-testing`): private and not published. `describeZipAdapter` declares the tests every zip adapter must pass, `describeZipWriter` those of an adapter that has the optional `write`, and `describeZipStreams` those of one whose files have the optional `stream`; each adapter package's tests call them. `describeRealKmzFiles` reads real KMZ files, three of them downloaded and cached like the schemas; only the fflate adapter's tests call it.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest (with type-level tests via `expectTypeOf`)
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)
- **Code Generation:** `@xmlez/xsd-codegen` (types from XSD) and `@xmlez/xml-docs` (parsers from types), run by `npm run generate`

## Repository Structure

```text
├── packages/
│   ├── kml22-gx/             # Types: KML 2.2 + gx
│   ├── kml23/                # Types: KML 2.3
│   ├── geojson/              # KML to GeoJSON and back
│   ├── zip-adapter-<lib>/    # A ZipAdapter backed by one zip library
│   ├── zip-adapter-testing/  # Private: the tests every zip adapter passes
│   └── parser/               # Parser and builder for both
│       ├── src/
│       │   ├── index.ts      # Public API entry point (re-exports only)
│       │   ├── <entry>.ts    # Further entry points of the package (re-exports only)
│       │   ├── generated/    # Written by `npm run generate`; never edited
│       │   ├── internal/     # Internal modules, helpers, and core logic
│       │   └── types.ts      # Shared public TypeScript types and interfaces
│       ├── tests/            # Unit and integration tests mirroring src/
│       ├── package.json
│       └── tsconfig.json
├── .changeset/               # Pending release notes (changesets) and their configuration
├── schemas/                  # Unmodified copies of the XML Schemas, as <host>/<path> of their URL (those of Google and OASIS are downloaded)
├── scripts/                  # Repository tooling: `generate.ts` and its modules, with tests
├── docs/                     # Documentation site (VitePress), deployed to GitHub Pages
├── package.json              # Root workspace configuration & shared devDependencies
├── tsconfig.base.json        # Shared TypeScript compiler settings
└── AGENTS.md
```

- **All Packages in `packages/*`:** Every workspace package must reside inside `packages/*`. Do not place source packages at the repository root.
- **Few, Cohesive Packages:** Keep cohesive modules together inside the package they belong to rather than fragmenting features across new packages unless explicitly requested.
- **Small Files:** Each hand-written file holds a single idea or feature, or a small group of related ones. Split a file that grows beyond that.
- **Generated Code:** Everything under `packages/*/src/generated/` is written by `npm run generate` from `schemas/` and committed. Google's `gx` schema and OASIS's `xAL.xsd` are not in `schemas/`, because they reserve all rights: they are downloaded, checked against pinned hashes and cached in `node_modules/.cache/`. Never edit generated code by hand; change `scripts/generate/` or the schemas and regenerate. `npm run generate:check` fails when it is out of date. Generated modules are exempt from `oxfmt`, `oxlint` and the doc-comment rule.
- **Public Entry Points:** Re-export all public APIs explicitly from each package's `src/index.ts` and avoid deep relative imports across package boundaries.
- **No Circular Dependencies:** Prevent circular imports both within a package's `src/` and between packages in `packages/*`.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle:

1. **Red:** Write a failing test in `packages/<pkg>/tests/` that defines the expected behavior, edge cases, and public type contracts _before_ writing implementation code. Run the test suite to confirm it fails for the right reason.
2. **Green:** Write the minimum TypeScript implementation in `packages/<pkg>/src/` required to make the failing test pass.
3. **Refactor:** Clean up the implementation and tests while keeping all tests passing.

**Rules:**

- Never write production code in `packages/*/src/` without a corresponding failing test first.
- Test behavior through the package's public API surface (`src/index.ts`) whenever possible rather than testing private implementation details.
- Include type-level assertions (`expectTypeOf` or compile-time type tests) for generic or complex public TypeScript types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over unsafe type assertions (`as`).
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants so public API contracts remain stable and self-documenting.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Keep shared tooling (`oxlint`, `oxfmt`, TypeScript, test runner) in the root `package.json`, and do not add runtime dependencies to `packages/*/package.json` unless explicitly requested.

## Documentation

The documentation site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`. Its API reference is generated from the source, so keep the documentation in the code:

- **Doc Comments on Every Export:** Every export of a package's `src/index.ts` must have a TSDoc comment. `npm run docs:api` (run by `docs:build`) fails when one has none.
- **Document Where Helpful:** Describe options and their defaults (`@defaultValue`), parameters (`@param name - text`), return values (`@returns`), errors (`@throws`) and usage (`@example` with a fenced code block). Refer to other exports with `{@link Name}`; the site turns these into links.
- **Package Pages Are READMEs:** `docs/packages/*.md` include each package's `README.md`, so README changes appear on the site. Guides live in `docs/guide/`; update them when behavior or examples change.
- **Generated Pages:** Never edit `docs/api/`; it is rebuilt from the source.

## Code Quality: `oxlint` and `oxfmt`

Code formatting and linting are mandatory quality gates across the entire workspace, enforced by **Oxc** tooling:

- **Formatting (`oxfmt`):** All files across the root and `packages/*` must be formatted with `oxfmt`. Never manually format code in ways that conflict with `oxfmt` output.
- **Linting (`oxlint`):** All code across `packages/*` must pass `oxlint` with zero warnings and zero errors.
- **No Inline Suppressions:** Do not add `// oxlint-disable` or `// eslint-disable` comments to bypass rules. Fix the underlying code issue instead.

## Commands

Run these commands from the repository root:

```bash
# Run all tests across packages/*
npm test

# Run tests in watch mode during TDD
npm run test:watch

# Regenerate the types and parsers from the schemas
npm run generate

# Check that the generated modules are up to date
npm run generate:check

# Lint entire workspace with oxlint
npx oxlint

# Format entire workspace with oxfmt
npx oxfmt

# Check formatting without modifying files
npx oxfmt --check

# Type-check all packages without emitting files
npm run typecheck

# Build all packages in packages/*
npm run build

# Preview the documentation site while editing
npm run docs:dev

# Rebuild the documentation site (API reference, then VitePress)
npm run docs:build

# Describe a change for the next release
npm run changeset
```

## Definition of Done (Completion Gate)

Before considering any task complete, verify that all of the following pass cleanly across `packages/*`:

1. `npm run generate:check` reports every generated module up to date.
2. `npx oxfmt --check` passes with no unformatted files.
3. `npx oxlint` passes with 0 errors and 0 warnings.
4. Type-checking (`tsc --noEmit` / `npm run typecheck`) passes with 0 type errors across all packages.
5. `npm test` passes with 100% of new and existing tests green.
6. `npm run build` succeeds cleanly for every package under `packages/*`.
7. All `README.md` files (the root `README.md` and each `packages/*/README.md`) are updated to reflect any changes to packages, public APIs, CLI options, behavior, or examples.
8. The documentation is rebuilt: `npm run docs:build` succeeds (every public export has a doc comment, and there are no dead links), and the guides in `docs/guide/` reflect any changes.
9. A change that affects a published package (its API, behavior or generated output) has a changeset: run `npm run changeset` and commit the file it writes under `.changeset/`.
