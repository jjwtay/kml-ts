---
"@kml-ts/geojson": minor
---

`toGeoJson` keeps the folders of a feature and, with an option, network links.

**The output has a new property.** A feature in a `<Folder>` now has the names of its folders in `folders`, from the outermost, such as `["Trip", "Day 1"]`. It wins over data in `<ExtendedData>` with the same name. With `{ folders: false }` the output is as before, and `{ folders: "path" }` gives the property another name.

With `{ networkLinks: true }` there is a feature for each `<NetworkLink>`, with the geometry `null`, `"@geometry-type": "networklink"` and the link in `href`.

With a `fetcher` too, the features of the linked files are in the result, and `toGeoJson` returns a promise. The fetcher gets an address and returns what `parseKml` gives. `baseUrl` resolves relative links, and `maxLinkDepth` says how far links in linked files are followed. Nothing is fetched without a fetcher.

`fromGeoJson` makes folders and network links of these again. A property `folders` that is a list of texts was kept as data before; `{ folders: false }` does that still.
