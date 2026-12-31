# @kml-ts/parser

## 0.13.1

### Patch Changes

- e68c28e: The index in the paths of errors and reports counts the elements with the same name. The first `<Folder>` after two `<Placemark>` is now `/kml/Document/Folder[0]`, and was `/kml/Document/Folder[2]`. What is read and written stays the same, but code that compares or stores these paths gets other indexes.
- @kml-ts/kml22-gx@0.13.1
  - @kml-ts/kml23@0.13.1

## 0.13.0

### Minor Changes

- 7dfadbc: A value that is not valid KML, such as `<visibility>yes</visibility>` or a second `<name>`, no longer makes `parseKml` and `parseKmlStream` throw: it is left out, and the rest of the file is read. In the same way `toGeoJson` gives a feature whose coordinates are not numbers the geometry `null`. The option `errors` has the new value `"ignore"` for this, which is the default.

  - **To get the old behavior,** pass `errors: "throw"` to `parseKml`, `parseKmlStream` and `toGeoJson`. `strictReadOptions` still throw.
  - **To know what was left out,** pass `onReport`. On its own it now means `errors: "report"`. Do this, or use `errors: "throw"`, when you write a file back, since what was left out is lost then.
  - **Read options of your own** that spread `defaultReadOptions` now leave out errors as well, since `errors` is one of the read options. Those that do not have it throw, as before.
  - A file that is not XML, or not KML at all, still throws.

### Patch Changes

- @kml-ts/kml22-gx@0.13.0
  - @kml-ts/kml23@0.13.0

## 0.12.0

### Minor Changes

- 8000cf2: A `<kml>` in a namespace that is not known, such as `http://opengis.net` or `https://www.opengis.net/kml/2.2`, is read as KML. Before, such a file threw. The read option `unknownRootNamespace: "error"` brings that back, and `strictReadOptions` have it.

### Patch Changes

- @kml-ts/kml22-gx@0.12.0
  - @kml-ts/kml23@0.12.0

## 0.11.0

### Minor Changes

- c45208d: `kmzStyleResolver` gives the style that a feature of a KMZ is drawn with, also when it is in another KML file of the archive, such as for the `styleUrl` `styles.kml#road`. The links to icons in such a style are given as they start from the main file, so `kmz.file` finds them. `styleResolver` lists such links in `missing`, as before.
- c45208d: An `<innerBoundaryIs>` with several rings, as city portals write the holes of a polygon, is read as one hole for each ring. Before, such a file threw, or lost all but the first hole with `errors: "report"`. The read option `severalHoles: "error"` brings that back, and `strictReadOptions` have it.

### Patch Changes

- @kml-ts/kml22-gx@0.11.0
  - @kml-ts/kml23@0.11.0

## 0.10.1

### Patch Changes

- cd34e30: The packages accept every version of `@xmlez/adapter` below 1.0, from 0.18 for `@kml-ts/parser`. A new version of the `@xmlez/adapter-…` packages no longer needs a new version of these to have one copy of `@xmlez/adapter` in a project.
- Updated dependencies [cd34e30]
  - @kml-ts/kml22-gx@0.10.1
  - @kml-ts/kml23@0.10.1

## 0.10.0

### Minor Changes

- 832962f: `<LookAt>` and `<Camera>` of KML 2.2 have `fovy`, for the `<gx:fovy>` that Google Earth on the web writes, such as in tours. It was left out, and is now read and written. As for other elements, a value that is not a number, or a second `<gx:fovy>` in one view, throws an `XmlDataError`, or is reported with `errors: "report"`.

### Patch Changes

- 9ea202d: The packages accept version 0.19 of `@xmlez/adapter` as well. With the adapters of 0.19, npm installed two copies of it, so that `error instanceof XmlParseError` could be `false` for an error of that name.
- Updated dependencies [832962f]
- Updated dependencies [9ea202d]
  - @kml-ts/kml22-gx@0.10.0
  - @kml-ts/kml23@0.10.0

## 0.9.0

### Minor Changes

- 1580451: `parseCoordinates`, and with it `toGeoJson`, reads coordinates with a comma after each position, such as `1,2,3, 4,5,6,`, which were an error. Where the numbers can be read in more than one way, as in `1,2, 4,5,`, it still throws a `CoordinatesError`.

