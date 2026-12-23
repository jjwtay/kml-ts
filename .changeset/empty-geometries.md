---
"@kml-ts/parser": minor
---

`parseKml` reads the location history of Google.

Those files have an empty `<Point>` before each `<gx:Track>`, and KML allows one geometry in a placemark, so the whole file was rejected. Where a placemark has several geometries, those without coordinates are now left out, or all but the first when none has any. Two geometries with coordinates are an error as before.

The new read option `emptyGeometries` says so: it is `"leaveOut"` in `defaultReadOptions`, and `"keep"` in `strictReadOptions` and in options of your own that do not set it. `onReport` tells what was left out.
