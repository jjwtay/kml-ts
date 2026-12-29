# Getting started

Install the parser and an XML adapter. The adapter is what reads and writes
the XML itself; any adapter of [xmlez](https://jjwtay.github.io/xmlez/guide/adapters)
works.

```sh
npm install @kml-ts/parser @xmlez/adapter-domparser       # for a web page
npm install @kml-ts/parser @xmlez/adapter-fast-xml-parser # for Node.js
npm install @kml-ts/parser @xmlez/adapter-sax             # for web workers, and faster in Node.js
```

They give the same documents. The one for web pages uses the XML parser of the
browser, which makes the bundle much smaller. The one for Node.js can fail to load
in a browser, and reads some files with mistakes in the XML that the others reject.
`@xmlez/adapter-sax` needs Node.js 22 or later. See
[Choosing an XML adapter](/packages/parser#choosing-an-xml-adapter).

## Parse a document

`parseKml` takes the KML as a string. In a browser the KML often arrives as a
[`File`](https://developer.mozilla.org/docs/Web/API/File), for example from
`<input type="file" accept=".kml">`; `file.text()` reads it as a string:

```ts
import { parseKml } from "@kml-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

async function readKml(file: File) {
  const xml = await file.text();
  const parsed = parseKml(xml, domParserAdapter, {
    // Called for what is not valid KML and is left out.
    onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
  });

  if (parsed.version === "2.3") {
    parsed.kml; // Kml of @kml-ts/kml23
  } else {
    parsed.kml; // Kml of @kml-ts/kml22-gx
  }
}

const input = document.querySelector<HTMLInputElement>('input[type="file"]');
input?.addEventListener("change", () => {
  const file = input.files?.[0];
  if (file !== undefined) {
    void readKml(file);
  }
});
```

Any other source of a string works the same way: `await response.text()`
after a `fetch`, or `await readFile(path, "utf8")` in Node.js, with
`fastXmlParserAdapter` as the adapter. The examples below use that one. A `.kmz` file
is a zip archive with the KML inside it: `parseKml` reads it too, from its
bytes and with a zip adapter. See [KMZ archives](/guide/kmz).

`parseKml` returns the `<kml>` element together with the version it was read
as. Comparing `version` narrows `kml` to the types of that version.

Files written by hand and by older programs are often not quite valid KML:
an old namespace, `TRUE` for a boolean, an element with no value. `parseKml`
reads these by default. A value that it cannot read, such as `yes` for a boolean, is left
out, and `onReport` tells you. It can be told to read valid KML only. See
[Files that are not valid KML](/guide/read-options).

A file that is not XML or not KML at all, such as a download that was cut off, always
throws. So catch errors where your users open files.

## Read coordinates as numbers

```ts
import { parseCoordinates } from "@kml-ts/parser";

parseCoordinates(["-122.08,37.42,0"]); // [[-122.08, 37.42, 0]]
```

The `coordinates` of a parsed point, line or ring are text, as the file has
them. `parseCoordinates` gives each position as `[longitude, latitude, altitude]`,
without the altitude where there is none, and reads the misplaced
spaces that real files have. `parseCoord` does the same for a `coord` of a track.

## Find the style of a feature

```ts
import { parseColor, styleResolver } from "@kml-ts/parser";

const styleOf = styleResolver(document);
const { style } = styleOf(placemark); // or styleOf(placemark, "highlight")

const { red, green, blue, alpha } = parseColor(style.PolyStyle?.color ?? "ffffffff");
```

`styleResolver` finds the shared style that a feature links to, goes through
style maps, and merges the feature's own style over it. `parseColor` reads the
order alpha, blue, green, red that KML has. The
[parser's page](/packages/parser#the-style-of-a-feature) has the details. For a KMZ with
styles in several files, use
[`kmzStyleResolver`](/packages/parser#styles-in-other-files-of-a-kmz).

## Convert to and from GeoJSON

```ts
import { fromGeoJson, toGeoJson } from "@kml-ts/geojson";

const geojson = toGeoJson(document);
const back = fromGeoJson(geojson); // a document for buildKml
```

[`@kml-ts/geojson`](/packages/geojson) is a package of its own. It writes the
styles and the names of folders into the properties of the features, and reads
them from there.

A feature whose coordinates are not numbers has the geometry `null`. To be told
which feature that is:

```ts
toGeoJson(document, {
  onReport: ({ feature, error }) => console.warn(feature.name, error.message),
});
```

## Build a document

```ts
import { buildKml } from "@kml-ts/parser";

const xml = buildKml(
  {
    version: "2.3",
    kml: {
      kind: "kml",
      AbstractFeatureGroup: {
        kind: "Placemark",
        name: "Home",
        AbstractGeometryGroup: { kind: "Point", coordinates: ["-122.08,37.42,0"] },
      },
    },
  },
  fastXmlParserAdapter,
);
```

The KML elements are written without a prefix, as `<Placemark>`. With
`{ prefix: "kml" }` as the third argument they are written as
`<kml:Placemark>`, which is the same KML. Some programs, such as
`@tmcw/togeojson`, only read it without prefixes.

## When you know the version

`@kml-ts/parser/kml23` and `@kml-ts/parser/kml22-gx` each export `parseKml`
and `buildKml` for one version. They skip the detection and do not include
the code for the other version, which matters for the size of a bundle.

```ts
import { parseKml } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter); // Kml of @kml-ts/kml23
```
