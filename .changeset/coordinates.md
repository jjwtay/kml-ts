---
"@kml-ts/parser": minor
---

`parseCoordinates` gives the `coordinates` of a point, line or ring as numbers, and `parseCoord` a `coord` of a track. `parseCoordinates` also reads positions with spaces beside their commas, such as `1, 2`, which `parseKml` splits into two strings. Both throw a `CoordinatesError` for text that is not a position. All of them, and the type `Position`, are also in `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23`.