### Patch Changes

- c8545ed: `parseKml` and the other parse functions take less time for documents without anything to correct, such as empty geometries or tracks without `gx`. What they read stays the same.
- 711b86e: `@kml-ts/parser` uses version 0.18 of `@xmlez/adapter`, and `@kml-ts/kml22-gx` and `@kml-ts/kml23` accept it as well. Update your `@xmlez/adapter-…` package to 0.18 too. `parseKml` takes about 20 to 35% less time with `saxAdapter`, and 10 to 25% less with `fastXmlParserAdapter`. `fastXmlParserAdapter` reads documents that start with `<?xml-stylesheet …?>`. An attribute named `__proto__`, which was lost without a report, is now reported or kept like others, except with `fastXmlParserAdapter` and `domParserAdapter`.
- Updated dependencies [711b86e]
  - @kml-ts/kml22-gx@0.9.0
  - @kml-ts/kml23@0.9.0

## 0.8.1

### Patch Changes

- d8edc45: The packages accept version 0.17 of `@xmlez/adapter` as well. With it comes `@xmlez/adapter-sax`: its `saxAdapter` makes `parseKml` faster than with `fastXmlParserAdapter`, and works in web workers. The README of `@kml-ts/parser` says when to use which adapter.
- 855288b: `parseCoordinates` and `parseCoord` are faster, and with them `toGeoJson` for long lines and tracks. A very long number with a mistake after it no longer takes them many seconds.
- Updated dependencies [d8edc45]
  - @kml-ts/kml22-gx@0.8.1
  - @kml-ts/kml23@0.8.1

## 0.8.0

### Minor Changes

- 5b84d11: `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23` have `parseKmlStream` too. It gives the `Kml` elements of that version, from KML or KMZ, without the code for the other version.
- 5b84d11: `parseKmlStream` unpacks the KML file of a KMZ while it reads it, which takes much less memory. The zip adapters give the files of an archive in chunks with the new method `stream`. It is optional: an adapter of your own works without it, and then the file is unpacked first, as before. The error for a file above `maxKmlBytes` can now come after some pieces.

### Patch Changes

- @kml-ts/kml22-gx@0.8.0
  - @kml-ts/kml23@0.8.0

## 0.7.0

### Minor Changes

- 1c74262: `parseKmlStream` reads KML and KMZ files that are too large for the memory. It takes a stream, chunks of text or bytes, or the bytes of a KMZ, and gives the file in pieces: small documents with the next features, the folders they are in, and the shared styles read so far. `featuresOf`, `styleResolver`, `buildKml` and `toGeoJson` work with each piece.

  The package now needs `@xmlez/adapter` 0.16. Upgrade `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` to 0.16 with it, so that there is one copy of `@xmlez/adapter`.

### Patch Changes

- f539a39: Reading documents with many features is faster, and bundles are smaller: with `domParserAdapter`, `parseKml` and `buildKml` for both versions take about 61 kB with gzip in place of 65 kB. What is read and written, the errors and the reports stay the same.
- Updated dependencies [6cbc2b0]
  - @kml-ts/kml22-gx@0.7.0
  - @kml-ts/kml23@0.7.0

## 0.6.0

### Minor Changes

- 959d48f: `parseKml` keeps the shared styles of files from Google Earth on the web.

  Those files have their styles in `<gx:CascadingStyle>`, which is in no KML schema and was left out, so their features had no color, width or icon. It is now read as the `<Style>` in it, with its id, and `buildKml` writes it as a `<Style>`. The new read option `cascadingStyles` says so: it is `"style"` in `defaultReadOptions`, and `"leaveOut"` in `strictReadOptions` and in options of your own that do not set it.

  **`@kml-ts/parser` now needs version 0.13 or 0.14 of `@xmlez/adapter`.** Update `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` to the same version, so that there is one copy of it.

- 3038aae: `parseKml` reads the location history of Google.

  Those files have an empty `<Point>` before each `<gx:Track>`, and KML allows one geometry in a placemark, so the whole file was rejected. Where a placemark has several geometries, those without coordinates are now left out, or all but the first when none has any. Two geometries with coordinates are an error as before.

  The new read option `emptyGeometries` says so: it is `"leaveOut"` in `defaultReadOptions`, and `"keep"` in `strictReadOptions` and in options of your own that do not set it. `onReport` tells what was left out.

