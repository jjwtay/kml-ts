---
"@kml-ts/parser": minor
"@kml-ts/geojson": minor
---

A value that is not valid KML, such as `<visibility>yes</visibility>` or a second `<name>`, no longer makes `parseKml` and `parseKmlStream` throw: it is left out, and the rest of the file is read. In the same way `toGeoJson` gives a feature whose coordinates are not numbers the geometry `null`. The option `errors` has the new value `"ignore"` for this, which is the default.

- **To get the old behavior,** pass `errors: "throw"` to `parseKml`, `parseKmlStream` and `toGeoJson`. `strictReadOptions` still throw.
- **To know what was left out,** pass `onReport`. On its own it now means `errors: "report"`. Do this, or use `errors: "throw"`, when you write a file back, since what was left out is lost then.
- **Read options of your own** that spread `defaultReadOptions` now leave out errors as well, since `errors` is one of the read options. Those that do not have it throw, as before.
- A file that is not XML, or not KML at all, still throws.
