---
"@kml-ts/parser": minor
---

`styleResolver` also finds a style with the id of a `styleUrl` outside a `<Document>`, such as in a `<Folder>`, when no `<Document>` has one. Real files have shared styles there. Such links were listed in `missing` before.
