// PNG files as the look check's tests give them: pixels of a test's own, each row filtered as the
// case names, in the layout of the PNG specification.
import { deflateSync } from "node:zlib";

/**
 * What a PNG of a test holds: its size; its pixels, row by row, each of `bytes` bytes, 4 for RGBA
 * and 3 for RGB; the filter of each row, 0 where the case names none; and the header's bit depth,
 * color type, and interlace, which a case of a form that the look check refuses names.
 */
export type Image = {
  width: number;
  height: number;
  pixels: number[][];
  filters?: number[];
  depth?: number;
  colorType?: number;
  interlace?: number;
};

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, Bun.hash.crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function paeth(left: number, up: number, upLeft: number): number {
  const guess = left + up - upLeft;
  const [toLeft, toUp, toUpLeft] = [left, up, upLeft].map((each) => Math.abs(guess - each));
  if (toLeft! <= toUp! && toLeft! <= toUpLeft!) return left;
  return toUp! <= toUpLeft! ? up : upLeft;
}

// The byte that `filter` predicts, as the PNG specification gives it; 5 predicts as 0 does, for a
// case of a filter that the specification doesn't name.
function predicted(filter: number, left: number, up: number, upLeft: number): number {
  return [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter] ?? 0;
}

/** Gives the bytes of each row of `image`, each after its filter's byte, filtered. */
export function rowsOf(image: Image, bytes = 4): Uint8Array {
  const stride = image.width * bytes;
  const out = new Uint8Array(image.height * (stride + 1));
  image.pixels.forEach((row, y) => {
    const filter = image.filters?.[y] ?? 0;
    out[y * (stride + 1)] = filter;
    const above = image.pixels[y - 1];
    row.forEach((byte, x) => {
      const left = x >= bytes ? row[x - bytes]! : 0;
      const up = above?.[x] ?? 0;
      const upLeft = x >= bytes ? (above?.[x - bytes] ?? 0) : 0;
      out[y * (stride + 1) + 1 + x] = (byte - predicted(filter, left, up, upLeft)) & 0xff;
    });
  });
  return out;
}

/** Gives the PNG of the header and the chunks of filtered rows `idat`, each an IDAT of its own. */
export function pngWith(image: Image, idat: Uint8Array[]): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, image.width);
  view.setUint32(4, image.height);
  header.set([image.depth ?? 8, image.colorType ?? 6, 0, 0, image.interlace ?? 0], 8);
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const parts = [signature, chunk("IHDR", header), ...idat.map((data) => chunk("IDAT", data))];
  return Buffer.concat([...parts, chunk("IEND", new Uint8Array())]);
}

/** Gives the PNG of `image`, RGBA unless its color type is 2, RGB. */
export function pngOf(image: Image): Uint8Array {
  return pngWith(image, [deflateSync(rowsOf(image, image.colorType === 2 ? 3 : 4))]);
}

/** Gives the PNG of `image` in Base64, as the plugin main answers it. */
export function base64Of(image: Image): string {
  return Buffer.from(pngOf(image)).toString("base64");
}
