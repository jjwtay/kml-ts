# KMZ files made for these tests

| File                 | What it has                                                                   |
| -------------------- | ----------------------------------------------------------------------------- |
| `placemark-icon.kmz` | `doc.kml` (KML 2.2, compressed), a folder entry `files/` and `files/icon.png` |

`placemark-icon.kmz` was written with Python's `zipfile` module, so that it is
not made by any of the libraries the adapters use. Its `doc.kml` is a document
with one placemark whose icon is `files/icon.png`, a red PNG of 2 by 2 pixels.
