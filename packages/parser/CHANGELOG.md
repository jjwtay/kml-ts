# @kml-ts/parser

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
