/**
 * Changes made to a schema before types are generated from it, where the
 * schema is narrower than its publisher's documentation and real files.
 */

/** One replacement in the text of a schema. */
interface Amendment {
  /** What is replaced. It has to be in the schema exactly once. */
  readonly find: string;
  readonly replacement: string;
}

const SEA_FLOOR_MODES = `<enumeration value="clampToSeaFloor"/>
      <enumeration value="relativeToSeaFloor"/>`;

/** The amendments of each schema, by its URL. */
const AMENDMENTS: Readonly<Record<string, readonly Amendment[]>> = {
  // <gx:fovy> gets a group of its own. In that of <gx:horizFov> it would change
  // the types: a group with two members is one property, named after the group.
  "http://schemas.opengis.net/kml/2.2.0/ogckml22.xsd": [
    {
      find: `<element name="AbstractViewSimpleExtensionGroup"`,
      replacement: `<element name="AbstractViewFovyGroup" abstract="true" type="anySimpleType"/>
  <element name="AbstractViewSimpleExtensionGroup"`,
    },
    {
      find: `<element ref="kml:AbstractViewSimpleExtensionGroup"`,
      replacement: `<element ref="kml:AbstractViewFovyGroup" minOccurs="0">
            <annotation>
              <documentation>The field of view, in degrees. Google Earth on the web writes it. Google does not document it: from its name it is the vertical one, where gx:horizFov is the horizontal one.</documentation>
            </annotation>
          </element>
          <element ref="kml:AbstractViewSimpleExtensionGroup"`,
    },
  ],
  "https://developers.google.com/kml/schema/kml22gx.xsd": [
    {
      // Google Earth on the web writes <gx:fovy> in <LookAt> and <Camera>.
      find: `<element name="horizFov" type="kml:anglepos180Type"`,
      replacement: `<element name="fovy" type="kml:anglepos180Type"
    substitutionGroup="kml:AbstractViewFovyGroup"/>
  <element name="horizFov" type="kml:anglepos180Type"`,
    },
    {
      // The KML reference says that gx:altitudeMode "accepts the following
      // values in addition to the standard altitudeMode values":
      // https://developers.google.com/kml/documentation/kmlreference#gxaltitudemode
      find: SEA_FLOOR_MODES,
      replacement: `${SEA_FLOOR_MODES}
      <enumeration value="clampToGround"/>
      <enumeration value="relativeToGround"/>
      <enumeration value="absolute"/>`,
    },
  ],
};

/** The text `schema` of the schema at the URL `location`, with its amendments. */
export function amendedSchema(location: string, schema: string): string {
  return (AMENDMENTS[location] ?? []).reduce((text, { find, replacement }) => {
    const found = text.split(find).length - 1;
    if (found !== 1) {
      throw new Error(`${location}: expected exactly one of what is amended, found ${found}`);
    }
    return text.replace(find, () => replacement);
  }, schema);
}
