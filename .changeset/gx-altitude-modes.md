---
"@kml-ts/kml22-gx": minor
"@kml-ts/parser": minor
---

`<gx:altitudeMode>` takes `clampToGround`, `relativeToGround` and `absolute` too, beside the two sea floor modes. Google's documentation allows them and real files use them, but its schema does not have them, so such documents were rejected.

- `strictReadOptions` reads them as well.
- The type of the value of `gx:altitudeMode`, `AltitudeModeEnumTypeType`, has the three new members. Code that handles every member of it has to handle these.
