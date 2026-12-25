---
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
"@kml-ts/parser": patch
---

The packages accept versions 0.15 and 0.16 of `@xmlez/adapter` as well, so that installing the current `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` with them does not add a second copy of it.
