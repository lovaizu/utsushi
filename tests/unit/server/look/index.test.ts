// The unit tests of whether a frame looks the same in two images that Figma drew of it.
import { expect, test } from "bun:test";
import { isSameLook, WrongImage } from "../../../../plugins/utsushi/server/look";
import { pngOf } from "./png";

const PIXELS = [
  [10, 200, 30, 255, 40, 50, 60, 128],
  [250, 5, 90, 255, 20, 210, 100, 0],
];

test("Given two PNGs of the same pixels, each row filtered otherwise, when the look check compares them, then it finds them the same", () => {
  const before = pngOf({ width: 2, height: 2, pixels: PIXELS });
  const after = pngOf({ width: 2, height: 2, pixels: PIXELS, filters: [1, 4] });

  expect(isSameLook(before, after)).toBe(true);
});

test("Given two PNGs whose one channel of one pixel differs by 1, when the look check compares them, then it finds them different", () => {
  const before = pngOf({ width: 2, height: 2, pixels: PIXELS });
  const after = pngOf({
    width: 2,
    height: 2,
    pixels: [PIXELS[0]!, [250, 5, 90, 255, 20, 210, 101, 0]],
  });

  expect(isSameLook(before, after)).toBe(false);
});

test("Given two PNGs of the same bytes of pixels at other sizes, when the look check compares them, then it finds them different", () => {
  const before = pngOf({ width: 2, height: 1, pixels: [PIXELS[0]!] });
  const after = pngOf({
    width: 1,
    height: 2,
    pixels: [PIXELS[0]!.slice(0, 4), PIXELS[0]!.slice(4)],
  });

  expect(isSameLook(before, after)).toBe(false);
});

test("Given an image that isn't a PNG, when the look check compares it, then it refuses, naming the form it reads", () => {
  const png = pngOf({ width: 2, height: 2, pixels: PIXELS });

  expect(() => isSameLook(png, new Uint8Array([1, 2, 3]))).toThrow(WrongImage);
});
