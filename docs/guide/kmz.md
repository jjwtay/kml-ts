# KMZ archives

Most KML that people share is not a `.kml` file but a `.kmz` file. A KMZ is a
zip archive with a main KML file in it, usually `doc.kml`, and the files that
KML refers to: icons, overlay images, 3D models, sounds.

```text
trip.kmz
├── doc.kml          the main KML file
└── files/
    ├── icon.png     <href>files/icon.png</href> in doc.kml
    └── photo.jpg
```

`@kml-ts/parser` reads and writes KMZ, but has no zip library in it. You give it a
zip adapter for the library you want to use.

## Install a zip adapter

| Package                                                        | Library                                            |
| -------------------------------------------------------------- | -------------------------------------------------- |
| [`@kml-ts/zip-adapter-fflate`](/packages/zip-adapter-fflate)   | [fflate](https://github.com/101arrowz/fflate)      |
| [`@kml-ts/zip-adapter-jszip`](/packages/zip-adapter-jszip)     | [JSZip](https://stuk.github.io/jszip/)             |
| [`@kml-ts/zip-adapter-unzipit`](/packages/zip-adapter-unzipit) | [unzipit](https://github.com/greggman/unzipit)     |
| [`@kml-ts/zip-adapter-zip-js`](/packages/zip-adapter-zip-js)   | [zip.js](https://gildas-lormeau.github.io/zip.js/) |

They read the same archives the same way. Choose the one whose library your
project already has; without one, fflate is the smallest.

```sh
npm install @kml-ts/parser @xmlez/adapter-fast-xml-parser @kml-ts/zip-adapter-fflate
```

## Parse a KMZ

Give `parseKml` the bytes of the archive and the zip adapter. It returns a
promise:

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });

kmz.document; // { version, kml }, as parseKml gives for KML text
kmz.path; // "doc.kml": where the main KML file is in the archive
kmz.files; // every other file of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML
```

`bytes` is a `Uint8Array` or an `ArrayBuffer`: `await file.arrayBuffer()` of a
[`File`](https://developer.mozilla.org/docs/Web/API/File),
`await response.arrayBuffer()` after a `fetch`, or `await readFile(path)` in
Node.js.

## A file input that takes both

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml, type KmlDocument } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";

async function readKmlOrKmz(file: File): Promise<KmlDocument> {
  if (file.name.toLowerCase().endsWith(".kmz")) {
    const kmz = await parseKml(await file.arrayBuffer(), fastXmlParserAdapter, {
      zip: fflateAdapter,
    });
    return kmz.document;
  }
  return parseKml(await file.text(), fastXmlParserAdapter);
}
```

Use it with `<input type="file" accept=".kml,.kmz">`.

## The other files

Each of `kmz.files` has the `path` of a file in the archive and a `bytes()`
method that reads it. Only the main KML file is uncompressed by `parseKml`; a
large image costs nothing until you ask for it.

## Find the file a link means

When you draw the KML, it refers to those files by links: an
`<href>files/icon.png</href>` in an icon style, an overlay or a model, an
`<img src>` in a description. `kmz.file(href)` takes the link exactly as it is
written in the KML and gives the file:

```ts
const icon = kmz.file("files/icon.png");
if (icon !== undefined) {
  const url = URL.createObjectURL(new Blob([await icon.bytes()], { type: "image/png" }));
}
```

It gives `undefined` when the link is not a file of the archive, so one call
tells the two cases apart:

```ts
async function urlOf(href: string): Promise<string> {
  const file = kmz.file(href);
  return file === undefined
    ? href // http://..., or a file that is not there: leave it to the browser
    : URL.createObjectURL(new Blob([await file.bytes()]));
}
```

The link does not have to be spelled as the path in the archive is. It is
resolved the way a URL is, from the folder of the main KML file:

| Link in the KML            | File it finds                                     |
| -------------------------- | ------------------------------------------------- |
| `files/icon.png`           | `files/icon.png`                                  |
| `./files/icon.png`         | `files/icon.png`                                  |
| `files/../top.png`         | `top.png`                                         |
| `files/my%20icon.png`      | `files/my icon.png`                               |
| `files/icon.png?v=2`       | `files/icon.png`                                  |
| `level00/0.kml#style`      | `level00/0.kml`                                   |
| `files\icon.png`           | `files/icon.png`                                  |
| `Files/Icon.PNG`           | `files/icon.png`, when no file has the exact name |
| `http://example.com/a.png` | none: it is not in the archive                    |
| `../outside.png`           | none: it is above the top of the archive          |

When the main KML file is in a folder, such as `trip/doc.kml`, links start
from that folder: `files/icon.png` is `trip/files/icon.png`. The index behind
`file` is built at the first call; each call after that is a few map reads.

To have every file ready before drawing, read them all at once:

```ts
const contents = new Map(
  await Promise.all(kmz.files.map(async (file) => [file.path, await file.bytes()] as const)),
);
```

## Keep a parsed KMZ in local storage

`JSON.stringify` keeps strings, numbers, arrays and plain objects. A parsed
KMZ has more in it: each file has a `bytes()` function, and there is
`file(href)`. Ask for the files as `data:` URLs, and all of it is plain data:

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

Later, `fromStoredKmz` makes a parsed KMZ of it again, with `files`,
`bytes()` and `file(href)`, which you can draw or give to `buildKmz`:

```ts
import { fromStoredKmz } from "@kml-ts/parser";

const text = localStorage.getItem("trip");
if (text !== null) {
  const kmz = fromStoredKmz(JSON.parse(text));
  const icon = await kmz.file("files/icon.png")?.bytes();
}
```

You do not have to decide at parsing. `toStoredKmz` converts a parsed KMZ
you already have, and gives the same as `dataUrls: true` did:

```ts
import { toStoredKmz } from "@kml-ts/parser";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });
// ... draw it ...
localStorage.setItem("trip", JSON.stringify(await toStoredKmz(kmz)));
```

For the files alone there are `filesToDataUrls(kmz.files)`, which gives the
object of `data:` URLs by path, and `filesFromDataUrls(urls)`, which gives
entries back.

A stored file is also a URL the browser can show. To find it by a link in the
KML, look the link up and take the URL of that path:

```ts
const kmz = fromStoredKmz(stored);
const file = kmz.file("./files/icon.png");
const src = file === undefined ? undefined : stored.files[file.path]; // for an <img>
```

Things to know:

- With `dataUrls`, every file of the archive is read while parsing. Without
  it, none is until you ask.
- A `data:` URL is about a third larger than its file, and a browser gives a
  site a few megabytes of local storage. A KMZ with large images will not
  fit; `setItem` then throws. IndexedDB holds more, and holds bytes as they
  are.
- What comes back from storage is not checked, beyond that each file is a
  `data:` URL.

## Limit the size

Zip can make a file about 1,000 times smaller, and parsing takes many times the
size of the KML in memory. Without a limit, a KMZ of 150 kB can use up the memory of
a program. So two options limit how much is unpacked:

| Option          | What it limits                                                | Default                |
| --------------- | ------------------------------------------------------------- | ---------------------- |
| `maxKmlBytes`   | The main KML file, uncompressed                               | `50_000_000` (50 MB)   |
| `maxFilesBytes` | All other files together, uncompressed, with `dataUrls: true` | `200_000_000` (200 MB) |

```ts
const kmz = await parseKml(bytes, fastXmlParserAdapter, {
  zip: fflateAdapter,
  maxKmlBytes: 10_000_000,
});
```

Above a limit the promise is rejected with a `KmzError` that names the option.

- **Where strangers send files, such as on a server, set `maxKmlBytes` lower.**
  A KML file of 50 MB with millions of small elements can still take more than 1 GB
  of memory to parse.
- **`Infinity` turns a limit off,** for files that you trust.
- `readKmz` takes `maxKmlBytes` too, and `toStoredKmz` and `filesToDataUrls` take
  `maxFilesBytes`, with the same defaults.
- KML text has no limit: you have it in memory already.
- A file that you read yourself has no limit unless you give one:
  `file.bytes({ maxBytes: 5_000_000 })` rejects with a `RangeError` above it.
  `buildKmz` and `writeKmz` read every file they are given, without a limit.

## Which KML file is the main one

The first file in the archive's table of contents whose name ends in `.kml`,
in any folder. This is the rule of Google Earth and of Google's libkml. An
archive should have only one KML file, `doc.kml` at the top; when there are
more, the others are among `kmz.files`, and `kmz.path` tells which one was
parsed.

## What can go wrong

The promise is rejected with:

- a `KmzError` when the archive has no `.kml` file, when no zip adapter was
  given, or when it is above a [limit](#limit-the-size);
- the error of the zip library when the bytes are not a zip archive;
- the errors of parsing KML text, when the main file cannot be read as KML.
  What is forgiven in it is set by the
  [read options](/guide/read-options), as for KML text.

## When you know the version

`readKmz` opens the archive and gives the main KML file as text, without
parsing it, for the parser of [one version](/guide/getting-started#when-you-know-the-version):

```ts
import { readKmz } from "@kml-ts/parser";
import { parseKml } from "@kml-ts/parser/kml23";

const archive = await readKmz(bytes, fflateAdapter);
const kml = parseKml(archive.xml, fastXmlParserAdapter); // Kml of @kml-ts/kml23
archive.file("files/icon.png"); // the same lookup
```

## Another zip library

A zip adapter is an object with a `read` method, and optionally a `write`
method. `read` takes the bytes of an archive and resolves to its files, in
the order of the archive's table of contents and without the entries that are
folders. `write` takes files and resolves to the bytes of an archive with
them, in their order:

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
  // Leave this out when the library cannot make archives.
  async write(files) {
    const archive = newArchive();
    for (const file of files) {
      archive.add(file.path, file.bytes);
    }
    return archive.toBytes();
  },
};
```

`bytes` can get a limit, `maxBytes`, and should reject with a `RangeError` when
the file has more bytes. The size that an archive states can be wrong, so if your
library can unpack in pieces, count them and stop. An adapter that ignores
`maxBytes` works too: `parseKml` checks the size of what it gets, but by then the
whole file is unpacked.

A file can also have a method `stream`, which takes `maxBytes` too and gives the content
in chunks, as an `AsyncIterable<Uint8Array>`. [`parseKmlStream`](./large-files.md#kmz)
uses it to read a large KML file without unpacking all of it first.

## Build a KMZ

`buildKmz` takes a document and the files that go with it, and gives the
bytes of a KMZ:

```ts
import { buildKmz } from "@kml-ts/parser";

const bytes = await buildKmz(
  { document, files: [{ path: "files/icon.png", bytes: async () => png }] },
  fastXmlParserAdapter,
  { zip: fflateAdapter },
);
```

The document becomes `doc.kml`, the first file of the archive, in UTF-8 and
with an XML declaration. Each file is written at its `path`. The document is
not changed, so a link in it has to be the path of its file:
`<href>files/icon.png</href>` for the file above.

To offer the result as a download in a browser:

```ts
const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.google-earth.kmz" }));
```

### Read, change, write

What `parseKml` gives for a KMZ is what `buildKmz` takes, so a KMZ keeps its
files through a change:

```ts
const options = { zip: fflateAdapter };
const kmz = await parseKml(bytes, fastXmlParserAdapter, options);

const renamed = { ...kmz, document: rename(kmz.document) }; // your change
const again = await buildKmz(renamed, fastXmlParserAdapter, options);
```

To add or leave out a file, give another `files`:
`{ ...kmz, files: [...kmz.files, newFile] }`.

### Which adapters can write

| Package                       | Reads | Writes |
| ----------------------------- | ----- | ------ |
| `@kml-ts/zip-adapter-fflate`  | yes   | yes    |
| `@kml-ts/zip-adapter-jszip`   | yes   | yes    |
| `@kml-ts/zip-adapter-zip-js`  | yes   | yes    |
| `@kml-ts/zip-adapter-unzipit` | yes   | no     |

Writing is an optional part of a zip adapter, its `write` method, because not
every zip library can do it: unzipit only reads. `buildKmz` wants a
`WritableZipAdapter`, so passing `unzipitAdapter` does not compile; from
JavaScript the promise is rejected with a `KmzError`. To check an adapter
you were handed:

```ts
if (zip.write !== undefined) {
  // zip can build KMZ
}
```

### When you know the version

`writeKmz` zips KML text you already have:

```ts
import { writeKmz } from "@kml-ts/parser";
import { buildKml } from "@kml-ts/parser/kml23";

const bytes = await writeKmz({ xml: buildKml(kml, fastXmlParserAdapter), files }, fflateAdapter);
```
