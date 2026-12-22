---
"@kml-ts/parser": minor
---

`styleResolver` gives the style a feature is drawn with: the shared style its `styleUrl` links to, through a `<StyleMap>` for the normal or the highlighted state, with its own style merged over it. Links to a style that is not in the document are listed, not fetched. `parseColor` gives a KML color as red, green, blue and alpha, and throws a `ColorError` for text that is not one.

All of them, and the types `ResolvedStyle`, `StyleResolver`, `StyleState` and `RgbaColor`, are also in `@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23`, where `styleResolver` takes the `<kml>` element.
