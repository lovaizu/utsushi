// The layout of a PNG file, as Figma exports a frame: which bytes hold its size and its pixels.
import { inflateSync } from "node:zlib";

/** The pixels of an image, row by row from the top, each as its red, green, blue, and alpha bytes. */
export type Pixels = { width: number; height: number; rgba: Uint8Array };

/** Bytes that aren't a PNG of the form that pixelsOf() reads, named with the form that it reads. */
export class WrongImage extends Error {}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// The bytes of each pixel of a color type with 8 bits a channel: RGB and RGBA.
const BYTES_OF_COLOR_TYPE: Record<number, number> = { 2: 3, 6: 4 };

const FORM = "a PNG of 8 bits a channel, of RGB or RGBA, not interlaced, as Figma exports a frame";

type Header = { width: number; height: number; bytes: number };

function headerOf(data: Uint8Array): Header {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const [depth, colorType, , , interlace] = data.subarray(8, 13);
  const bytes = BYTES_OF_COLOR_TYPE[colorType!];
  if (depth !== 8 || bytes === undefined || interlace !== 0) {
    throw new WrongImage(`the image must be ${FORM}`);
  }
  return { width: view.getUint32(0), height: view.getUint32(4), bytes };
}

// The header and the compressed pixels of the chunks of `png`, after its signature.
function chunksOf(png: Uint8Array): { header: Header; compressed: Uint8Array[] } {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let header: Header | undefined;
  const compressed: Uint8Array[] = [];
  // Each chunk holds its length, its type, its data, and a check of 4 bytes.
  for (let at = SIGNATURE.length; at + 8 <= png.length;) {
    const length = view.getUint32(at);
    const type = new TextDecoder().decode(png.subarray(at + 4, at + 8));
    const data = png.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") header = headerOf(data);
    if (type === "IDAT") compressed.push(data);
    at += 12 + length;
  }
  if (header === undefined) throw new WrongImage(`the image holds no header; it must be ${FORM}`);
  return { header, compressed };
}

function paeth(left: number, up: number, upLeft: number): number {
  const guess = left + up - upLeft;
  const toLeft = Math.abs(guess - left);
  const toUp = Math.abs(guess - up);
  const toUpLeft = Math.abs(guess - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
}

// The byte that the filter `filter` predicts from the byte to the left, above, and above it to the
// left, as the PNG specification gives each filter.
function predicted(filter: number, left: number, up: number, upLeft: number): number {
  if (filter === 0) return 0;
  if (filter === 1) return left;
  if (filter === 2) return up;
  if (filter === 3) return (left + up) >> 1;
  if (filter === 4) return paeth(left, up, upLeft);
  throw new WrongImage(`a row of the image names the filter ${filter}; a PNG names 0 to 4`);
}

// Undoes the filter of the row `y` of `raw` into `rows`, where the rows above it are undone.
function unfilterRow(raw: Uint8Array, rows: Uint8Array, y: number, { width, bytes }: Header): void {
  const stride = width * bytes;
  const filter = raw[y * (stride + 1)]!;
  for (let x = 0; x < stride; x++) {
    const at = y * stride + x;
    const left = x >= bytes ? rows[at - bytes]! : 0;
    const up = y > 0 ? rows[at - stride]! : 0;
    const upLeft = x >= bytes && y > 0 ? rows[at - stride - bytes]! : 0;
    rows[at] = (raw[y * (stride + 1) + 1 + x]! + predicted(filter, left, up, upLeft)) & 0xff;
  }
}

// The rows of `raw`, each after its filter's byte, with each filter undone.
function unfiltered(raw: Uint8Array, header: Header): Uint8Array {
  const stride = header.width * header.bytes;
  if (raw.length !== header.height * (stride + 1)) {
    throw new WrongImage(`the image's pixels don't fill its size; it must be ${FORM}`);
  }
  const rows = new Uint8Array(header.height * stride);
  for (let y = 0; y < header.height; y++) unfilterRow(raw, rows, y, header);
  return rows;
}

// The pixels of rows of `bytes` bytes a pixel as RGBA, an RGB pixel taking an alpha of 255.
function rgbaOf(rows: Uint8Array, bytes: number): Uint8Array {
  if (bytes === 4) return rows;
  const rgba = new Uint8Array((rows.length / 3) * 4);
  for (let pixel = 0; pixel < rows.length / 3; pixel++) {
    rgba.set(rows.subarray(pixel * 3, pixel * 3 + 3), pixel * 4);
    rgba[pixel * 4 + 3] = 255;
  }
  return rgba;
}

/**
 * Gives the pixels of the PNG `png`. Throws WrongImage, naming the form that it reads, where `png`
 * isn't a PNG of 8 bits a channel, of RGB or RGBA, not interlaced, or where its pixels don't
 * inflate or don't fill its size.
 */
export function pixelsOf(png: Uint8Array): Pixels {
  if (!SIGNATURE.every((byte, at) => png[at] === byte)) {
    throw new WrongImage(`the image isn't a PNG; it must be ${FORM}`);
  }
  const { header, compressed } = chunksOf(png);
  let raw: Uint8Array;
  try {
    raw = inflateSync(Buffer.concat(compressed));
  } catch (error) {
    /* istanbul ignore if -- inflateSync() throws zlib's errors alone, which carry a code */
    if (typeof (error as { code?: unknown }).code !== "string") throw error;
    throw new WrongImage(`the image's pixels don't inflate; it must be ${FORM}`);
  }
  return {
    width: header.width,
    height: header.height,
    rgba: rgbaOf(unfiltered(raw, header), header.bytes),
  };
}
