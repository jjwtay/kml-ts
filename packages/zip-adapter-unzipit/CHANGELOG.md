# @kml-ts/zip-adapter-unzipit

## 0.13.1

### Patch Changes

- Updated dependencies [e68c28e]
  - @kml-ts/parser@0.13.1

## 0.13.0

### Patch Changes

- Updated dependencies [7dfadbc]
  - @kml-ts/parser@0.13.0

## 0.12.0

### Patch Changes

- Updated dependencies [8000cf2]
  - @kml-ts/parser@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [c45208d]
- Updated dependencies [c45208d]
  - @kml-ts/parser@0.11.0

## 0.10.1

### Patch Changes

- Updated dependencies [cd34e30]
  - @kml-ts/parser@0.10.1

## 0.10.0

### Patch Changes

- Updated dependencies [832962f]
- Updated dependencies [9ea202d]
  - @kml-ts/parser@0.10.0

## 0.9.0

### Patch Changes

- Updated dependencies [1580451]
- Updated dependencies [c8545ed]
- Updated dependencies [711b86e]
  - @kml-ts/parser@0.9.0

## 0.8.1

### Patch Changes

- Updated dependencies [d8edc45]
- Updated dependencies [855288b]
  - @kml-ts/parser@0.8.1

## 0.8.0

### Minor Changes

- 5b84d11: `parseKmlStream` unpacks the KML file of a KMZ while it reads it, which takes much less memory. The zip adapters give the files of an archive in chunks with the new method `stream`. It is optional: an adapter of your own works without it, and then the file is unpacked first, as before. The error for a file above `maxKmlBytes` can now come after some pieces.

### Patch Changes

- Updated dependencies [5b84d11]
- Updated dependencies [5b84d11]
  - @kml-ts/parser@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [f539a39]
- Updated dependencies [1c74262]
  - @kml-ts/parser@0.7.0

## 0.6.0

### Minor Changes

- 5404b03: There is a limit on how much is unpacked from a KMZ, so that a small archive can no longer use up the memory.

  **KMZ files that were read before can now be rejected**, with a `KmzError`: those with a main KML file above 50 MB, and, with `dataUrls: true`, those with more than 200 MB of other files. The new options `maxKmlBytes` and `maxFilesBytes` of `parseKml` change this, and `Infinity` turns a limit off. Set `maxKmlBytes` lower where strangers send files. `readKmz` takes `maxKmlBytes` too, and `toStoredKmz` and `filesToDataUrls` take `maxFilesBytes`.

  `bytes` of a file in an archive takes a limit as well, `bytes({ maxBytes })`, and rejects with a `RangeError` above it. The zip adapters stop before the whole file is unpacked. One of your own that does not know `maxBytes` still works, but unpacks the whole file before its size is checked: update the `@kml-ts/zip-adapter-*` packages together with the parser.

### Patch Changes

- Updated dependencies [959d48f]
- Updated dependencies [3038aae]
- Updated dependencies [8144735]
- Updated dependencies [5404b03]
- Updated dependencies [793ec62]
- Updated dependencies [f5a8c81]
- Updated dependencies [92ed9b7]
  - @kml-ts/parser@0.6.0

## 0.5.1

### Patch Changes

- Updated dependencies [fa1610f]
  - @kml-ts/parser@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies [1be9263]
- Updated dependencies [6a57086]
- Updated dependencies [7e20860]
  - @kml-ts/parser@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [41d6b2e]
- Updated dependencies [2163a43]
  - @kml-ts/parser@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [999d49a]
  - @kml-ts/parser@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [0385579]
  - @kml-ts/parser@0.2.0

## 0.1.0

### Minor Changes

- First release.

### Patch Changes

- Updated dependencies
  - @kml-ts/parser@0.1.0
