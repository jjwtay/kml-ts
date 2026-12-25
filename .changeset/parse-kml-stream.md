---
"@kml-ts/parser": minor
---

`parseKmlStream` reads KML and KMZ files that are too large for the memory. It takes a stream, chunks of text or bytes, or the bytes of a KMZ, and gives the file in pieces: small documents with the next features, the folders they are in, and the shared styles read so far. `featuresOf`, `styleResolver`, `buildKml` and `toGeoJson` work with each piece.

The package now needs `@xmlez/adapter` 0.16. Upgrade `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` to 0.16 with it, so that there is one copy of `@xmlez/adapter`.
