# @kml-ts/zip-adapter-fflate

A zip adapter for [`@kml-ts/parser`](../parser) backed by [fflate](https://github.com/101arrowz/fflate), to read
and write KMZ archives.

```sh
npm install @kml-ts/parser @kml-ts/zip-adapter-fflate @xmlez/adapter-fast-xml-parser
```

`fflate` is installed with it.

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildKmz, parseKml } from "@kml-ts/parser";
import { fflateAdapter } from "@kml-ts/zip-adapter-fflate";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: fflateAdapter });

kmz.document; // the main KML file, parsed
kmz.files; // the other files of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML

const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: fflateAdapter }); // Uint8Array
```

`bytes` is the archive as a `Uint8Array` or an `ArrayBuffer`. See
[Parsing a KMZ](../parser#parsing-a-kmz) for what comes back, and
[Building a KMZ](../parser#building-a-kmz) for what `buildKmz` takes.

fflate is the smallest of the four. This adapter compresses and uncompresses on the calling thread: when reading, one file at a time, as the bytes of each are asked for. Like JSZip it takes the files to write by name, so a file whose name is a whole number, such as `2024`, is written before the others; the main KML file is not affected.

The other zip adapters are [`@kml-ts/zip-adapter-fflate`](../zip-adapter-fflate),
[`@kml-ts/zip-adapter-jszip`](../zip-adapter-jszip),
[`@kml-ts/zip-adapter-unzipit`](../zip-adapter-unzipit) and
[`@kml-ts/zip-adapter-zip-js`](../zip-adapter-zip-js). They read the same
archives the same way; choose the one whose library your project already
has. All but the one for unzipit also write.
