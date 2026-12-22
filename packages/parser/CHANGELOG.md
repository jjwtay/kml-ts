# @kml-ts/parser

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
