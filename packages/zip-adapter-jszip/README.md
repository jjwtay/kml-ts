# @kml-ts/zip-adapter-jszip

A zip adapter for [`@kml-ts/parser`](../parser) backed by [JSZip](https://stuk.github.io/jszip/), to read
and write KMZ archives.

```sh
npm install @kml-ts/parser @kml-ts/zip-adapter-jszip @xmlez/adapter-fast-xml-parser
```

`jszip` is installed with it.

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildKmz, parseKml } from "@kml-ts/parser";
import { jszipAdapter } from "@kml-ts/zip-adapter-jszip";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: jszipAdapter });

kmz.document; // the main KML file, parsed
kmz.files; // the other files of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML

const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: jszipAdapter }); // Uint8Array
```

`bytes` is the archive as a `Uint8Array` or an `ArrayBuffer`. See
[Parsing a KMZ](../parser#parsing-a-kmz) for what comes back, and
[Building a KMZ](../parser#building-a-kmz) for what `buildKmz` takes.

JSZip reads the whole table of contents when the archive is opened, and uncompresses a file when its bytes are asked for. It keeps files by name, so a file whose name is a whole number, such as `2024`, is listed and written before the others; the main KML file is not affected.

The other zip adapters are [`@kml-ts/zip-adapter-fflate`](../zip-adapter-fflate),
[`@kml-ts/zip-adapter-jszip`](../zip-adapter-jszip),
[`@kml-ts/zip-adapter-unzipit`](../zip-adapter-unzipit) and
[`@kml-ts/zip-adapter-zip-js`](../zip-adapter-zip-js). They read the same
archives the same way; choose the one whose library your project already
has. All but the one for unzipit also write.
