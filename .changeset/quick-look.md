---
"@kml-ts/parser": patch
---

`parseKml` and the other parse functions take less time for documents without anything to correct, such as empty geometries or tracks without `gx`. What they read stays the same.
