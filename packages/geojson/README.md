# @kml-ts/geojson

Converts KML to GeoJSON: KML 2.2 with the Google `gx` extension and KML 2.3,
from KML or KMZ files, with their styles.

```sh
npm install @kml-ts/geojson @kml-ts/parser @xmlez/adapter-fast-xml-parser
```

`@kml-ts/parser` is a peer dependency: it reads the KML, and this package
converts what it gives.

```ts
import { toGeoJson } from "@kml-ts/geojson";
import { parseKml } from "@kml-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const document = parseKml(xml, fastXmlParserAdapter);
const geojson = toGeoJson(document); // a FeatureCollection
```

For a KMZ, convert the `document` of what `parseKml` returns. Links to images
stay as they are in the KML, so `kmz.file(properties.icon)` finds the file.

Converting GeoJSON to KML is not in this package yet.

## Styles

GeoJSON has no styles, but there are names for style properties that many
programs know. The option `style` says which to write:

| `style`                     | What it writes                                                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"togeojson"` (the default) | The names of [`@tmcw/togeojson`](https://github.com/placemark/togeojson): `stroke`, `fill`, `icon`, `icon-scale`, `label-color` and so on.                |
| `"simplestyle"`             | The names of [simplestyle](https://github.com/mapbox/simplestyle-spec): `stroke`, `fill`, `marker-color`, `marker-size`. Icon images and labels are lost. |
| a function                  | What your function returns.                                                                                                                               |
| `false`                     | No styles.                                                                                                                                                |

The style of a feature is the shared style it links to with its own merged over
it, in the normal state. Only values that are in the KML are written. The
TypeScript type of the properties follows the option.

### A style of your own

The function gets the style and the KML feature, and returns the properties to
add:

```ts
import { parseColor } from "@kml-ts/parser";

toGeoJson(document, {
  style: (style, feature) => ({
    weight: style.LineStyle?.width ?? 1,
    isRoad: feature.name?.startsWith("Road") ?? false,
  }),
});
```

`togeojsonStyle` and `simplestyle` are exported, to add to what they give:

```ts
import { toGeoJson, togeojsonStyle } from "@kml-ts/geojson";

toGeoJson(document, {
  style: (style, feature) => ({
    ...togeojsonStyle(style, feature),
    balloon: style.BalloonStyle?.text,
  }),
});
```

## What becomes what

| KML                                | GeoJSON                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Point`, `LineString`, `Polygon`   | The same                                                                                                   |
| `LinearRing` on its own            | `LineString`                                                                                               |
| `Track`, `gx:Track`                | `LineString`, with the times in `coordinateProperties.times`. Samples without a position are left out      |
| `Model`                            | `Point`, at its location                                                                                   |
| `MultiGeometry`, `MultiTrack`      | `MultiPoint`, `MultiLineString` or `MultiPolygon`; a flat `GeometryCollection` when the kinds are mixed    |
| `GroundOverlay`                    | A `Polygon` around the image, with `"@geometry-type": "groundoverlay"` and the link to the image in `href` |
| `Placemark` with nothing to draw   | A feature with the geometry `null`                                                                         |
| `id`                               | `id` of the feature                                                                                        |
| `name`, `description`, `address` … | Properties with the same names                                                                             |
| `TimeStamp`, `TimeSpan`            | `timestamp`, and `timespan` with `begin` and `end`                                                         |
| `ExtendedData`                     | A property for each value; a number or boolean where a `Schema` gives the type                             |

- Rings of polygons are closed, and turned to the direction that
  [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946) asks for.
- When data in `ExtendedData` has the name of another property, such as `name`
  or `stroke`, the other property is kept and the data is not.
- Coordinates that are not numbers throw the `CoordinatesError` of
  `@kml-ts/parser`. A color that is not one is left out.

GeoJSON has less than KML. Folders, views, screen and photo overlays, network
links, tours, the highlighted style, altitude modes, and data in a track are
left out.
