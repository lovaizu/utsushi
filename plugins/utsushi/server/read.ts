// The order of a read: the capture of the layers asked, then of the frames that show them at other
// widths, then the images that Figma draws, each asked of the plugin open in the file, and the read
// kept in the work folder with its images; and the refusal of a read that the file can't give.
import type { ReadAsk } from "../protocol";
import { capturedOf, drawnOf } from "./design/capture";
import { readOf, withFiles, type DesignRead } from "./design";
import type { Plugins } from "./plugins";
import { readFolderOf, writeIn } from "./work";

/** A read that the file can't give, named with what the designer or Claude Code does next. */
export class Unreadable extends Error {}

// The first bytes of each kind of picture that Figma keeps, by the extension of its file; a WebP
// file holds RIFF, four bytes of its size, then WEBP.
const PICTURES: Array<[string, number[], number]> = [
  [".png", [0x89, 0x50, 0x4e, 0x47], 0],
  [".jpg", [0xff, 0xd8, 0xff], 0],
  [".gif", [0x47, 0x49, 0x46, 0x38], 0],
  [".webp", [0x57, 0x45, 0x42, 0x50], 8],
];

// The extension of a picture's file by its first bytes, or none for bytes of another kind.
function extensionOf(bytes: Uint8Array): string {
  const kind = PICTURES.find(([, start, at]) => start.every((byte, i) => bytes[at + i] === byte));
  return kind?.[0] ?? "";
}

// A name of a file for the layer of the id `id`, which may hold a colon or a semicolon.
function fileNameOf(id: string): string {
  return id.replace(/[^A-Za-z0-9_-]/g, "-");
}

// The capture of the layers of the ids `layers` in the file `file`, or the refusal where the file
// holds none of them, or no layer is selected.
async function captureIn(plugins: Plugins, file: string, layers: string[]) {
  const captured = capturedOf(await plugins.ask(file, "capture", { layers }));
  if ("missing" in captured) {
    throw new Unreadable(
      `the Figma file "${file}" holds no layer of the ids ${captured.missing.join(", ")} any longer; ask the designer to select the layers again`,
    );
  }
  if (captured.layers.length === 0) {
    throw new Unreadable(
      `no layer is selected in the Figma file "${file}"; ask the designer to select the layers to read, or name their ids`,
    );
  }
  return captured;
}

/**
 * Reads the layers that `ask` names, or the layers selected in its file where it names none, through
 * the plugin open in the file, as docs/architecture.md's sequence S1 gives it, and keeps the read,
 * as read.json, and each image and picture of it in a new folder of the work folder of the project
 * at `project`. Gives the path of read.json and the read, which holds the path of each image and
 * picture. Where the plugin finds the frames at other widths gone, the read goes without them.
 *
 * Throws Unreadable where the file holds none of the layers, or no layer is selected; Plugins's
 * Unanswered where the plugin can't be asked; design/capture.ts's WrongCapture where its answer
 * doesn't take the protocol's form; and work.ts's Unkept where the work folder can't keep the read.
 */
export async function readLayers(
  plugins: Plugins,
  project: string,
  ask: ReadAsk,
): Promise<{ path: string; read: DesignRead }> {
  const capture = await captureIn(plugins, ask.file, ask.layers);
  let { read, more } = readOf(capture);
  if (more.length > 0) {
    const others = capturedOf(await plugins.ask(ask.file, "capture", { layers: more }));
    if (!("missing" in others)) ({ read } = readOf(capture, others));
  }
  const folder = readFolderOf(project);
  if (read.images.length > 0 || read.pictures.length > 0) {
    const drawn = drawnOf(
      await plugins.ask(ask.file, "images", {
        layers: read.images.map(({ layer }) => layer),
        pictures: read.pictures.map(({ hash }) => hash),
      }),
    );
    const layers = new Map(
      drawn.layers.map(({ id, svg }) => [
        id,
        svg === null ? null : writeIn(folder, `images/${fileNameOf(id)}.svg`, svg),
      ]),
    );
    const pictures = new Map(
      drawn.pictures.map(({ hash, data }) => {
        if (data === null) return [hash, null];
        const bytes = Buffer.from(data, "base64");
        return [hash, writeIn(folder, `pictures/${hash}${extensionOf(bytes)}`, bytes)];
      }),
    );
    read = withFiles(read, { layers, pictures });
  }
  return { path: writeIn(folder, "read.json", JSON.stringify(read, null, 1)), read };
}
