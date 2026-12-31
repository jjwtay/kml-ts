# @kml-ts/geojson

## 0.13.1

### Patch Changes

- Updated dependencies [e68c28e]
  - @kml-ts/parser@0.13.1

## 0.13.0

### Minor Changes

- 7dfadbc: A value that is not valid KML, such as `<visibility>yes</visibility>` or a second `<name>`, no longer makes `parseKml` and `parseKmlStream` throw: it is left out, and the rest of the file is read. In the same way `toGeoJson` gives a feature whose coordinates are not numbers the geometry `null`. The option `errors` has the new value `"ignore"` for this, which is the default.

  - **To get the old behavior,** pass `errors: "throw"` to `parseKml`, `parseKmlStream` and `toGeoJson`. `strictReadOptions` still throw.
  - **To know what was left out,** pass `onReport`. On its own it now means `errors: "report"`. Do this, or use `errors: "throw"`, when you write a file back, since what was left out is lost then.
  - **Read options of your own** that spread `defaultReadOptions` now leave out errors as well, since `errors` is one of the read options. Those that do not have it throw, as before.
  - A file that is not XML, or not KML at all, still throws.

### Patch Changes

- Updated dependencies [7dfadbc]
  - @kml-ts/parser@0.13.0

## 0.12.0

### Patch Changes

- Updated dependencies [8000cf2]
  - @kml-ts/parser@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [c45208d]
- Updated dependencies [c45208d]
  - @kml-ts/parser@0.11.0

## 0.10.1

### Patch Changes

- Updated dependencies [cd34e30]
  - @kml-ts/parser@0.10.1

## 0.10.0

### Patch Changes

- Updated dependencies [832962f]
- Updated dependencies [9ea202d]
  - @kml-ts/parser@0.10.0

## 0.9.0

### Minor Changes

- 1580451: `parseCoordinates`, and with it `toGeoJson`, reads coordinates with a comma after each position, such as `1,2,3, 4,5,6,`, which were an error. Where the numbers can be read in more than one way, as in `1,2, 4,5,`, it still throws a `CoordinatesError`.

### Patch Changes

- Updated dependencies [1580451]
- Updated dependencies [c8545ed]
- Updated dependencies [711b86e]
  - @kml-ts/parser@0.9.0

## 0.8.1

### Patch Changes

- 855288b: `parseCoordinates` and `parseCoord` are faster, and with them `toGeoJson` for long lines and tracks. A very long number with a mistake after it no longer takes them many seconds.
- Updated dependencies [d8edc45]
- Updated dependencies [855288b]
  - @kml-ts/parser@0.8.1

## 0.8.0

### Patch Changes

- Updated dependencies [5b84d11]
- Updated dependencies [5b84d11]
  - @kml-ts/parser@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [f539a39]
- Updated dependencies [1c74262]
  - @kml-ts/parser@0.7.0

## 0.6.0

### Minor Changes

- de4a88e: `toGeoJson` can go on after coordinates that are not numbers.

  With `{ errors: "report", onReport }` a geometry with such coordinates is left out and `onReport` gets the KML feature and the `CoordinatesError`. The feature stays, with the geometry `null` or the other parts of its `<MultiGeometry>`. The default, `errors: "throw"`, throws as before.

  `togeojsonStyle` and `simplestyle`, called on their own, no longer throw for such coordinates.

- 8144735: `toGeoJson` keeps the folders of a feature and, with an option, network links.

  **The output has a new property.** A feature in a `<Folder>` now has the names of its folders in `folders`, from the outermost, such as `["Trip", "Day 1"]`. It wins over data in `<ExtendedData>` with the same name. With `{ folders: false }` the output is as before, and `{ folders: "path" }` gives the property another name.

  With `{ networkLinks: true }` there is a feature for each `<NetworkLink>`, with the geometry `null`, `"@geometry-type": "networklink"` and the link in `href`.

  With a `fetcher` too, the features of the linked files are in the result, and `toGeoJson` returns a promise. The fetcher gets an address and returns what `parseKml` gives. `baseUrl` resolves relative links, and `maxLinkDepth` says how far links in linked files are followed. Nothing is fetched without a fetcher.

  `fromGeoJson` makes folders and network links of these again. A property `folders` that is a list of texts was kept as data before; `{ folders: false }` does that still.

### Patch Changes

- 4afb309: `toGeoJson` no longer gives numbers that are not finite, which `JSON.stringify` writes as `null`.

  A number such as `1e400` is read as `Infinity`. In the box of a `<GroundOverlay>` or the location of a `<Model>` it is now a `CoordinatesError`, as it was in `<coordinates>` already, and `errors: "report"` leaves out that geometry. In a style, such as the width of a line, it is left out.

- Updated dependencies [959d48f]
- Updated dependencies [3038aae]
- Updated dependencies [8144735]
- Updated dependencies [5404b03]
- Updated dependencies [793ec62]
- Updated dependencies [f5a8c81]
- Updated dependencies [92ed9b7]
  - @kml-ts/parser@0.6.0

## 0.5.1

### Patch Changes

- Updated dependencies [fa1610f]
  - @kml-ts/parser@0.5.1

## 0.5.0

### Minor Changes

- 7a3d813: A new package that converts KML to GeoJSON and back. `toGeoJson` takes a document of `@kml-ts/parser`, KML 2.2 with `gx` or KML 2.3, and gives a `FeatureCollection`. Styles go into the properties with the names of `@tmcw/togeojson` or of simplestyle, or as a function of your own gives them. `fromGeoJson` gives a KML 2.2 or 2.3 document for `buildKml`: it detects the style properties of both formats, or has a function of your own read them, and keeps all other properties as data.

### Patch Changes

- Updated dependencies [1be9263]
- Updated dependencies [6a57086]
- Updated dependencies [7e20860]
  - @kml-ts/parser@0.5.0
