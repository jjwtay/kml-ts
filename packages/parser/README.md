# @kml-ts/parser

Parse and build KML 2.2 (with the Google `gx` extension) and KML 2.3
documents as typed objects.

```sh
npm install @kml-ts/parser @xmlez/adapter-fast-xml-parser
```

The second package is the XML adapter that reads and writes the XML itself. In
a web page use `@xmlez/adapter-domparser` instead, and for speed
`@xmlez/adapter-sax`: see
[Choosing an XML adapter](#choosing-an-xml-adapter).

## Parsing

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";

const document = parseKml(xml, fastXmlParserAdapter, {
  // Called for what is not valid KML and is left out.
  onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
});

if (document.version === "2.3") {
  document.kml; // Kml of @kml-ts/kml23
} else {
  document.kml; // Kml of @kml-ts/kml22-gx
}
```

`parseKml` returns `{ version, kml }`. Comparing `version` narrows `kml` to
the types of [`@kml-ts/kml23`](../kml23) or [`@kml-ts/kml22-gx`](../kml22-gx).
The XML is parsed once.

What is not valid KML, such as `<visibility>yes</visibility>`, is left out, and the rest is
read. `onReport` is optional, and tells you about it; see
[Files with errors](#files-with-errors). A file that is not XML, or not KML at all, throws.

## Choosing an XML adapter

The examples here use `fastXmlParserAdapter`. Any `XmlAdapter` of
[xmlez](https://github.com/jjwtay/xmlez) can be passed in its place, and gives
the same documents. Use version 0.18 or later of the `@xmlez` packages:

| Where the code runs | Adapter                                                                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| A web page          | `domParserAdapter` of `@xmlez/adapter-domparser`, which uses the [`DOMParser`][domparser] of the browser                            |
| Node.js             | `saxAdapter` of `@xmlez/adapter-sax`, the fastest, or `fastXmlParserAdapter` of `@xmlez/adapter-fast-xml-parser`, the most tolerant |
| A web worker        | `saxAdapter`: workers have no `DOMParser`                                                                                           |

[domparser]: https://developer.mozilla.org/docs/Web/API/DOMParser

```sh
npm install @kml-ts/parser @xmlez/adapter-domparser
```

```ts
import { parseKml } from "@kml-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const document = parseKml(xml, domParserAdapter);
```

- **`saxAdapter` makes `parseKml` faster.** Reading a file with 10,000
  placemarks took less than half the time that it takes with `fastXmlParserAdapter`,
  in Node.js 24. It needs Node.js 22 or later.
- **`fastXmlParserAdapter` can fail to load in a browser,** with
  `Buffer is not defined`. As of version 0.13.0 one of its dependencies needs the
  `Buffer` of Node.js. Production builds of Vite 8 and webpack 5 leave that part
  out and work; bundles of esbuild and Rollup do not. If yours fails and you
  cannot use another adapter, have your application
  install an older version of that dependency, which does not need it. Add this
  to its `package.json` and install again:

  | Package manager | Setting                                                          |
  | --------------- | ---------------------------------------------------------------- |
  | npm             | `"overrides": { "detailed-xml-validator": "2.1.0" }`             |
  | pnpm 10         | `"pnpm": { "overrides": { "detailed-xml-validator": "2.1.0" } }` |
  | Yarn 1          | `"resolutions": { "detailed-xml-validator": "2.1.0" }`           |

- **`domParserAdapter` makes the smallest bundle**, because the browser brings
  the XML parser. Minified and compressed with gzip, about:

  | What is imported                                | `fastXmlParserAdapter` | `saxAdapter` | `domParserAdapter` |
  | ----------------------------------------------- | ---------------------- | ------------ | ------------------ |
  | `parseKml` for [one version](#one-version-only) | 72 kB                  | 32 kB        | 20 kB              |
  | `parseKml` and `buildKml` for one version       | 85 kB                  | 45 kB        | 33 kB              |
  | `parseKml` and `buildKml` of `@kml-ts/parser`   | 115 kB                 | 75 kB        | 63 kB              |

- **`fastXmlParserAdapter` is the most tolerant of mistakes in the XML.** The
  others throw an `XmlParseError` for some documents that it reads:

  | Mistake in the document                                        | `fastXmlParserAdapter`       | `saxAdapter`                 | `domParserAdapter` |
  | -------------------------------------------------------------- | ---------------------------- | ---------------------------- | ------------------ |
  | A prefix that is not declared: `<gx:Track>` without `xmlns:gx` | read, without these elements | read, without these elements | error              |
  | An entity of HTML, such as `&nbsp;`, or `<` in an attribute    | read                         | error                        | error              |

  `saxAdapter` reads some valid documents that `fastXmlParserAdapter` does not,
  such as one whose DOCTYPE declares an external entity that it does not use. The
  [README of `@xmlez/adapter-sax`](https://www.npmjs.com/package/@xmlez/adapter-sax)
  lists all differences.

## Coordinates as numbers

`parseKml` keeps `coordinates` as text, one string for each position, so that
they are written back as they were. `parseCoordinates` gives the numbers:

```ts
import { parseCoord, parseCoordinates } from "@kml-ts/parser";

parseCoordinates(["-122.08,37.42,0", "-122.09,37.43"]);
// [[-122.08, 37.42, 0], [-122.09, 37.43]]
```

A position is longitude, latitude and, where the file has it, altitude: the
order of GeoJSON.

- Real files have spaces after the commas, as in `1, 2`, though KML does not
  allow them. `parseKml` gives such a position as two strings, `"1,"` and
  `"2"`. `parseCoordinates` joins them, so prefer it to splitting the strings.
- The `coord` of a track has spaces between its numbers. Read each one with
  `parseCoord`, which gives `undefined` for an empty one: the position at that
  time is not known.
- Both leave out a fourth number, as in `1,2,3,20`, which some programs write and
  KML has no meaning for. The parsed document still has it. `1,2, 3,4`, with a
  space, throws, since it can be two positions.
- `parseCoordinates` ignores a comma after a position, as in `1,2,3, 4,5,6,`, where
  there is only one way to read the numbers. `1,2, 4,5,` throws: it can be one
  position with a fourth number.
- Both throw a `CoordinatesError` for anything else, naming the position.
- `formatCoordinates` and `formatCoord` are the reverse: they write positions as
  KML has them.

## The style of a feature

In KML the look of a feature can come from its own `<Style>`, from a shared
one that its `styleUrl` links to, or from both, and each can be a `<StyleMap>`
with a normal and a highlighted style. `styleResolver` puts them together:

```ts
import { parseColor, styleResolver } from "@kml-ts/parser";

const styleOf = styleResolver(document); // one for each document

const { style, missing } = styleOf(placemark);
style.LineStyle?.width;
parseColor(style.LineStyle?.color ?? "ffffffff"); // { red: 255, green: 255, blue: 255, alpha: 1 }

styleOf(placemark, "highlight"); // the style when it is pointed at
```

- The feature's own style is merged over the shared one, value by value: a
  `<LineStyle>` with only a `width` keeps the `color` of the shared style.
- `style` has only the values that are in the document. For the others use the
  defaults of KML, such as white for a color.
- `missing` lists each `styleUrl` that led to no style, because there is no
  style with that id or because it is in another file. Nothing is
  fetched. For a KMZ, [`kmzStyleResolver`](#styles-in-other-files-of-a-kmz)
  finds those in its other files.
- Shared styles belong in a `<Document>`, and are looked for there first. Real
  files also have them in a `<Folder>`, so after that any style with the id is
  used. Of two with one id in the same place the last is used, as Google Earth
  does.
- `colorMode` is left for you to apply: with `random` the color is picked by
  the program that draws it.

`parseColor` reads a KML color, which has the order alpha, blue, green, red. It
gives `red`, `green` and `blue` from 0 to 255 and `alpha` from 0 to 1, and
throws a `ColorError` for text that is not a color. `formatColor` is the
reverse.

### Styles in other files of a KMZ

A `styleUrl` can link to another KML file of the archive, such as
`styles.kml#road`. `kmzStyleResolver` reads the files that the main one links to,
and gives a resolver that knows their styles too:

```ts
import { kmzStyleResolver, parseKml } from "@kml-ts/parser";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
const styleOf = await kmzStyleResolver(kmz, fastXmlParserAdapter);

styleOf(placemark); // for the features of kmz.document, as with styleResolver
```

- Links in those files are followed as well, each from the folder of its file.
- A style in a file that is not in the archive, or cannot be read as KML, is in
  `missing`. Nothing is fetched.
- Links to icons in the styles of those files are changed to start from the main
  file, so `kmz.file` finds them: `pin.png` in `styles/s.kml` is given as
  `styles/pin.png`. So are the links in `missing`. The text of a `<BalloonStyle>`
  is given as it is.
- The linked files can have `maxKmlBytes` together, 50 MB by default. Above that
  the promise is rejected with a `KmzError`.

## Every feature of a document

Features can be in folders and documents, at any depth. `featuresOf` visits them
all, in document order, and says which documents and folders each is in:

```ts
import { featuresOf } from "@kml-ts/parser";

for (const { feature, parents } of featuresOf(document)) {
  if (feature.kind === "Placemark") {
    console.log([...parents, feature].map(({ name }) => name).join(" / "));
  }
}
// "My map / Trip / Day 1 / Hotel"
```

It visits the documents and folders themselves too, and overlays, network links
and tours: `feature.kind` tells them apart. `feature` and `parents` are the
objects of the document, so all that they have is there. The file of a
`<NetworkLink>` is not fetched.

## Parsing a KMZ

A `.kmz` file is a zip archive: a main KML file, usually `doc.kml`, and the
images, models and other files it refers to. `parseKml` reads one from its
bytes when it is given a zip adapter, which opens the archive with a zip
library:

```sh
npm install @kml-ts/zip-adapter-fflate
```

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });

