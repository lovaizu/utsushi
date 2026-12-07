// The order of a read: the capture of the layers asked, then of the frames that show them at other
// widths, then the images that Figma draws, each asked of the plugin open in the file, and the read
// kept in the work folder with its images; and the refusal of a read that the file can't give.
import type { ReadAsk } from "../protocol";
import { capturedOf, drawnOf } from "./design/capture";
import { readOf, withFiles, type DesignRead, type Others } from "./design";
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

// The refusal of a read where Figma failed at the ask `what` in the file `file`, saying `failed`.
function failedIn(file: string, what: string, failed: string): Unreadable {
  return new Unreadable(
    `Figma failed to ${what} in the Figma file "${file}", saying: ${failed}; tell the designer what Figma said, and try again once they've mended the layers in Figma`,
  );
}

// The capture of the layers of the ids `layers` in the file `file`, or the ids of those that the
// file no longer holds; or the refusal where Figma failed at it.
async function captureOrMissingIn(plugins: Plugins, file: string, layers: string[]) {
  const captured = capturedOf(await plugins.ask(file, "capture", { layers }), layers);
  if ("failed" in captured) throw failedIn(file, "capture the layers", captured.failed);
  return captured;
}

// The capture of the layers of the ids `layers` in the file `file`, or the refusal, naming each id
// that the file no longer holds, where it no longer holds any one of them, or where no layer is
// selected.
async function captureIn(plugins: Plugins, file: string, layers: string[]) {
  const captured = await captureOrMissingIn(plugins, file, layers);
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

// What the server captures of the frames of the ids `more` in the file `file`: the capture of
// those that the file still holds, asked again without those that it found gone.
async function othersIn(plugins: Plugins, file: string, more: string[]): Promise<Others> {
  const gone: string[] = [];
  let left = more;
  while (left.length > 0) {
    const captured = await captureOrMissingIn(plugins, file, left);
    if (!("missing" in captured)) return { captured, gone };
    gone.push(...captured.missing);
    left = left.filter((id) => !captured.missing.includes(id));
  }
  return { gone };
}

// The read `read` of the file `file` with the path of each image and picture of it that Figma
// drew, each kept in the folder of the read, `folder`; or the refusal where Figma failed at it.
async function withDrawingsIn(
  plugins: Plugins,
  file: string,
  folder: string,
  read: DesignRead,
): Promise<DesignRead> {
  const drawn = drawnOf(
    await plugins.ask(file, "images", {
      layers: read.images.map(({ layer }) => layer),
      pictures: read.pictures.map(({ hash }) => hash),
    }),
  );
  if ("failed" in drawn) throw failedIn(file, "draw the images", drawn.failed);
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
  return withFiles(read, { layers, pictures });
}

/**
 * Reads the layers that `ask` names, or the layers selected in its file where it names none, through
 * the plugin open in the file, as docs/architecture.md's sequence S1 gives it, and keeps the read,
 * as read.json, and each image and picture of it in a new folder of the work folder of the project
 * at `project`. Gives the path of read.json and the read, which holds the path of each image and
 * picture. Where the file no longer holds a frame that shows a layer read at another width, the
 * read names it among the values that couldn't be read, as design's readOf() gives it.
 *
 * Throws Unreadable where the file no longer holds any one of the layers asked, naming each that it
 * no longer holds, so that no read goes with part of the layers; where no layer is selected; or
 * where Figma fails to capture or draw, naming what Figma said; Plugins's Unanswered where the
 * plugin can't be asked; design/capture.ts's WrongCapture where its answer doesn't take the
 * protocol's form; and work.ts's Unkept where the work folder can't keep the read.
 */
export async function readLayers(
  plugins: Plugins,
  project: string,
  ask: ReadAsk,
): Promise<{ path: string; read: DesignRead }> {
  const capture = await captureIn(plugins, ask.file, ask.layers);
  let { read, more } = readOf(capture);
  if (more.length > 0) ({ read } = readOf(capture, await othersIn(plugins, ask.file, more)));
  const folder = readFolderOf(project);
  if (read.images.length > 0 || read.pictures.length > 0) {
    read = await withDrawingsIn(plugins, ask.file, folder, read);
  }
  return { path: writeIn(folder, "read.json", JSON.stringify(read, null, 1)), read };
}
