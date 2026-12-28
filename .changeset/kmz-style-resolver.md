---
"@kml-ts/parser": minor
---

`kmzStyleResolver` gives the style that a feature of a KMZ is drawn with, also when it is in another KML file of the archive, such as for the `styleUrl` `styles.kml#road`. The links to icons in such a style are given as they start from the main file, so `kmz.file` finds them. `styleResolver` lists such links in `missing`, as before.
