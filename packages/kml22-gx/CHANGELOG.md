# @kml-ts/kml22-gx

## 0.13.1

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

No changes in this release.

## 0.10.1

### Patch Changes

- cd34e30: The packages accept every version of `@xmlez/adapter` below 1.0, from 0.18 for `@kml-ts/parser`. A new version of the `@xmlez/adapter-…` packages no longer needs a new version of these to have one copy of `@xmlez/adapter` in a project.

## 0.10.0

### Minor Changes

- 832962f: `<LookAt>` and `<Camera>` of KML 2.2 have `fovy`, for the `<gx:fovy>` that Google Earth on the web writes, such as in tours. It was left out, and is now read and written. As for other elements, a value that is not a number, or a second `<gx:fovy>` in one view, throws an `XmlDataError`, or is reported with `errors: "report"`.

### Patch Changes

- 9ea202d: The packages accept version 0.19 of `@xmlez/adapter` as well. With the adapters of 0.19, npm installed two copies of it, so that `error instanceof XmlParseError` could be `false` for an error of that name.

## 0.9.0

### Patch Changes

- 711b86e: `@kml-ts/parser` uses version 0.18 of `@xmlez/adapter`, and `@kml-ts/kml22-gx` and `@kml-ts/kml23` accept it as well. Update your `@xmlez/adapter-…` package to 0.18 too. `parseKml` takes about 20 to 35% less time with `saxAdapter`, and 10 to 25% less with `fastXmlParserAdapter`. `fastXmlParserAdapter` reads documents that start with `<?xml-stylesheet …?>`. An attribute named `__proto__`, which was lost without a report, is now reported or kept like others, except with `fastXmlParserAdapter` and `domParserAdapter`.

## 0.8.1

### Patch Changes

- d8edc45: The packages accept version 0.17 of `@xmlez/adapter` as well. With it comes `@xmlez/adapter-sax`: its `saxAdapter` makes `parseKml` faster than with `fastXmlParserAdapter`, and works in web workers. The README of `@kml-ts/parser` says when to use which adapter.

## 0.8.0

No changes in this release.

## 0.7.0

### Patch Changes

- 6cbc2b0: The packages accept versions 0.15 and 0.16 of `@xmlez/adapter` as well, so that installing the current `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` with them does not add a second copy of it.

## 0.6.0

### Patch Changes

- 648c560: The packages accept versions 0.8 to 0.14 of `@xmlez/adapter` as well as 0.7, so that installing the current `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` with them does not add a second copy of it.

## 0.5.1

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- 999d49a: `<gx:altitudeMode>` takes `clampToGround`, `relativeToGround` and `absolute` too, beside the two sea floor modes. Google's documentation allows them and real files use them, but its schema does not have them, so such documents were rejected.

  - `strictReadOptions` reads them as well.
  - The type of the value of `gx:altitudeMode`, `AltitudeModeEnumTypeType`, has the three new members. Code that handles every member of it has to handle these.

## 0.2.0

### Patch Changes

- 0385579: Read documents that have both an `<altitudeMode>` and a `<gx:altitudeMode>` where KML allows one of them. Real files do, and they were rejected.

  - By default the `<altitudeMode>` is read, and the `<gx:altitudeMode>` is left out without a warning. `strictReadOptions` still rejects such a document.
  - The new read option `preferElements` lists the elements to keep in such a case.
  - The error for two elements where one is allowed now tells elements with the same name apart by their namespace.
  - `@xmlez/adapter` is updated to 0.6.0. Update your XML adapter, such as `@xmlez/adapter-fast-xml-parser`, to 0.6.0 too.

## 0.1.0

### Minor Changes

- First release.