kmz.document; // { version, kml } of the main KML file
kmz.path; // "doc.kml"
kmz.files; // the other files: [{ path: "files/icon.png", bytes() }, ...]

const icon = kmz.file("files/icon.png"); // by the link as written in the KML
const png = await icon?.bytes(); // Uint8Array
```

- `bytes` is a `Uint8Array` or an `ArrayBuffer`, such as
  `await file.arrayBuffer()` of a `File` or `await readFile(path)` in Node.js.
- Given bytes, `parseKml` returns a promise; given a string it returns the
  document at once, as before.
- The main KML file is the first file of the archive whose name ends in
  `.kml`, in any folder, as in Google Earth. Further `.kml` files are among
  `files`.
- Only the main file is uncompressed. Each other file is read when its
  `bytes()` is called.
- `kmz.file(href)` finds a file by a link exactly as the KML has it, such as
  the `files/icon.png` of `<href>files/icon.png</href>`. It resolves the link
  from the folder of the main file as a URL is resolved (`./`, `../`,
  percent-escapes such as `%20`, a `?query` or `#fragment`), takes `\` as
  `/`, and falls back to ignoring the case of letters. It gives `undefined`
  for a link that is not in the archive, such as `http://...`.
- The main file is read as UTF-8, or in the encoding its XML declaration or
  byte order mark gives.
