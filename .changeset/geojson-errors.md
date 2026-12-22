---
"@kml-ts/geojson": minor
---

`toGeoJson` can go on after coordinates that are not numbers.

With `{ errors: "report", onReport }` a geometry with such coordinates is left out and `onReport` gets the KML feature and the `CoordinatesError`. The feature stays, with the geometry `null` or the other parts of its `<MultiGeometry>`. The default, `errors: "throw"`, throws as before.

`togeojsonStyle` and `simplestyle`, called on their own, no longer throw for such coordinates.
