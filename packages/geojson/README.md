# @kml-ts/geojson

Converts KML to GeoJSON and GeoJSON to KML, with styles: KML 2.2 with the
Google `gx` extension and KML 2.3, from KML or KMZ files.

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

The other way, `fromGeoJson` gives a document that `buildKml` writes:

```ts
import { fromGeoJson } from "@kml-ts/geojson";
import { buildKml } from "@kml-ts/parser";

const xml = buildKml(fromGeoJson(geojson), fastXmlParserAdapter); // KML 2.2
fromGeoJson(geojson, { version: "2.3" });
```

## KML to GeoJSON

### Styles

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

#### A style of your own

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

### Folders

A feature in a `<Folder>` has the names of its folders in the property
`folders`, from the outermost:

```ts
toGeoJson(document).features[0].properties; // { name: "Hotel", folders: ["Trip", "Day 1"] }
```

- A feature in no folder does not have the property. A folder without a name is
  `""`. The name of a `<Document>` is not in the list.
- With `{ folders: false }` it is left out, and with `{ folders: "path" }` it
  has the name `path`, for data that has a `folders` of its own.
- For more than the names, such as the description of a folder, go through the
  document with
  [`featuresOf`](../parser#every-feature-of-a-document) of `@kml-ts/parser`.

### Network links

A `<NetworkLink>` stands for another file. With `{ networkLinks: true }` each is
a feature with the geometry `null` and the link in `href`. By default they are
left out, since not every program takes a feature without a geometry.

```ts
toGeoJson(document, { networkLinks: true }).features[0].properties;
// { name: "Traffic", "@geometry-type": "networklink", href: "https://example.com/live.kml" }
```

#### Loading the linked files

With a `fetcher` the features of the linked files are in the result too. It gets
the address of a file and returns what `parseKml` gives. In a browser that is
`fetch` and one line more:

```ts
import { toGeoJson } from "@kml-ts/geojson";
import { parseKml } from "@kml-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const url = "https://example.com/maps/main.kml";

async function fetchKml(address: string) {
  const response = await fetch(address);
  if (!response.ok) {
    return undefined; // skips this link
  }
  return parseKml(await response.text(), domParserAdapter);
}

const document = await fetchKml(url);
if (document !== undefined) {
  const geojson = await toGeoJson(document, {
    networkLinks: true,
    fetcher: fetchKml,
    baseUrl: url, // to find links such as "day2.kml"
  });
}
```

With a fetcher `toGeoJson` returns a promise. Without one it fetches nothing.

- The features of a file come after the feature of its link, and have the name
  of the link in their `folders`: `["Trip", "Traffic"]`. Each file has its own
  shared styles.
- When the fetcher returns `undefined`, the link is skipped. When it throws, as
  `fetch` does without a connection, `toGeoJson` is rejected with that error.
  Catch it in the fetcher to go on without the file.
- Links in linked files are followed too, to a depth of 3. Give another with
  `maxLinkDepth`. Each file is loaded once, and one that links back to itself is
  not loaded again there. All links of a file are loaded at the same time.
- For a KMZ, return the `document` of what `parseKml` gives:
  `(await parseKml(await response.arrayBuffer(), adapter, { zip })).document`.
  Links to other files in the archive are resolved like any other, from the
  address of the archive, so they are not found by themselves.
- A link is loaded once. Refreshing it, as `refreshMode` says, is left to you.
- Two files can have features with the same `id`.

A browser blocks files of another site that does not allow it
([CORS](https://developer.mozilla.org/docs/Web/HTTP/Guides/CORS)). **On a server,
check the address before you fetch it:** a document can link to any address,
also to one in your own network.

### Coordinates that cannot be read

When coordinates are not numbers, such as `x,y`, `toGeoJson` leaves out that geometry
and goes on. Pass `onReport` to be told about it:

```ts
const geojson = toGeoJson(document, {
  onReport: ({ feature, error }) => console.warn(feature.name, error.message),
});
```

- The feature stays, with its properties and the geometry `null`.
- A box of a `GroundOverlay` or a location of a `Model` with a number that is not
  finite, such as `INF` or `NaN`, is handled in the same way. JSON does not have such numbers.
- A line, polygon or track with one bad position is left out as a whole, since
  without it the shape would be wrong. The same goes for a polygon with a bad hole.
- In a `MultiGeometry` or `MultiTrack` only the bad parts are left out, with a
  report for each.
- With `errors: "throw"` it throws the `CoordinatesError` of `@kml-ts/parser` instead.
  Without that option, `errors` is `"report"` when there is an `onReport`, and else
  `"ignore"`.
- `errors: "report"` without `onReport` is a `TypeError`, and so is `errors: "ignore"`
  with it, since it would not be called.
- With a `fetcher` it is the same for the features of the linked files.
- `parseKml` has [the same two options](../parser#files-with-errors) for what else
  can be wrong in a file. Give both an `onReport` to know all that was left out.

### What becomes what

| KML                                | GeoJSON                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Point`, `LineString`, `Polygon`   | The same                                                                                                   |
| `LinearRing` on its own            | `LineString`                                                                                               |
| `Track`, `gx:Track`                | `LineString`, with the times in `coordinateProperties.times`. Samples without a position are left out      |
| `Model`                            | `Point`, at its location                                                                                   |
| `MultiGeometry`, `MultiTrack`      | `MultiPoint`, `MultiLineString` or `MultiPolygon`; a flat `GeometryCollection` when the kinds are mixed    |
| `GroundOverlay`                    | A `Polygon` around the image, with `"@geometry-type": "groundoverlay"` and the link to the image in `href` |
| `NetworkLink`, with the option     | A feature with the geometry `null`, `"@geometry-type": "networklink"` and the link in `href`               |
| `Folder`                           | Its name in the `folders` of the features in it                                                            |
| `Placemark` with nothing to draw   | A feature with the geometry `null`                                                                         |
| `id`                               | `id` of the feature                                                                                        |
| `name`, `description`, `address` … | Properties with the same names                                                                             |
| `TimeStamp`, `TimeSpan`            | `timestamp`, and `timespan` with `begin` and `end`                                                         |
| `ExtendedData`                     | A property for each value; a number or boolean where a `Schema` gives the type                             |

- Rings of polygons are closed, and turned to the direction that
  [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946) asks for.
- When data in `ExtendedData` has the name of another property, such as `name`
  or `stroke`, the other property is kept and the data is not.
- A color that is not one is left out, and so is a number of a style that is not finite.

GeoJSON has less than KML. Views, screen and photo overlays, tours, the highlighted style, altitude modes, and data in a track are
left out.

## GeoJSON to KML

`fromGeoJson` takes a `FeatureCollection`, a `Feature` or a geometry, and gives
one `<Document>` with a `<Placemark>` for each feature, in the folders that its
property `folders` names.

### Reading styles

By default each property is looked at by itself, and those with a name and a
value of togeojson or of simplestyle become the style of the feature. A feature
can mix the two. The option `style` changes this:

| `style`                         | Which properties are styles                       |
| ------------------------------- | ------------------------------------------------- |
| `"detect"` (the default)        | Those of togeojson and of simplestyle             |
| `"togeojson"` / `"simplestyle"` | Those of that format. The others are kept as data |
| a function                      | Those that your function says                     |
| `false`                         | None. All are kept as data                        |

- Where a feature has both names for one thing, such as `icon-color` and
  `marker-color`, that of togeojson is used and the other is kept as data.
- A value that is not a style, such as `"fill": "yes"`, is kept as data.
- A `fill` without `fill-opacity` has the 0.6 of simplestyle.
- A `marker-color` without an `icon` gets a white icon, because KML multiplies
  the color with the icon and the usual one is yellow, which makes blue black.
  By default it is one on Google's servers,
  `https://maps.google.com/mapfiles/kml/paddle/wht-blank.png`. Give another with
  the option `markerIcon`, such as `fromGeoJson(geojson, { markerIcon: "files/pin.png" })`
  for an image in a KMZ. It should be white, and points with the middle of its
  lower edge.
- `marker-symbol` has no equivalent, and is kept as data.

### Styles of your own

A function gets the properties and the feature. It returns the KML style, and
in `used` the properties that were only for the style, which are then not kept
as data. When it returns `undefined`, the style is detected as above.

```ts
fromGeoJson(geojson, {
  style: ({ weight }) =>
    typeof weight === "number"
      ? { style: { kind: "Style", LineStyle: { width: weight } }, used: ["weight"] }
      : undefined,
});
```

### What is kept

- `name` (or `title`), `description`, `address`, `phoneNumber`, `visibility`,
  `open`, `timestamp` and `timespan` become what they are in KML.
- `coordinateProperties.times` with a time for each position makes a track.
- `"@geometry-type": "groundoverlay"` makes a `GroundOverlay` again, and
  `"networklink"` on a feature without a geometry a `NetworkLink`.
- `folders`, a list of names, puts the feature in folders. Features with the same
  names are in one folder, where the first of them is. Only the names of folders
  are kept, and empty folders are not. As in `toGeoJson`, the option `folders`
  gives another name for the property, or `false` to keep it as data.
- All other properties go into `ExtendedData`. Numbers and booleans have a
  `Schema`, so `toGeoJson` gives them back as such. A name with values of
  several types is text, lists and objects are JSON text, and `null` is left out.
- A position without two finite numbers throws the `CoordinatesError` of
  `@kml-ts/parser`.
- No altitude mode is set, so KML programs put features on the ground.
- An `id` is written as it is. KML asks for one that does not begin with a
  digit, though programs read those too.

Going from KML to GeoJSON and back keeps the features, but not what GeoJSON has
no place for, and each feature has its style itself instead of a shared one.
