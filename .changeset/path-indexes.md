---
"@kml-ts/parser": patch
---

The index in the paths of errors and reports counts the elements with the same name. The first `<Folder>` after two `<Placemark>` is now `/kml/Document/Folder[0]`, and was `/kml/Document/Folder[2]`. What is read and written stays the same, but code that compares or stores these paths gets other indexes.
