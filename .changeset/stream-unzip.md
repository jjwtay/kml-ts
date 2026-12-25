---
"@kml-ts/parser": minor
"@kml-ts/zip-adapter-fflate": minor
"@kml-ts/zip-adapter-jszip": minor
"@kml-ts/zip-adapter-unzipit": minor
"@kml-ts/zip-adapter-zip-js": minor
---

`parseKmlStream` unpacks the KML file of a KMZ while it reads it, which takes much less memory. The zip adapters give the files of an archive in chunks with the new method `stream`. It is optional: an adapter of your own works without it, and then the file is unpacked first, as before. The error for a file above `maxKmlBytes` can now come after some pieces.
