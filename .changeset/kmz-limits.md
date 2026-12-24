---
"@kml-ts/parser": minor
"@kml-ts/zip-adapter-fflate": minor
"@kml-ts/zip-adapter-jszip": minor
"@kml-ts/zip-adapter-unzipit": minor
"@kml-ts/zip-adapter-zip-js": minor
---

There is a limit on how much is unpacked from a KMZ, so that a small archive can no longer use up the memory.

**KMZ files that were read before can now be rejected**, with a `KmzError`: those with a main KML file above 50 MB, and, with `dataUrls: true`, those with more than 200 MB of other files. The new options `maxKmlBytes` and `maxFilesBytes` of `parseKml` change this, and `Infinity` turns a limit off. Set `maxKmlBytes` lower where strangers send files. `readKmz` takes `maxKmlBytes` too, and `toStoredKmz` and `filesToDataUrls` take `maxFilesBytes`.

`bytes` of a file in an archive takes a limit as well, `bytes({ maxBytes })`, and rejects with a `RangeError` above it. The zip adapters stop before the whole file is unpacked. One of your own that does not know `maxBytes` still works, but unpacks the whole file before its size is checked: update the `@kml-ts/zip-adapter-*` packages together with the parser.
