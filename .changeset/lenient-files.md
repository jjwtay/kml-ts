---
"@kml-ts/parser": minor
---

`parseKml` reads two more kinds of files that are not valid KML, and `parseCoordinates` a third.

- **Tracks without `gx:`.** In KML 2.2, a `<MultiTrack>` or `<Track>` without the prefix was left out. It is now read as the one of `gx`. The new read option `tracks` says so: it is `"anyNamespace"` in `defaultReadOptions`.
- **Several features in `<kml>`.** Such a file was rejected, or read up to the first feature with `errors: "report"`. The features are now read as those of one new `<Document>`, which is also in the paths of errors and reports. The new read option `severalFeatures` says so: it is `"document"` in `defaultReadOptions`.
- **A fourth number in a position.** `parseCoordinates` and `parseCoord` threw a `CoordinatesError` for `1,2,3,20`, and so did `toGeoJson` of `@kml-ts/geojson`. They now leave out the fourth number. The parsed document keeps the text as it is.

With `strictReadOptions`, and with options of your own that do not set them, the first two are read as before. The third has no option.
