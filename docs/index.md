---
layout: home

hero:
  name: kml-ts
  text: Typed KML for TypeScript
  tagline: Types generated from the KML schemas, and a parser and builder that reads each document as the version it is.
  image:
    src: /logo.svg
    alt: A smiling map pin with angle brackets for eyes, balancing on a small planet
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: KML versions
      link: /guide/versions
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/kml-ts

features:
  - title: Parse and build
    details: parseKml reads a document as KML 2.2 with the gx extension or as KML 2.3, and tells you which. buildKml writes it back.
    link: /packages/parser
    linkText: "@kml-ts/parser"
  - title: KMZ too
    details: Give parseKml the bytes of a .kmz file and a zip adapter for fflate, JSZip, unzipit or zip.js, and get the parsed KML with the files beside it. buildKmz writes one.
    link: /guide/kmz
    linkText: KMZ archives
  - title: GeoJSON, both ways
    details: toGeoJson converts a parsed document to GeoJSON for web maps, with its styles as togeojson or simplestyle properties, or your own. fromGeoJson goes the other way.
    link: /packages/geojson
    linkText: "@kml-ts/geojson"
  - title: KML 2.3
    details: Types for every element of OGC KML 2.3, generated from the schema.
    link: /packages/kml23
    linkText: "@kml-ts/kml23"
  - title: KML 2.2 with gx
    details: Types for OGC KML 2.2 with the Google gx extension elements where KML allows them.
    link: /packages/kml22-gx
    linkText: "@kml-ts/kml22-gx"
---
