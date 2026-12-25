---
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
"@kml-ts/parser": patch
---

The packages accept version 0.17 of `@xmlez/adapter` as well. With it comes `@xmlez/adapter-sax`: its `saxAdapter` makes `parseKml` faster than with `fastXmlParserAdapter`, and works in web workers. The README of `@kml-ts/parser` says when to use which adapter.
