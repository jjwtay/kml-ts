# @kml-ts/geojson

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
