---
"@kml-ts/parser": minor
---

A `<kml>` in a namespace that is not known, such as `http://opengis.net` or `https://www.opengis.net/kml/2.2`, is read as KML. Before, such a file threw. The read option `unknownRootNamespace: "error"` brings that back, and `strictReadOptions` have it.