- 8144735: `featuresOf` visits every feature of a document, at any depth and in document order, with the `<Document>` and `<Folder>` elements it is in. `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23` have one too, which takes the `Kml` of that version.
- 5404b03: There is a limit on how much is unpacked from a KMZ, so that a small archive can no longer use up the memory.

  **KMZ files that were read before can now be rejected**, with a `KmzError`: those with a main KML file above 50 MB, and, with `dataUrls: true`, those with more than 200 MB of other files. The new options `maxKmlBytes` and `maxFilesBytes` of `parseKml` change this, and `Infinity` turns a limit off. Set `maxKmlBytes` lower where strangers send files. `readKmz` takes `maxKmlBytes` too, and `toStoredKmz` and `filesToDataUrls` take `maxFilesBytes`.

  `bytes` of a file in an archive takes a limit as well, `bytes({ maxBytes })`, and rejects with a `RangeError` above it. The zip adapters stop before the whole file is unpacked. One of your own that does not know `maxBytes` still works, but unpacks the whole file before its size is checked: update the `@kml-ts/zip-adapter-*` packages together with the parser.

- 793ec62: `parseKml` reads two more kinds of files that are not valid KML, and `parseCoordinates` a third.

  - **Tracks without `gx:`.** In KML 2.2, a `<MultiTrack>` or `<Track>` without the prefix was left out. It is now read as the one of `gx`. The new read option `tracks` says so: it is `"anyNamespace"` in `defaultReadOptions`.
  - **Several features in `<kml>`.** Such a file was rejected, or read up to the first feature with `errors: "report"`. The features are now read as those of one new `<Document>`, which is also in the paths of errors and reports. The new read option `severalFeatures` says so: it is `"document"` in `defaultReadOptions`.
  - **A fourth number in a position.** `parseCoordinates` and `parseCoord` threw a `CoordinatesError` for `1,2,3,20`, and so did `toGeoJson` of `@kml-ts/geojson`. They now leave out the fourth number. The parsed document keeps the text as it is.

  With `strictReadOptions`, and with options of your own that do not set them, the first two are read as before. The third has no option.

- f5a8c81: `parseKml` can read files that have errors, and tell what it leaves out.

  One bad value, such as `<visibility>yes</visibility>`, or a second `<name>` threw an `XmlDataError` for the whole file. With `{ errors: "report", onReport }` what cannot be read is left out and reported, and the rest is read. The default, `errors: "throw"`, throws as before.

  `onReport` also works on its own: it is called for each element and attribute that KML does not have, which were left out without a sign.

  The read options have `inexactIntegers`. A whole number that a `number` cannot hold is rounded with `defaultReadOptions`, as before, and is an error with `strictReadOptions` and with options of your own that do not set it.

  An `xsi:type` with a name such as `constructor` is an `XmlDataError` now, and not a wrong result, with `strictReadOptions` too.

- 92ed9b7: Numbers are read and written in the forms of XML Schema.

  - `INF`, `-INF` and `NaN` are read as numbers and written as such. They threw an `XmlDataError` before, so **a number of a parsed document can now be `Infinity` or `NaN`**. For a whole number, such as a `<drawOrder>`, they still throw.
  - `Infinity` and `0x10`, which are only numbers in JavaScript, throw now.
  - Small and large numbers are written without an exponent: `0.0000001` and not `1e-7`. Numbers with an exponent are still read.

### Patch Changes

- Updated dependencies [648c560]
  - @kml-ts/kml22-gx@0.6.0
  - @kml-ts/kml23@0.6.0

## 0.5.1

### Patch Changes

- fa1610f: Building KML is faster: 10,000 placemarks with an `id` take about 15 to 20% less time than with 0.5.0. The KML that is written is the same.

  `buildKml` and `buildKmz` write an attribute value that starts with `{type}` like any other. That text was left out before, and the element could get the prefix `kml:` and an `xmlns=""`.

- @kml-ts/kml22-gx@0.5.1
  - @kml-ts/kml23@0.5.1

