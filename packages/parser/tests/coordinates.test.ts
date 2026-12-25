import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  CoordinatesError,
  formatCoord,
  formatCoordinates,
  parseCoord,
  parseCoordinates,
  parseKml,
  type Position,
} from "../src/index.js";
import {
  SLOPPY_THIRD_PARTY_FILES,
  THIRD_PARTY_FILES,
  thirdPartyFile,
} from "./fixtures/third-party-files.js";

/** Every value of the properties called `name` in `value`, however deep. */
function valuesOf(value: unknown, name: string): unknown[] {
  if (typeof value !== "object" || value === null) {
    return [];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    key === name ? [child] : valuesOf(child, name),
  );
}

function isStrings(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

describe("parseCoordinates", () => {
  it("gives the numbers of each position, with the altitude where there is one", () => {
    expect(parseCoordinates(["-122.08,37.42,10.5", "1,2"])).toEqual([
      [-122.08, 37.42, 10.5],
      [1, 2],
    ]);
  });

  it("reads every way to write a number", () => {
    expect(parseCoordinates(["+1.,-.5,2.239e-006", "0,-0.0,1E3"])).toEqual([
      [1, -0.5, 0.000002239],
      [0, -0, 1000],
    ]);
  });

  it.each([
    [["1,", "2"], [[1, 2]]],
    [["1", ",2"], [[1, 2]]],
    [["1", ",", "2", ",", "3"], [[1, 2, 3]]],
    [
      ["1,", "2,", "3", "4,", "5,", "6"],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
  ])("reads %j, which has spaces beside its commas", (coordinates, positions) => {
    expect(parseCoordinates(coordinates)).toEqual(positions);
  });

  it("leaves out a fourth number", () => {
    expect(parseCoordinates(["1,2,3,20", "4,5,6,21", "7,8"])).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8],
    ]);
  });

  it.each([
    [["1,2,3,"], [[1, 2, 3]]],
    [["1,2,"], [[1, 2]]],
    [
      ["1,2,3,", "4,5,6,"],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
    [
      ["1,2,3", ",", "4,5,6"],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
    [
      ["1,2,", "3,4,5,"],
      [
        [1, 2],
        [3, 4, 5],
      ],
    ],
    [
      ["1,", "2,", "3", "4,5,6,"],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
    [
      ["1,2,3,20,", "4,5,6,21,"],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
  ])("reads %j, which has a comma after a position", (coordinates, positions) => {
    expect(parseCoordinates(coordinates)).toEqual(positions);
  });

  it("reads many positions with a comma after each", () => {
    const coordinates = Array.from({ length: 100_000 }, (_, i) => `${i % 180},2,3,`);
    expect(parseCoordinates(coordinates)).toHaveLength(100_000);
  });

  it("reads usual and unusual positions in one list", () => {
    expect(parseCoordinates(["1,2,3", "4,", "5"])).toEqual([
      [1, 2, 3],
      [4, 5],
    ]);
    expect(parseCoordinates(["1,2", ",3", "4,5,6,7"])).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    expect(parseCoordinates(["", " 1,2\n3,4 ", "5,6"])).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
  });

  it("finds a mistake after very many digits without delay", () => {
    const digits = "1".repeat(200_000);
    expect(() => parseCoordinates([`${digits}x,2`])).toThrow(CoordinatesError);
    expect(() => parseCoord(`${digits}x 2`)).toThrow(CoordinatesError);
  });

  it("gives no positions for no coordinates", () => {
    expect(parseCoordinates([])).toEqual([]);
    expect(parseCoordinates(undefined)).toEqual([]);
  });

  it.each([
    [["1,2", "3"], "3"],
    [["1,2,3,4,5"], "1,2,3,4,5"],
    [["1,2,0,4,5,0"], "1,2,0,4,5,0"],
    [["1,2,3,,"], "1,2,3,,"],
    [["1,"], "1,"],
    [[",1,2,3"], ",1,2,3"],
    [["1,2,3,north"], "1,2,3,north"],
    [["1,2,", "3,4"], "1,2,3,4"],
    [["1,", "2,", "3,", "4"], "1,2,3,4"],
    [["1,,3"], "1,,3"],
    [["1,2,", "4,5,"], "1,2,4,5,"],
    [["1,2,3,", "20"], "1,2,3,20"],
    [["1,2,3,", "20,", "4,5,6,", "21"], "1,2,3,20,4,5,6,21"],
    [["1,", "2,", "3,", "4,", "5,", "6"], "1,2,3,4,5,6"],
    [["1,2,3,", "4,north,6,"], "1,2,3,4,north,6,"],
    [["1,north"], "1,north"],
    [["NaN,2"], "NaN,2"],
    [["0x10,2"], "0x10,2"],
    [["1,Infinity"], "1,Infinity"],
    [["1,1e999"], "1,1e999"],
    [[`1,${"9".repeat(400)}`], `1,${"9".repeat(400)}`],
    [["1,2,3,1e999"], "1,2,3,1e999"],
    [["1,2,3", "4,north", "5,6"], "4,north"],
  ])("throws for %j, naming the position", (coordinates, position) => {
    expect(() => parseCoordinates(coordinates)).toThrow(CoordinatesError);
    expect(() => parseCoordinates(coordinates)).toThrow(`"${position}"`);
  });

  it("reads the coordinates of a parsed document", () => {
    const xml = `<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><LineString>
      <coordinates>
        1, 2, 3
        4,5,6
      </coordinates></LineString></Placemark></kml>`;
    const found = valuesOf(parseKml(xml, adapter), "coordinates").filter(isStrings);
    expect(found.map((coordinates) => parseCoordinates(coordinates))).toEqual([
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ]);
  });

  it("is typed as positions of two or three numbers", () => {
    expectTypeOf(parseCoordinates).returns.toEqualTypeOf<Position[]>();
    expectTypeOf<Position>().toEqualTypeOf<
      | readonly [longitude: number, latitude: number]
      | readonly [longitude: number, latitude: number, altitude: number]
    >();
  });
});

describe("parseCoord", () => {
  it("gives the numbers of one position of a track, which has spaces between them", () => {
    expect(parseCoord("-122.207881 37.371915 156.000000")).toEqual([-122.207881, 37.371915, 156]);
    expect(parseCoord("\n  1\t2 ")).toEqual([1, 2]);
  });

  it("gives undefined for an empty one, which means that the position is not known", () => {
    expect(parseCoord("")).toBeUndefined();
    expect(parseCoord(" \n ")).toBeUndefined();
    expectTypeOf(parseCoord).returns.toEqualTypeOf<Position | undefined>();
  });

  it("leaves out a fourth number", () => {
    expect(parseCoord("1 2 3 20")).toEqual([1, 2, 3]);
  });

  it.each(["1", "1 2 3 4 5", "1 2 3 north", "1,2,3", "1 north"])(
    "throws for %j, naming it",
    (coord) => {
      expect(() => parseCoord(coord)).toThrow(CoordinatesError);
      expect(() => parseCoord(coord)).toThrow(`"${coord}"`);
    },
  );
});

const REAL_FILES = [...THIRD_PARTY_FILES, ...SLOPPY_THIRD_PARTY_FILES.map(([path]) => path)];

describe.each(REAL_FILES)("the coordinates of %s", (path) => {
  const document = parseKml(thirdPartyFile(path), adapter);

  it("are all read, on the globe", () => {
    const positions = [
      ...valuesOf(document, "coordinates")
        .filter(isStrings)
        .flatMap((coordinates) => parseCoordinates(coordinates)),
      ...valuesOf(document, "coord")
        .filter(isStrings)
        .flatMap((coords) => coords.map((coord) => parseCoord(coord)))
        .filter((position) => position !== undefined),
    ];
    const outside = positions.filter(
      ([longitude, latitude]) => Math.abs(longitude) > 180 || Math.abs(latitude) > 90,
    );
    expect(outside).toEqual([]);
  });
});

it("reads the coordinates of all-balloons.kml, which have a space after the comma", () => {
  const document = parseKml(thirdPartyFile("libkml/balloon/all-balloons.kml"), adapter);
  const found = valuesOf(document, "coordinates").filter(isStrings);
  expect(found.flatMap((coordinates) => parseCoordinates(coordinates))).toContainEqual([
    -123.115786, 49.283323,
  ]);
});

describe("formatCoordinates and formatCoord", () => {
  const positions: Position[] = [
    [-122.08, 37.42, 10.5],
    [1, 2],
  ];

  it("write what parseCoordinates and parseCoord read", () => {
    expect(formatCoordinates(positions)).toEqual(["-122.08,37.42,10.5", "1,2"]);
    expect(positions.map(formatCoord)).toEqual(["-122.08 37.42 10.5", "1 2"]);
    expect(formatCoordinates([])).toEqual([]);
    expect(formatCoord(undefined)).toBe("");
  });

  it("keep numbers of any size exactly", () => {
    const extremes: Position[] = [[0.1 + 0.2, 1e-7, 1e21]];
    expect(parseCoordinates(formatCoordinates(extremes))).toEqual(extremes);
  });

  it("throw for a number that KML cannot have", () => {
    expect(() => formatCoordinates([[1, Number.NaN]])).toThrow(CoordinatesError);
    expect(() => formatCoord([Number.POSITIVE_INFINITY, 1])).toThrow(CoordinatesError);
  });
});
