# KML files from libkml

Test data of [libkml](https://github.com/libkml/libkml), copied unmodified
from `testdata/` at commit `916a801ed3143ab82c07ec108bad271aa441da16`, under
the same paths. They are KML written by others, and written the way real
files are: booleans as `1` and `0`, comments, whitespace, elements out of
schema order.

Copyright 2010, Google Inc. Redistributed under the terms in
[`LICENSE`](LICENSE), which is libkml's.

| File                           | What it has                                            |
| ------------------------------ | ------------------------------------------------------ |
| `kml/kmlsamples.kml`           | Google's KML samples: a bit of nearly everything       |
| `kml/model-macky.kml`          | A 3D `Model` with its resource map                     |
| `kml/photooverlay-zermatt.kml` | A `PhotoOverlay` with view volume and image pyramid    |
| `kml/schemadata.kml`           | A `Schema` and the `SchemaData` that uses it           |
| `kml/all-altitudemodes.kml`    | Every element that takes an `altitudeMode`             |
| `gx/all-gx.kml`                | Every `gx` element and enumeration value at least once |
| `balloon/all-balloons.kml`     | Balloon styles and entity replacement in descriptions  |
| `style/allstyles.kml`          | Every kind of sub-style in one `Style`                 |
| `links/alllinks.kml`           | Every element that links to another resource           |
| `xal/gaddr.kml`                | An xAL `AddressDetails` as a geocoder returns it       |
