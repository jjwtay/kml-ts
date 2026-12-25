---
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
"@kml-ts/parser": patch
---

The packages accept version 0.19 of `@xmlez/adapter` as well. With the adapters of 0.19, npm installed two copies of it, so that `error instanceof XmlParseError` could be `false` for an error of that name.
