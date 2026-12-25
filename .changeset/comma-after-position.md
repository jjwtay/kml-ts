---
"@kml-ts/parser": minor
"@kml-ts/geojson": minor
---

`parseCoordinates`, and with it `toGeoJson`, reads coordinates with a comma after each position, such as `1,2,3, 4,5,6,`, which were an error. Where the numbers can be read in more than one way, as in `1,2, 4,5,`, it still throws a `CoordinatesError`.
