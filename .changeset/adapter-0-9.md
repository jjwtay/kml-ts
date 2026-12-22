---
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
"@kml-ts/parser": patch
---

The packages accept versions 0.8 to 0.11 of `@xmlez/adapter` as well as 0.7, so that installing the current `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` with them does not add a second copy of it.
