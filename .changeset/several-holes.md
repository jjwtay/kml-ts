---
"@kml-ts/parser": minor
---

An `<innerBoundaryIs>` with several rings, as city portals write the holes of a polygon, is read as one hole for each ring. Before, such a file threw, or lost all but the first hole with `errors: "report"`. The read option `severalHoles: "error"` brings that back, and `strictReadOptions` have it.
