---
"@kml-ts/geojson": patch
---

`toGeoJson` no longer gives numbers that are not finite, which `JSON.stringify` writes as `null`.

A number such as `1e400` is read as `Infinity`. In the box of a `<GroundOverlay>` or the location of a `<Model>` it is now a `CoordinatesError`, as it was in `<coordinates>` already, and `errors: "report"` leaves out that geometry. In a style, such as the width of a line, it is left out.
