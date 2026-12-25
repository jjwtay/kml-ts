---
"@kml-ts/parser": patch
"@kml-ts/geojson": patch
---

`parseCoordinates` and `parseCoord` are faster, and with them `toGeoJson` for long lines and tracks. A very long number with a mistake after it no longer takes them many seconds.
