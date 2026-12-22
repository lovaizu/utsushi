// What Figma draws: for a read, the image of each layer whose look no value carries, as SVG, and the
// bytes of each picture that the file holds, by its image hash; and for a step, the image of each
// frame that it touches, as PNG.
import type { Answers, Drawn } from "../../../plugins/utsushi/protocol";

/** The part of Figma's Plugin API that a drawing reads. */
export type DrawFigma = Pick<PluginAPI, "getNodeByIdAsync" | "getImageByHash" | "base64Encode">;

async function svgOf(figma: DrawFigma, id: string): Promise<string | null> {
  const node = await figma.getNodeByIdAsync(id);
  if (node === null || !("exportAsync" in node)) return null;
  return node.exportAsync({ format: "SVG_STRING" });
}

async function pictureOf(figma: DrawFigma, hash: string): Promise<string | null> {
  const image = figma.getImageByHash(hash);
  return image === null ? null : figma.base64Encode(await image.getBytesAsync());
}

/**
 * Has Figma draw each layer of the ids `layers` as SVG, and gives the bytes of each picture of the
 * image hashes `pictures` in Base64, each in the order asked, and each null where the file holds no
 * such layer or picture any longer.
 */
export async function drawnOf(
  figma: DrawFigma,
  layers: string[],
  pictures: string[],
): Promise<Drawn> {
  return {
    layers: await Promise.all(layers.map(async (id) => ({ id, svg: await svgOf(figma, id) }))),
    pictures: await Promise.all(
      pictures.map(async (hash) => ({ hash, data: await pictureOf(figma, hash) })),
    ),
  };
}

async function pngOf(figma: DrawFigma, id: string): Promise<string | null> {
  const node = await figma.getNodeByIdAsync(id);
  if (node === null || !("exportAsync" in node)) return null;
  return figma.base64Encode(await node.exportAsync({ format: "PNG" }));
}

/**
 * Has Figma draw each layer of the ids `layers` as PNG at its own size, and gives each in Base64, in
 * the order asked, each null where the file holds no such layer any longer.
 */
export async function looksOf(
  figma: DrawFigma,
  layers: string[],
): Promise<Extract<Answers["look"], { layers: unknown }>> {
  return {
    layers: await Promise.all(layers.map(async (id) => ({ id, png: await pngOf(figma, id) }))),
  };
}
