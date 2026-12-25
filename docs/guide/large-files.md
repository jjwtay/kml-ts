# Large files

`parseKml` needs the whole file as one string and gives the whole document. That
can take many times the size of the file in memory, and Node.js cannot make a
string of more than about 500 MB. `parseKmlStream` reads a file in pieces, so the
memory depends on the size of a piece and of the shared styles, not on that of the file.

```ts
import { domParserAdapter } from "@xmlez/adapter-domparser";
import { featuresOf, parseKmlStream, styleResolver } from "@kml-ts/parser";

const response = await fetch("https://example.com/large.kml");
for await (const piece of parseKmlStream(response.body ?? [], domParserAdapter)) {
  const styleOf = styleResolver(piece);
  for (const { feature, parents } of featuresOf(piece)) {
    // feature, styleOf(feature).style, and the folders it is in
  }
}
```

This is for a web page. In Node.js and in web workers, which have no `DOMParser`, use
`saxAdapter` of `@xmlez/adapter-sax`, which is the fastest, or in Node.js
`fastXmlParserAdapter`; see
[Choosing an XML adapter](/packages/parser#choosing-an-xml-adapter).

`parseKmlStream` takes a stream, such as `file.stream()` of a `File`, what
`createReadStream` of Node.js gives, or other chunks of text or bytes. The first features come before the rest of the file is there. Use
`parseKml` for files of a usual size: it is simpler, and a little faster.

## What a piece has

A piece is a small `KmlDocument`: the next features of the file, and what they need
of what came before:

- the documents and folders that they are in, with their names;
- the shared styles and the schemas of all documents and folders so far.

So all that takes a document takes a piece, such as `toGeoJson`:

```ts
import { toGeoJson } from "@kml-ts/geojson";

for await (const piece of parseKmlStream(stream, adapter)) {
  addToMap(toGeoJson(piece).features);
}
```

No feature comes twice, but a folder is in each piece that has something of it. A
piece can have no features, such as one with styles only.

## Styles at the end of the file

Some files have their shared styles after the features that use them. The features
are then given out before their styles are known, and `styleResolver(piece)` has the
links in `missing`. The last piece has all shared styles, so read the file twice:

```ts
import { createReadStream } from "node:fs";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKmlStream, styleResolver, type KmlDocument } from "@kml-ts/parser";

let last: KmlDocument | undefined;
for await (const piece of parseKmlStream(createReadStream(path), fastXmlParserAdapter)) {
  last = piece;
}
if (last !== undefined) {
  const styleOf = styleResolver(last);
  for await (const piece of parseKmlStream(createReadStream(path), fastXmlParserAdapter)) {
    // styleOf(feature) for the features of each piece
  }
}
```

Shared styles are those directly in a document or folder. A style in a placemark is
only known in the piece with that placemark.

## KMZ

Pass the bytes of the archive and a [zip adapter](./kmz.md), as for `parseKml`:

```ts
const pieces = parseKmlStream(bytes, adapter, {
  zip: fflateAdapter,
  maxKmlBytes: 1_000_000_000, // 50 MB unless you set it
});
```

The archive is in memory, but its KML file is unpacked while it is read. All zip
adapters of `@kml-ts` do that. One of your own can too, with
[`stream`](./kmz.md#another-zip-library); without it, the unpacked bytes of the KML
file are in memory as a whole. When the file has more than `maxKmlBytes`, the error can
come after some pieces.

A few programs write the size of a file after it in the archive. `fflateAdapter` unpacks
the KML file of such an archive as a whole; the other adapters do not.

The other files of the archive are not read: get them with `fflateAdapter.read(bytes)`.

## Stopping a download

Leaving the loop, such as with `break`, cancels the stream, and with it the download of
a `fetch`. In a web worker, Firefox goes on with the download all the same, so
stop it there with an `AbortController`:

```ts
const download = new AbortController();
const response = await fetch(url, { signal: download.signal });
for await (const piece of parseKmlStream(response.body ?? [], fastXmlParserAdapter)) {
  if (hasEnough(piece)) {
    break;
  }
}
download.abort();
```

Safari does not slow down a download that is faster than the reading. What has arrived
and is not read yet is then in memory.

## The size of a piece

| Option           | What it does                                           | Default      |
| ---------------- | ------------------------------------------------------ | ------------ |
| `pieceLength`    | A new piece begins after this many characters          | `65_536`     |
| `maxPieceLength` | A piece with more characters is rejected with an error | `50_000_000` |

A single feature is never cut. So a file that is one long track takes as much memory
as with `parseKml`, and `maxPieceLength` keeps such a feature from filling it.

## When you know the version

`@kml-ts/parser/kml22-gx` and `@kml-ts/parser/kml23` have a `parseKmlStream` too. Its
pieces are `Kml` elements of that version, for the `featuresOf` and `styleResolver` of the same
entry point. It takes a KMZ as well:

```ts
import { featuresOf, parseKmlStream } from "@kml-ts/parser/kml23";

for await (const kml of parseKmlStream(response.body ?? [], domParserAdapter)) {
  for (const { feature } of featuresOf(kml)) {
    // typed by @kml-ts/kml23
  }
}
```

## Errors

The options `read`, `errors` and `onReport` are those of `parseKml`; see
[Files that are not valid KML](./read-options.md). Some things differ:

- **An error comes with its piece,** after the pieces before it.
- **Paths are those in the piece,** such as `/kml/Document/Placemark[2]`, and not in the file.
- **The same element twice,** such as two `<name>` of a folder, is not always found
  when the two are in different pieces. The first is kept.
- **An encoding that is not known** is an error for a stream of bytes.
