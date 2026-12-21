# @kml-ts/zip-adapter-zip-js

A zip adapter for [`@kml-ts/parser`](../parser) backed by [zip.js](https://gildas-lormeau.github.io/zip.js/), to read
and write KMZ archives.

```sh
npm install @kml-ts/parser @kml-ts/zip-adapter-zip-js @xmlez/adapter-fast-xml-parser
```

`@zip.js/zip.js` is installed with it.

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { buildKmz, parseKml } from "@kml-ts/parser";
import { zipJsAdapter } from "@kml-ts/zip-adapter-zip-js";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: zipJsAdapter });

kmz.document; // the main KML file, parsed
kmz.files; // the other files of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML

const again = await buildKmz(kmz, fastXmlParserAdapter, { zip: zipJsAdapter }); // Uint8Array
```

`bytes` is the archive as a `Uint8Array` or an `ArrayBuffer`. See
[Parsing a KMZ](../parser#parsing-a-kmz) for what comes back, and
[Building a KMZ](../parser#building-a-kmz) for what `buildKmz` takes.

zip.js is used as it is configured: call its `configure` to change how it uses web workers. A file is uncompressed when its bytes are asked for.

The other zip adapters are [`@kml-ts/zip-adapter-fflate`](../zip-adapter-fflate),
[`@kml-ts/zip-adapter-jszip`](../zip-adapter-jszip),
[`@kml-ts/zip-adapter-unzipit`](../zip-adapter-unzipit) and
[`@kml-ts/zip-adapter-zip-js`](../zip-adapter-zip-js). They read the same
archives the same way; choose the one whose library your project already
has. All but the one for unzipit also write.
