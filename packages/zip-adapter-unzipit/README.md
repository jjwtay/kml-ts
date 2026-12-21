# @kml-ts/zip-adapter-unzipit

A zip adapter for [`@kml-ts/parser`](../parser) backed by [unzipit](https://github.com/greggman/unzipit), to read
KMZ archives.

```sh
npm install @kml-ts/parser @kml-ts/zip-adapter-unzipit @xmlez/adapter-fast-xml-parser
```

`unzipit` is installed with it.

```ts
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { parseKml } from "@kml-ts/parser";
import { unzipitAdapter } from "@kml-ts/zip-adapter-unzipit";

const kmz = await parseKml(bytes, fastXmlParserAdapter, { zip: unzipitAdapter });

kmz.document; // the main KML file, parsed
kmz.files; // the other files of the archive
kmz.file("files/icon.png"); // one of them, by the link written in the KML
```

`bytes` is the archive as a `Uint8Array` or an `ArrayBuffer`. See
[Parsing a KMZ](../parser#parsing-a-kmz) for what comes back.

unzipit only reads archives, and uncompresses a file when its bytes are asked for. Its `setOptions` chooses whether it uses web workers.

The other zip adapters are [`@kml-ts/zip-adapter-fflate`](../zip-adapter-fflate),
[`@kml-ts/zip-adapter-jszip`](../zip-adapter-jszip),
[`@kml-ts/zip-adapter-unzipit`](../zip-adapter-unzipit) and
[`@kml-ts/zip-adapter-zip-js`](../zip-adapter-zip-js). They read the same
archives the same way; choose the one whose library your project already has.

unzipit only reads archives, so this adapter has no `write` and cannot be
used with `buildKmz`. The other three can.
