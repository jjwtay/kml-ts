import { describe, expect, expectTypeOf, it } from "vitest";

import { ColorError, formatColor, parseColor, type RgbaColor } from "../src/index.js";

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

describe("formatColor", () => {
  it("writes alpha, blue, green and red as two digits each", () => {
    expect(formatColor({ red: 0x33, green: 0x22, blue: 0x01, alpha: 1 })).toBe("ff012233");
    expect(formatColor({ red: 0, green: 0, blue: 255, alpha: 0.5 })).toBe("80ff0000");
  });

  it("gives back every alpha that parseColor read", () => {
    for (let alpha = 0; alpha < 256; alpha += 1) {
      const color = `${alpha.toString(16).padStart(2, "0")}a0b1c2`;
      expect(formatColor(parseColor(color))).toBe(color);
    }
  });

  it("rounds to the nearest value there is", () => {
    expect(formatColor({ red: 0.4, green: 254.6, blue: 0, alpha: 1 })).toBe("ff00ff00");
  });

  it.each([
    { red: 256, green: 0, blue: 0, alpha: 1 },
    { red: 0, green: -1, blue: 0, alpha: 1 },
    { red: 0, green: 0, blue: Number.NaN, alpha: 1 },
    { red: 0, green: 0, blue: 0, alpha: 1.1 },
  ])("throws for %j, which is out of range", (color) => {
    expect(() => formatColor(color)).toThrow(ColorError);
  });
});
