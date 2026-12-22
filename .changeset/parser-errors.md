---
"@kml-ts/parser": minor
---

`parseKml` can read files that have errors, and tell what it leaves out.

One bad value, such as `<visibility>yes</visibility>`, or a second `<name>` threw an `XmlDataError` for the whole file. With `{ errors: "report", onReport }` what cannot be read is left out and reported, and the rest is read. The default, `errors: "throw"`, throws as before.

`onReport` also works on its own: it is called for each element and attribute that KML does not have, which were left out without a sign.

The read options have `inexactIntegers`. A whole number that a `number` cannot hold is rounded with `defaultReadOptions`, as before, and is an error with `strictReadOptions` and with options of your own that do not set it.

An `xsi:type` with a name such as `constructor` is an `XmlDataError` now, and not a wrong result, with `strictReadOptions` too.
