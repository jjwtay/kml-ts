---
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
"@kml-ts/parser": patch
---

`@kml-ts/parser` uses version 0.18 of `@xmlez/adapter`, and `@kml-ts/kml22-gx` and `@kml-ts/kml23` accept it as well. Update your `@xmlez/adapter-…` package to 0.18 too. `parseKml` takes about 20 to 35% less time with `saxAdapter`, and 10 to 25% less with `fastXmlParserAdapter`. `fastXmlParserAdapter` reads documents that start with `<?xml-stylesheet …?>`. An attribute named `__proto__`, which was lost without a report, is now reported or kept like others, except with `fastXmlParserAdapter`.
