---
"@kml-ts/parser": minor
---

Numbers are read and written in the forms of XML Schema.

- `INF`, `-INF` and `NaN` are read as numbers and written as such. They threw an `XmlDataError` before, so **a number of a parsed document can now be `Infinity` or `NaN`**. For a whole number, such as a `<drawOrder>`, they still throw.
- `Infinity` and `0x10`, which are only numbers in JavaScript, throw now.
- Small and large numbers are written without an exponent: `0.0000001` and not `1e-7`. Numbers with an exponent are still read.
