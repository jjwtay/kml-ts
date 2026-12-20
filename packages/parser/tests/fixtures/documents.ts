/** KML documents shared by the tests. */

/** KML 2.2 with a `gx:Tour`, as Google Earth writes it: no `version` attribute. */
export const KML_22_GX = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
  <Document>
    <name>Trip</name>
    <Placemark>
      <name>Home</name>
      <Point><coordinates>-122.08,37.42,0</coordinates></Point>
    </Placemark>
    <gx:Tour><name>Fly</name></gx:Tour>
  </Document>
</kml>`;

/** KML 2.2 using gx elements that have a KML element of the same name. */
export const KML_22_GX_NAMESAKES = `<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
  <Placemark>
    <LookAt>
      <gx:TimeSpan><begin>2020</begin></gx:TimeSpan>
      <gx:altitudeMode>clampToSeaFloor</gx:altitudeMode>
    </LookAt>
    <TimeStamp><when>2021</when></TimeStamp>
    <Point><altitudeMode>absolute</altitudeMode><coordinates>1,2,3</coordinates></Point>
  </Placemark>
</kml>`;

/** KML 2.3 with a `Track`, which only 2.3 has in the KML namespace. */
export const KML_23 = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" version="2.3">
  <Placemark>
    <name>Run</name>
    <Track>
      <when>2020-01-01T00:00:00Z</when>
      <coord>-122.08 37.42 0</coord>
    </Track>
  </Placemark>
</kml>`;

/** A `<kml>` element with the attributes given, and nothing in it. */
export function emptyKml(attributes: string): string {
  return `<kml xmlns="http://www.opengis.net/kml/2.2" ${attributes}/>`;
}
