# KMZ files from libkml

Test data of [libkml](https://github.com/libkml/libkml), copied unmodified
from `testdata/kmz/` at commit `916a801ed3143ab82c07ec108bad271aa441da16`.
They are archives made by other zip tools than the ones tested here.

Copyright 2010, Google Inc. Redistributed under the terms in
[`LICENSE`](LICENSE), which is libkml's.

| File                           | What it has                                                     |
| ------------------------------ | --------------------------------------------------------------- |
| `doc.kmz`                      | `a.kml` and then `doc.kml`: the main file is the first one      |
| `multikml-doc.kmz`             | Four KML files in folders; the first is `z/c.kml`               |
| `nokml.kmz`                    | Folders and text files, and no KML file                         |
| `screenoverlay-continents.kmz` | `doc.kml` with four PNG images it refers to                     |
| `radar-animation.kmz`          | `doc.kml` that links to the first of eight KML files in folders |

`google-samples.kmz` is not an archive of libkml. It was packed for these tests
with Python's `zipfile` module, and its `doc.kml` is libkml's unmodified
`testdata/kml/kmlsamples.kml`: Google's KML samples, with the Google Campus and
the Pentagon. Google publishes them only as a KML file.
