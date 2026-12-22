# @kml-ts/parser

## 0.3.0

### Minor Changes

- 999d49a: `<gx:altitudeMode>` takes `clampToGround`, `relativeToGround` and `absolute` too, beside the two sea floor modes. Google's documentation allows them and real files use them, but its schema does not have them, so such documents were rejected.

  - `strictReadOptions` reads them as well.
  - The type of the value of `gx:altitudeMode`, `AltitudeModeEnumTypeType`, has the three new members. Code that handles every member of it has to handle these.

### Patch Changes

- Updated dependencies [999d49a]
  - @kml-ts/kml22-gx@0.3.0
  - @kml-ts/kml23@0.3.0

## 0.2.0

### Minor Changes

- 0385579: Read documents that have both an `<altitudeMode>` and a `<gx:altitudeMode>` where KML allows one of them. Real files do, and they were rejected.

  - By default the `<altitudeMode>` is read, and the `<gx:altitudeMode>` is left out without a warning. `strictReadOptions` still rejects such a document.
  - The new read option `preferElements` lists the elements to keep in such a case.
  - The error for two elements where one is allowed now tells elements with the same name apart by their namespace.
  - `@xmlez/adapter` is updated to 0.6.0. Update your XML adapter, such as `@xmlez/adapter-fast-xml-parser`, to 0.6.0 too.

### Patch Changes

- Updated dependencies [0385579]
  - @kml-ts/kml22-gx@0.2.0
  - @kml-ts/kml23@0.2.0

## 0.1.0

### Minor Changes

- First release.

### Patch Changes

- Updated dependencies
  - @kml-ts/kml22-gx@0.1.0
  - @kml-ts/kml23@0.1.0
