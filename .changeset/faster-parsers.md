---
"@kml-ts/parser": patch
---

Reading documents with many features is faster, and bundles are smaller: with `domParserAdapter`, `parseKml` and `buildKml` for both versions take about 61 kB with gzip in place of 65 kB. What is read and written, the errors and the reports stay the same.
