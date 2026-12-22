---
"@kml-ts/parser": patch
---

Building KML is faster: 10,000 placemarks with an `id` take about 15 to 20% less time than with 0.5.0. The KML that is written is the same.

`buildKml` and `buildKmz` write an attribute value that starts with `{type}` like any other. That text was left out before, and the element could get the prefix `kml:` and an `xmlns=""`.
