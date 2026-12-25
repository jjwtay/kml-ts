# @kml-ts/zip-adapter-testing

The tests every zip adapter of `@kml-ts` must pass. Private: it is used by the
tests of the `@kml-ts/zip-adapter-*` packages and is not published.

```ts
import { describeZipAdapter } from "@kml-ts/zip-adapter-testing";

import { myZipAdapter } from "../src/index.js";

describeZipAdapter("myZipAdapter", myZipAdapter);
```

`describeZipAdapter` declares a Vitest suite that checks the adapter against:

- an archive built for the purpose: stored and compressed files, an empty
  file, a folder entry, a name outside ASCII, and bytes that sit in the
  middle of a larger buffer;
- data that is not a zip archive;
- for an adapter that writes, `describeZipWriter("myZipAdapter", myZipAdapter)`:
  archives it writes are read back by itself and by another library, and a
  KMZ goes through `parseKml`, `buildKmz` and `parseKml` again unchanged;
- for an adapter whose files have `stream`, `describeZipStreams("myZipAdapter", myZipAdapter)`:
  the chunks are the content of the file, reading can be stopped, and a limit, damaged
  data and sizes written after the files are handled;
- KMZ files of libkml in [`fixtures/libkml`](fixtures/libkml), made by other
  zip tools, read on their own and through `parseKml` of `@kml-ts/parser`.

`describeRealKmzFiles("myZipAdapter", myZipAdapter)` reads nine KMZ files made by
others, such as Google's Jimmy Buffett tour and its KML samples. It checks that
every file is unzipped exactly, that each link in the KML finds its asset, that
the assets map to data URLs and back, and that the KML and the whole KMZ survive
round trips. It tests the parser more than the adapter, so only
`@kml-ts/zip-adapter-fflate` calls it.

Three of the files are Google's, without terms that allow a copy here. They are
downloaded by the first run, checked against a pinned SHA-256 and kept in
`node_modules/.cache/kml-ts-fixtures/`. The others are in [`fixtures/`](fixtures),
each with the licence of its source.