## 0.5.0

### Minor Changes

- 1be9263: `formatCoordinates`, `formatCoord` and `formatColor` write positions and colors as KML has them. They are the reverses of `parseCoordinates`, `parseCoord` and `parseColor`.
- 6a57086: `buildKml` and `buildKmz` write KML elements without a prefix: `<Placemark>` and not `<kml:Placemark>`. It is the same KML, and programs that do not look at XML namespaces, such as `@tmcw/togeojson`, can now read it. The new option `prefix` gives the elements a prefix: `buildKml(document, adapter, { prefix: "kml" })` writes them as before. Elements of other namespaces, such as `<gx:Track>`, keep their prefix. Code that looks for `<kml:` in the text that is built needs the option.

  A KML 2.3 document in one of the namespaces KML had before, such as `http://earth.google.com/kml/2.2`, is now written in the current one when it has a prefix too. It was written in the old one before.

  The packages use version 0.7 of `@xmlez/adapter`: update `@xmlez/adapter-fast-xml-parser` to 0.7 with them. Building takes longer than before, by about 0.1 seconds for 10,000 placemarks.

- 7e20860: `styleResolver` also finds a style with the id of a `styleUrl` outside a `<Document>`, such as in a `<Folder>`, when no `<Document>` has one. Real files have shared styles there. Such links were listed in `missing` before.

### Patch Changes

- @kml-ts/kml22-gx@0.5.0
  - @kml-ts/kml23@0.5.0

## 0.4.0

### Minor Changes

- 41d6b2e: `parseCoordinates` gives the `coordinates` of a point, line or ring as numbers, and `parseCoord` a `coord` of a track. `parseCoordinates` also reads positions with spaces beside their commas, such as `1, 2`, which `parseKml` splits into two strings. Both throw a `CoordinatesError` for text that is not a position. All of them, and the type `Position`, are also in `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23`.
- 2163a43: `styleResolver` gives the style a feature is drawn with: the shared style its `styleUrl` links to, through a `<StyleMap>` for the normal or the highlighted state, with its own style merged over it. Links to a style that is not in the document are listed, not fetched. `parseColor` gives a KML color as red, green, blue and alpha, and throws a `ColorError` for text that is not one.

  All of them, and the types `ResolvedStyle`, `StyleResolver`, `StyleState` and `RgbaColor`, are also in `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23`, where `styleResolver` takes the `<kml>` element.

### Patch Changes

- @kml-ts/kml22-gx@0.4.0
  - @kml-ts/kml23@0.4.0

## 0.3.0

### Minor Changes

- 999d49a: `<gx:altitudeMode>` takes `clampToGround`, `relativeToGround` and `absolute` too, beside the two sea floor modes. Google's documentation allows them and real files use them, but its schema does not have them, so such documents were rejected.

  - `strictReadOptions` reads them as well.
  - The type of the value of `gx:altitudeMode`, `AltitudeModeEnumTypeType`, has the three new members. Code that handles every member of it has to handle these.

### Patch Changes

- Updated dependencies [999d49a]
  - @kml-ts/kml22-gx@0.3.0
  - @kml-ts/kml23@0.3.0

## 0.2.0

### Minor Changes

- 0385579: Read documents that have both an `<altitudeMode>` and a `<gx:altitudeMode>` where KML allows one of them. Real files do, and they were rejected.

  - By default the `<altitudeMode>` is read, and the `<gx:altitudeMode>` is left out without a warning. `strictReadOptions` still rejects such a document.
  - The new read option `preferElements` lists the elements to keep in such a case.
  - The error for two elements where one is allowed now tells elements with the same name apart by their namespace.
  - `@xmlez/adapter` is updated to 0.6.0. Update your XML adapter, such as `@xmlez/adapter-fast-xml-parser`, to 0.6.0 too.

### Patch Changes

- Updated dependencies [0385579]
  - @kml-ts/kml22-gx@0.2.0
  - @kml-ts/kml23@0.2.0

## 0.1.0

### Minor Changes

- First release.

### Patch Changes

- Updated dependencies
  - @kml-ts/kml22-gx@0.1.0
  - @kml-ts/kml23@0.1.0
