// Whether a frame looks the same in two images that Figma drew of it: only where every pixel is the
// same, as Figma draws the same frame with the same pixels on every run.
import { pixelsOf } from "./png";

export { WrongImage } from "./png";

/**
 * Gives whether the PNGs `before` and `after` show the same look: the same size, and every pixel of
 * the same red, green, blue, and alpha, whatever else of the files differs. Throws png.ts's
 * WrongImage, naming the form that it reads, where either isn't a PNG of that form.
 */
export function isSameLook(before: Uint8Array, after: Uint8Array): boolean {
  const was = pixelsOf(before);
  const is = pixelsOf(after);
  return (
    was.width === is.width && was.height === is.height && Buffer.from(was.rgba).equals(is.rgba)
  );
}
