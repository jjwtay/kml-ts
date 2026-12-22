import { describe, expect, expectTypeOf, it } from "vitest";

import { ColorError, parseColor, type RgbaColor } from "../src/index.js";

describe("parseColor", () => {
  it("reads alpha, blue, green and red, in the order KML has them", () => {
    expect(parseColor("ff112233")).toEqual({ red: 0x33, green: 0x22, blue: 0x11, alpha: 1 });
  });

  it("gives alpha from 0 to 1, as CSS has it", () => {
    expect(parseColor("00ffffff").alpha).toBe(0);
    expect(parseColor("7fff0000")).toEqual({ red: 0, green: 0, blue: 255, alpha: 127 / 255 });
  });

  it("reads capitals, and white space around the color", () => {
    expect(parseColor("\n\t7FFF00Ff\n")).toEqual(parseColor("7fff00ff"));
  });

  it.each(["", "ff0000", "#ff0000ff", "ff0000zz", "ff0000ff00", "red"])("throws for %j", (text) => {
    expect(() => parseColor(text)).toThrow(ColorError);
    expect(() => parseColor(text)).toThrow(`"${text}"`);
  });

  it("is typed", () => {
    expectTypeOf(parseColor).returns.toEqualTypeOf<RgbaColor>();
  });
});
