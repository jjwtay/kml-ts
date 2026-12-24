---
"@kml-ts/parser": minor
---

`parseKml` keeps the shared styles of files from Google Earth on the web.

Those files have their styles in `<gx:CascadingStyle>`, which is in no KML schema and was left out, so their features had no color, width or icon. It is now read as the `<Style>` in it, with its id, and `buildKml` writes it as a `<Style>`. The new read option `cascadingStyles` says so: it is `"style"` in `defaultReadOptions`, and `"leaveOut"` in `strictReadOptions` and in options of your own that do not set it.

**`@kml-ts/parser` now needs version 0.13 or 0.14 of `@xmlez/adapter`.** Update `@xmlez/adapter-fast-xml-parser` or `@xmlez/adapter-domparser` to the same version, so that there is one copy of it.
