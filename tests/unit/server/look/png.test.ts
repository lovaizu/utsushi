// The unit tests of the layout of a PNG file, on PNGs of the tests' own pixels.
import { expect, test } from "bun:test";
import { deflateSync } from "node:zlib";
import { pixelsOf, WrongImage } from "../../../../plugins/utsushi/server/look/png";
import { pngOf, pngWith, rowsOf } from "./png";

const FORM = "a PNG of 8 bits a channel, of RGB or RGBA, not interlaced, as Figma exports a frame";

// Two rows of two RGBA pixels each, whose bytes make each filter's prediction take every way.
const PIXELS = [
  [10, 200, 30, 255, 40, 50, 60, 128],
  [250, 5, 90, 255, 20, 210, 100, 0],
];

const RGBA = new Uint8Array(PIXELS.flat());

test("Given an RGBA PNG of rows with no filter, when the look check reads it, then it gives its size and its pixels", () => {
  expect(pixelsOf(pngOf({ width: 2, height: 2, pixels: PIXELS }))).toEqual({
    width: 2,
    height: 2,
    rgba: RGBA,
  });
});

test.each([
  ["Sub", 1],
  ["Up", 2],
  ["Average", 3],
  ["Paeth", 4],
])(
  "Given an RGBA PNG of rows of the filter %s, when the look check reads it, then it gives the pixels as with no filter",
  (_, filter) => {
    const png = pngOf({ width: 2, height: 2, pixels: PIXELS, filters: [filter, filter] });

    expect(pixelsOf(png).rgba).toEqual(RGBA);
  },
);

test("Given an RGBA PNG whose Paeth filter predicts from the byte to the left, above, and above it to the left, when the look check reads it, then it gives the pixels as with no filter", () => {
  // One channel a pixel would do, but RGBA takes four: each column holds the same byte in each
  // channel, so that the three ways show in one image.
  const columns = [
    [0, 0, 0, 0],
    [100, 90, 80, 70],
    [100, 10, 95, 0],
  ];
  const pixels = columns[0]!.map((_, y) => columns.flatMap((column) => Array(4).fill(column[y])));
  const png = pngOf({ width: 3, height: 4, pixels, filters: [4, 4, 4, 4] });

  expect(pixelsOf(png).rgba).toEqual(new Uint8Array(pixels.flat()));
});

test("Given an RGB PNG, when the look check reads it, then it gives each pixel with an alpha of 255", () => {
  const png = pngOf({ width: 2, height: 1, pixels: [[1, 2, 3, 4, 5, 6]], colorType: 2 });

  expect(pixelsOf(png)).toEqual({
    width: 2,
    height: 1,
    rgba: new Uint8Array([1, 2, 3, 255, 4, 5, 6, 255]),
  });
});

test("Given a PNG whose pixels lie in two IDAT chunks, when the look check reads it, then it gives the pixels as from one", () => {
  const image = { width: 2, height: 2, pixels: PIXELS };
  const compressed = deflateSync(rowsOf(image));

  expect(
    pixelsOf(pngWith(image, [compressed.subarray(0, 5), compressed.subarray(5)])).rgba,
  ).toEqual(RGBA);
});

test("Given bytes that aren't a PNG, when the look check reads them, then it refuses, naming the form it reads", () => {
  expect(() => pixelsOf(new TextEncoder().encode("<svg></svg>"))).toThrow(
    new WrongImage(`the image isn't a PNG; it must be ${FORM}`),
  );
});

test.each([
  ["of 16 bits a channel", { depth: 16 }],
  ["of a palette", { colorType: 3 }],
  ["interlaced", { interlace: 1 }],
])(
  "Given a PNG %s, when the look check reads it, then it refuses, naming the form it reads",
  (_, form) => {
    const png = pngOf({ width: 2, height: 2, pixels: PIXELS, ...form });

    expect(() => pixelsOf(png)).toThrow(new WrongImage(`the image must be ${FORM}`));
  },
);

test("Given a PNG with no header, when the look check reads it, then it refuses, naming the form it reads", () => {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  expect(() => pixelsOf(signature)).toThrow(
    new WrongImage(`the image holds no header; it must be ${FORM}`),
  );
});

test("Given a PNG whose row names the filter 5, when the look check reads it, then it refuses, naming the filters", () => {
  const png = pngOf({ width: 2, height: 2, pixels: PIXELS, filters: [0, 5] });

  expect(() => pixelsOf(png)).toThrow(
    new WrongImage("a row of the image names the filter 5; a PNG names 0 to 4"),
  );
});

test("Given a PNG whose pixels don't inflate, when the look check reads it, then it refuses, naming the form it reads", () => {
  const png = pngWith({ width: 2, height: 2, pixels: PIXELS }, [new Uint8Array([1, 2, 3, 4])]);

  expect(() => pixelsOf(png)).toThrow(
    new WrongImage(`the image's pixels don't inflate; it must be ${FORM}`),
  );
});

test("Given a PNG whose pixels don't fill its size, when the look check reads it, then it refuses, naming the form it reads", () => {
  const rows = deflateSync(rowsOf({ width: 2, height: 2, pixels: PIXELS }));

  expect(() => pixelsOf(pngWith({ width: 2, height: 3, pixels: PIXELS }, [rows]))).toThrow(
    new WrongImage(`the image's pixels don't fill its size; it must be ${FORM}`),
  );
});
