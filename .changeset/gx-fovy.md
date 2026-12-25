---
"@kml-ts/kml22-gx": minor
"@kml-ts/parser": minor
---

`<LookAt>` and `<Camera>` of KML 2.2 have `fovy`, for the `<gx:fovy>` that Google Earth on the web writes, such as in tours. It was left out, and is now read and written. As for other elements, a value that is not a number, or a second `<gx:fovy>` in one view, throws an `XmlDataError`, or is reported with `errors: "report"`.