- Without a zip adapter, for an archive without a `.kml` file, and for one
  above the [limits](#limits), the promise is rejected with a `KmzError`.

There is a zip adapter for each of four libraries; they read the same
archives the same way:

| Package                                                 | Library                                            | Reads | Writes |
| ------------------------------------------------------- | -------------------------------------------------- | ----- | ------ |
| [`@kml-ts/zip-adapter-fflate`](../zip-adapter-fflate)   | [fflate](https://github.com/101arrowz/fflate)      | yes   | yes    |
| [`@kml-ts/zip-adapter-jszip`](../zip-adapter-jszip)     | [JSZip](https://stuk.github.io/jszip/)             | yes   | yes    |
| [`@kml-ts/zip-adapter-unzipit`](../zip-adapter-unzipit) | [unzipit](https://github.com/greggman/unzipit)     | yes   | no     |
| [`@kml-ts/zip-adapter-zip-js`](../zip-adapter-zip-js)   | [zip.js](https://gildas-lormeau.github.io/zip.js/) | yes   | yes    |

For any other library, implement `ZipAdapter`: one method that lists the
files of an archive, and optionally one that makes an archive.

```ts
import type { ZipAdapter } from "@kml-ts/parser";

const myZipAdapter: ZipAdapter = {
  async read(data) {
    const archive = await openArchive(data); // the library of your choice
    return archive.files
      .filter((file) => !file.isFolder)
      .map((file) => ({
        path: file.name,
        bytes: async ({ maxBytes = Infinity } = {}) => {
          if (file.size > maxBytes) {
            throw new RangeError(`${file.name} has more than ${maxBytes} bytes`);
          }
          return file.read();
        },
      }));
  },
};
```

`read` returns the files in the order of the archive's table of contents,
without the entries that are folders, and rejects for data that is not a zip
archive. `bytes` should
reject with a `RangeError` when the file has more than `maxBytes` bytes, if possible
before all of it is unpacked. Add `write(files)`, which takes `[{ path, bytes }, ...]` and resolves
to the bytes of an archive with those files in that order, to build KMZ with
the adapter too.

`readKmz(bytes, zipAdapter)` opens an archive without parsing: it returns the
main KML file as text, with `path`, `files` and `file(href)`. Use it with the parser of
[one version only](#one-version-only).

### Limits

A small KMZ can unpack to a file that fills the memory. So `parseKml` rejects a KMZ
with a main KML file above `maxKmlBytes`, 50 MB by default, and, with
`dataUrls: true`, with other files above `maxFilesBytes` together, 200 MB by default.
Both count uncompressed bytes:

```ts
await parseKml(bytes, fastXmlParserAdapter, {
  zip: fflateAdapter,
  maxKmlBytes: 10_000_000, // lower, for files that strangers send to a server
});
```

`Infinity` turns a limit off. `readKmz` takes `maxKmlBytes` too, and `toStoredKmz`
and `filesToDataUrls` take `maxFilesBytes`. A file read with its own `bytes()` has no
limit unless you give one, `bytes({ maxBytes })`, and `buildKmz` reads all files
without one.

## Files too large for the memory

`parseKml` needs the whole file as one string and gives the whole document. For a
file that is too large for that, `parseKmlStream` reads it in pieces:

```ts
import { featuresOf, parseKmlStream, styleResolver } from "@kml-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser"; // for a web page

const response = await fetch("https://example.com/large.kml");
for await (const piece of parseKmlStream(response.body ?? [], domParserAdapter)) {
  const styleOf = styleResolver(piece);
  for (const { feature, parents } of featuresOf(piece)) {
    // feature, styleOf(feature).style, and the folders it is in
  }
}
```

Each piece is a small document with the next features. It also has the documents and
folders that they are in, and the shared styles and schemas read so far, so
`featuresOf`, `styleResolver`, `buildKml` and `toGeoJson` of `@kml-ts/geojson` work
with it. For a KMZ, pass its bytes and `zip` as for `parseKml`, and a higher
`maxKmlBytes`; its KML file is unpacked while it is read. See [Large files](https://jjwtay.github.io/kml-ts/guide/large-files) for
styles at the end of a file, limits, and what cannot be cut.

## Keeping a parsed KMZ

A parsed KMZ has functions and bytes in it, which `JSON.stringify` does not
keep. To store one, in local storage for example, have the files as `data:`
URLs. Then all of it is plain data:

```ts
const stored = await parseKml(bytes, fastXmlParserAdapter, {
  zip: fflateAdapter,
  dataUrls: true,
});

stored.document; // the parsed KML, as always
stored.path; // "doc.kml"
stored.files; // { "files/icon.png": "data:image/png;base64,iVBORw0KGgo..." }

localStorage.setItem("trip", JSON.stringify(stored));
```

and back, to a parsed KMZ with `files`, `bytes()` and `file(href)`:

```ts
import { fromStoredKmz } from "@kml-ts/parser";

const kmz = fromStoredKmz(JSON.parse(localStorage.getItem("trip") ?? ""));
```

| Function                  | What it converts                                              |
| ------------------------- | ------------------------------------------------------------- |
| `toStoredKmz(kmz)`        | A parsed KMZ to plain data, later than at parsing. A promise. |
| `fromStoredKmz(stored)`   | Plain data back to a parsed KMZ.                              |
| `filesToDataUrls(files)`  | Only the files: entries to `{ path: dataUrl }`. A promise.    |
| `filesFromDataUrls(urls)` | Only the files: `{ path: dataUrl }` back to entries.          |

- With `dataUrls`, every file of the archive is read while parsing; without
  it, none is until asked for.
- A `data:` URL is about a third larger than its file, and local storage
  holds a few megabytes for a site: a KMZ with large images will not fit.
- Each URL has the media type of its file's extension, so one for an image
  can be given to an `<img>` as it is.
- What comes back from storage is not checked beyond its `data:` URLs.

## Building a KMZ

`buildKmz` is the reverse: it builds the document as the main KML file and
zips it with the files that go with it.

```ts
import { buildKmz } from "@kml-ts/parser";

const bytes = await buildKmz(
  { document, files: [{ path: "files/icon.png", bytes: async () => png }] },
  fastXmlParserAdapter,
  { zip: fflateAdapter },
); // Uint8Array
```

- The document is written first, as `doc.kml` unless you give a `path`, in
  UTF-8 and with an XML declaration.
- Each of `files` has the `path` it gets in the archive and a `bytes()` that
  gives its content. Nothing in the document is changed: a link in it has to
  be that path, as in `<href>files/icon.png</href>`.
- KML elements have no prefix unless you ask for one with
  [`{ prefix }`](#prefixes).
- What `parseKml` gave for a KMZ can be passed as it is, so a KMZ can be
  read, changed and written again with all its files:

  ```ts
  const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
  const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: fflateAdapter });
  ```

- The zip adapter has to be one that can write, a `WritableZipAdapter`: its
  optional `write` method is there. The adapters for fflate, JSZip and zip.js
  have it; the one for unzipit does not, because unzipit only reads. With
  such an adapter `buildKmz` is a type error, and a rejected `KmzError` at
  run time.
- `writeKmz({ xml, path, files }, zipAdapter)` zips KML text you already
  have, such as from `buildKml` of [one version only](#one-version-only).

## Which version a document is

KML 2.2 and 2.3 share one XML namespace. They are told apart by the
`version` attribute of `<kml>`, which KML 2.3 added:

| `<kml>` element                    | Read as |
| ---------------------------------- | ------- |
| `version="2.3"`, `version="2.3.0"` | KML 2.3 |
| any other `version`                | KML 2.2 |
| no `version`                       | KML 2.2 |

`detectKmlVersion(xml, adapter)` returns `"2.2"` or `"2.3"` by that rule
without reading the rest of the document.

A document read as 2.3 has no `gx` elements in its types; `gx:` elements in
it are left out of the result.

## Files that are not valid KML

Real KML files often differ from the schema in a few small ways. `parseKml`
reads them as programs that show KML do:

| The document has                                                                  | It is read as                               |
| --------------------------------------------------------------------------------- | ------------------------------------------- |
| The namespace `http://earth.google.com/kml/2.0`, `2.1` or `2.2`                   | KML 2.2                                     |
| No namespace: `<kml>` with no `xmlns`                                             | KML 2.2                                     |
| Any other namespace on `<kml>`, such as `http://opengis.net`                      | KML 2.2                                     |
| A boolean in another case: `<visibility>TRUE</visibility>`                        | `true`                                      |
| No value where a number, a boolean or one of a list of words goes: `<drawOrder/>` | The element is left out                     |
| Both `<altitudeMode>` and `<gx:altitudeMode>`, where KML allows one               | The `<altitudeMode>`; the other is left out |
| A whole number that a `number` cannot hold: `9007199254740993`                    | The nearest one that it can                 |
| A `<gx:CascadingStyle>`, which Google Earth on the web writes                     | The `<Style>` in it                         |
| Several geometries in a placemark, some without coordinates                       | Those with coordinates                      |
| A `<Track>` or `<MultiTrack>` without `gx:`, in KML 2.2                           | The one of `gx`                             |
| Several features in `<kml>`, where KML allows one                                 | Those of one `<Document>`                   |
| Several rings in an `<innerBoundaryIs>`, where KML allows one                     | A hole for each                             |

The `earth.google.com` namespaces are the ones KML had before it became an
OGC standard, and Google Earth wrote them for years. A `version="2.3"` on
`<kml>` still makes the document KML 2.3, whatever its namespace.

What is not in the table and not valid KML, such as `<visibility>yes</visibility>`, is
left out, and the rest is read. Pass `onReport` to know what: see
[Files with errors](#files-with-errors).

These are the default _read options_, `defaultReadOptions`. To read valid KML
only, pass `strictReadOptions`; a document that differs then throws an
`XmlDataError` that says where:

```ts
import { defaultReadOptions, parseKml, strictReadOptions } from "@kml-ts/parser";

parseKml(xml, fastXmlParserAdapter); // reads what it can
parseKml(xml, fastXmlParserAdapter, { read: strictReadOptions }); // valid KML only

// The defaults, with booleans as the schema has them:
parseKml(xml, fastXmlParserAdapter, {
  read: { ...defaultReadOptions, booleans: "exact" },
});
```

The options given as `read` are used in place of the defaults and are not
merged with them, so spread `defaultReadOptions` to change one. There are
twelve:

| Option                 | Values                                                                 | Default                                                    |
| ---------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `namespaceAliases`     | Namespaces, each with the one it is read as                            | The `earth.google.com` namespaces and no namespace, as KML |
| `unknownRootNamespace` | `"error"`, `"kml"`                                                     | `"kml"`                                                    |
| `booleans`             | `"exact"`, `"ignoreCase"`                                              | `"ignoreCase"`                                             |
| `emptyScalars`         | `"error"`, `"absent"`                                                  | `"absent"`                                                 |
| `inexactIntegers`      | `"error"`, `"round"`                                                   | `"round"`                                                  |
| `preferElements`       | Elements to keep where KML allows one of several, as `{namespace}name` | `{http://www.opengis.net/kml/2.2}altitudeMode`             |
| `cascadingStyles`      | `"leaveOut"`, `"style"`                                                | `"style"`                                                  |
| `emptyGeometries`      | `"keep"`, `"leaveOut"`                                                 | `"leaveOut"`                                               |
| `tracks`               | `"gxOnly"`, `"anyNamespace"`                                           | `"anyNamespace"`                                           |
| `severalFeatures`      | `"error"`, `"document"`                                                | `"document"`                                               |
| `severalHoles`         | `"error"`, `"split"`                                                   | `"split"`                                                  |
| `errors`               | `"throw"`, `"ignore"`                                                  | `"ignore"`                                                 |

`"error"` means that it counts as an error, and `errors` says what happens with those:
with `{ ...defaultReadOptions, booleans: "exact" }` a `TRUE` is left out, and with
`errors: "throw"` beside it such a file throws. Options without `errors` throw.

The read options are for reading only. `buildKml` writes the KML namespace
and the values of the schema, so what is built from such a document is valid
KML: an old namespace is not written again, and neither is an element that
had no value.

Some files have a namespace on `<kml>` that is not quite the one of KML, such as
`http://opengis.net` or `https://www.opengis.net/kml/2.2`. Whatever it is, it is read
as the one of KML, in the whole document. With `unknownRootNamespace: "error"`, as in
`strictReadOptions`, such a file throws. A root element that is not `<kml>` always does,
and so does a `<kml>` in the namespace of `gx`. This is only about the namespace of
`<kml>`: a wrong one for the prefix `gx` still means that the `gx:` elements are left out.

Some real files have both altitude modes, such as `relativeToGround` and
`relativeToSeaFloor`. The value of the `<gx:altitudeMode>` is then lost,
and only `onReport` tells you. To keep that one instead, give its name:

```ts
parseKml(xml, fastXmlParserAdapter, {
  read: {
    ...defaultReadOptions,
    preferElements: ["{http://www.google.com/kml/ext/2.2}altitudeMode"],
  },
});
```

Google Earth on the web writes its shared styles as `<gx:CascadingStyle>`, an
element that is in no KML schema. It is read as the normal `<Style>` in it, with
its id, so `styleResolver` and `toGeoJson` find it, and `buildKml` writes it as a
`<Style>`. Some files have a `<styleUrl>` beside that `<Style>`, which is left
out. With `cascadingStyles: "leaveOut"` the element is left out, and the
features that use it have no style. That is also what `strictReadOptions` do,
and what happens in KML 2.3, which has no `gx`.

The location history of Google has an empty `<Point>` before each `<gx:Track>`,
and KML allows one geometry in a placemark. Where there are several, those
without coordinates are left out, or all but the first when none has any, so the
track is read. Two geometries with coordinates are still an error. With
`emptyGeometries: "keep"`, as in `strictReadOptions`, the empty ones count too.
`onReport` tells which were left out, as `unknownElement`.

Some programs write a track of KML 2.2 as `<MultiTrack>` or `<Track>`, without the
`gx:` that it needs. It is read as `<gx:MultiTrack>` or `<gx:Track>`, and
`buildKml` writes it so. With `tracks: "gxOnly"`, as in `strictReadOptions`, it is
left out.

Where `<kml>` has several features, such as two `<Placemark>`, they are read as
those of one new `<Document>`, and `buildKml` writes that `<Document>`. Errors and
reports have it in their paths: `/kml/Document/Placemark[1]`. With
`severalFeatures: "error"`, as in `strictReadOptions`, such a file throws.

City portals write all holes of a polygon in one `<innerBoundaryIs>`. Each ring in it
is read as a hole, and `buildKml` writes an `<innerBoundaryIs>` for each. With
`severalHoles: "error"`, as in `strictReadOptions`, such a file throws. An
`<outerBoundaryIs>` with several rings is always an error, since that can mean several
things.

`onReport` is not called for these three or for a namespace, since nothing is lost.

What the options do not cover is an error, such as
`<visibility>yes</visibility>`, a second `<name>` or a second geometry with coordinates:
see the next section. An empty element still counts where only one is allowed, so
`<visibility/><visibility>1</visibility>` is one too, and so is an empty
`<altitudeMode/>` beside a `<gx:altitudeMode>` that has a value.

### Files with errors

One bad value does not make a file unreadable: `parseKml` leaves out what it cannot
read, and reads on. Pass `onReport` to be told about it:

```ts
const document = parseKml(xml, fastXmlParserAdapter, {
  onReport: ({ path, message }) => console.warn(`${path}: ${message}`),
});
// /kml/Placemark/visibility: expected a boolean, got "yes"
```

The option `errors` says what happens:

| `errors`   | What happens with an error                                        | When it is the default                      |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `"ignore"` | It is left out without a sign, and the rest is read               | Without `onReport`                          |
| `"report"` | It is left out, `onReport` is called for it, and the rest is read | With `onReport`                             |
| `"throw"`  | `parseKml` throws an `XmlDataError`, and nothing is read          | With `strictReadOptions`, `onReport` or not |

**When you change a file and write it back, pass `onReport` or `errors: "throw"`.** What
was left out is not in the file that `buildKml` writes, and with `"ignore"` nobody
knows.

- Where KML allows one element and there are more, the first that can be read is
  kept.
- Something without a part that it needs is left out as a whole, such as a
  `<Data>` without a `<value>`.
- A file that is not XML, such as one that was cut off, or that does not have `<kml>` as
  its root, such as a web page, throws all the same. So files of users still need a
  `try` and `catch`.
- `errors: "report"` without `onReport` is a `TypeError`, and so is `errors: "ignore"`
  with it, since it would not be called.
- `errors` beside `read` is used in place of the one in `read`, so
  `{ read: strictReadOptions, errors: "report", onReport }` reads on.
- Coordinates are text for the parser, so it does not check them. `toGeoJson` of
  `@kml-ts/geojson` has [the same two options](../geojson#coordinates-that-cannot-be-read) for those.

### What is left out

An element that KML does not have, or not in that place, is left out without an
error, also with `errors: "throw"`. `onReport` tells you about it:

```ts
parseKml(xml, fastXmlParserAdapter, {
  onReport: ({ reason, path }) => console.info(reason, path),
});
// unknownElement /kml/Placemark/LookAt/roll
```

The `reason` says why: `unknownElement`, `unknownAttribute` or `unknownText`;
`emptyValue` or `notPreferred` for what the read options left out; and for errors
`invalid`, `tooMany` or `defaultUsed`. Later versions can
add others. The reports are not in the order of the document.

## Building

```ts
import { buildKml } from "@kml-ts/parser";

const xml = buildKml(
  {
    version: "2.3",
    kml: { kind: "kml", AbstractFeatureGroup: { kind: "Placemark", name: "Home" } },
  },
  fastXmlParserAdapter,
);
```

A 2.3 document whose `kml` has no `version` is written with `version="2.3"`,
so that it is read as 2.3 again.

### Prefixes

KML elements are written without a prefix, as most programs write them:
`<Placemark>`. Elements of the other namespaces keep theirs, such as
`<gx:Track>`. To give the KML elements a prefix, pass one:

```ts
buildKml(document, fastXmlParserAdapter); // <Placemark>
buildKml(document, fastXmlParserAdapter, { prefix: "kml" }); // <kml:Placemark>
```

Both are the same KML to a program that knows XML namespaces. Some do not:
[`@tmcw/togeojson`](https://github.com/placemark/togeojson) finds nothing in a
document with prefixes. `buildKmz` has the same option.

A prefix that another namespace has, such as `gx`, or that is not a valid
name throws a `TypeError`.

## Round trips

Parsing a document and building it again gives equivalent KML: every
element, attribute and value is kept, in the same structure. Documents,
folders, placemarks, geometries, styles and the rest come back exactly as they
were. What may differ is how the XML is written:

- KML elements are written without a prefix unless you
  [ask for one](#prefixes), and the namespaces are declared on `<kml>`.
  Declarations the document does not need can be added or repeated.
- Booleans given as `1` and `0` are written as `true` and `false`.
- Numbers are written in their shortest form without an exponent: `1.50` as `1.5`,
  and `1e-7` as `0.0000001`. `INF`, `-INF` and `NaN`, which XML Schema allows, are
  the numbers `Infinity`, `-Infinity` and `NaN`.
- Coordinates keep each tuple as written, with one space between tuples.
- Child elements are written in the order of the KML schema.
- A parsed KML 2.3 document has the namespace declarations of its elements in
  their `otherAttributes`; ignore them when comparing documents.

After one round trip the result is stable: parsing and building again gives
exactly the same document.

One thing is not kept yet: `gx:` elements in a document read as KML 2.3 (see
above).

This is for valid KML. A document that is only read because of the
[read options](#files-that-are-not-valid-kml) is built as valid KML, which
differs from it in what made it invalid.

Elements of another namespace inside `<ExtendedData>` are kept in both
versions, each written with the declaration of its namespace.

## One version only

`@kml-ts/parser/kml23` and `@kml-ts/parser/kml22-gx` each export `parseKml`
and `buildKml` for a single version. They take and return the `Kml` type of
that version directly, skip the detection, and do not include the code for
the other version.

```ts
import { buildKml, parseKml } from "@kml-ts/parser/kml23";

const kml = parseKml(xml, fastXmlParserAdapter); // Kml of @kml-ts/kml23
```

Both read with the same [read options](#files-that-are-not-valid-kml) and take
`{ read, errors, onReport }` as their third argument. `buildKml` takes `{ prefix }` there, as in
[Prefixes](#prefixes). `parseKmlStream` gives `Kml` elements of the version, and takes a KMZ too.
Each also exports `defaultReadOptions`,
`strictReadOptions`, `parseCoordinates`, `parseCoord`, `parseColor`, their reverses
`formatCoordinates`, `formatCoord` and `formatColor`, and a
`styleResolver` and a `featuresOf` that take the `Kml` of that version.
