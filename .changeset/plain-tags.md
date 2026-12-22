---
"@kml-ts/parser": minor
---

`buildKml` and `buildKmz` write KML elements without a prefix: `<Placemark>` and not `<kml:Placemark>`. It is the same KML, and programs that do not look at XML namespaces, such as `@tmcw/togeojson`, can now read it. The new option `prefix` gives the elements a prefix: `buildKml(document, adapter, { prefix: "kml" })` writes them as before. Elements of other namespaces, such as `<gx:Track>`, keep their prefix. Code that looks for `<kml:` in the text that is built needs the option.

A KML 2.3 document in one of the namespaces KML had before, such as `http://earth.google.com/kml/2.2`, is now written in the current one when it has a prefix too. It was written in the old one before.

The packages use version 0.7 of `@xmlez/adapter`: update `@xmlez/adapter-fast-xml-parser` to 0.7 with them. Building takes longer than before, by about 0.1 seconds for 10,000 placemarks.
