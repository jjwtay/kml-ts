---
"@kml-ts/parser": minor
"@kml-ts/kml22-gx": patch
"@kml-ts/kml23": patch
---

Read documents that have both an `<altitudeMode>` and a `<gx:altitudeMode>` where KML allows one of them. Real files do, and they were rejected.

- By default the `<altitudeMode>` is read, and the `<gx:altitudeMode>` is left out without a warning. `strictReadOptions` still rejects such a document.
- The new read option `preferElements` lists the elements to keep in such a case.
- The error for two elements where one is allowed now tells elements with the same name apart by their namespace.
- `@xmlez/adapter` is updated to 0.6.0. Update your XML adapter, such as `@xmlez/adapter-fast-xml-parser`, to 0.6.0 too.
