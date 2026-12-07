// The unit tests of the order of a read: the captures and the images asked of the plugin open in the
// file, the read kept in the work folder with its images, and each refusal of a read.
import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { WrongCapture } from "../../../plugins/utsushi/server/design/capture";
import { Plugins, Unanswered } from "../../../plugins/utsushi/server/plugins";
import { readLayers, Unreadable } from "../../../plugins/utsushi/server/read";
import { Unkept } from "../../../plugins/utsushi/server/work";
import { newFolder } from "../folders";
import { openPlugin } from "./plugin";

const FILE = "Landing page";
const WIDTHS = JSON.stringify({
  form: 1,
  modes: [
    { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 },
    { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 },
  ],
});

// A capture of the layers `documents`, each at the top of the page, which holds `frames` besides,
// in a file that keeps the modes `modes`.
function capture(documents: Array<Record<string, unknown>>, modes = "", frames: object[] = []) {
  return {
    file: FILE,
    page: {
      id: "0:1",
      name: "Home",
      frames: [...documents.map(({ id, name }) => ({ id, name })), ...frames],
    },
    layers: documents.map((document) => ({
      id: document.id,
      top: document.id,
      json: { document },
    })),
    components: [],
    variables: [],
    collections: [],
    styles: [],
    modes,
  };
}

const HERO = { id: "1:1", name: "Hero", type: "FRAME" };

test("Given a plugin open in the file, when Claude Code reads a frame, then the server asks the plugin a capture of it, and gives the read and the path of read.json in the project's work folder, which holds the read", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, () => ({ capture: capture([HERO]) }));
  const project = newFolder();

  const { path, read } = await readLayers(plugins, project, { file: FILE, layers: ["1:1"] });

  expect(plugin.asks).toEqual([{ id: expect.any(String), ask: "capture", layers: ["1:1"] }]);
  expect(dirname(dirname(path))).toBe(join(project, ".utsushi", "reads"));
  expect(read.layers).toEqual([HERO]);
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(read);
});

test("Given layers that the file no longer holds, when Claude Code reads them, then the server refuses, naming them and asking the designer to select the layers again", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ missing: ["1:8", "1:9"] }));

  await expect(
    readLayers(plugins, newFolder(), { file: FILE, layers: ["1:8", "1:9"] }),
  ).rejects.toThrow(
    new Unreadable(
      'the Figma file "Landing page" holds no layer of the ids 1:8, 1:9 any longer; ask the designer to select the layers again',
    ),
  );
});

test("Given no layer selected, when Claude Code reads the layers selected, then the server refuses, asking the designer to select layers", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ capture: capture([]) }));

  await expect(readLayers(plugins, newFolder(), { file: FILE, layers: [] })).rejects.toThrow(
    new Unreadable(
      'no layer is selected in the Figma file "Landing page"; ask the designer to select the layers to read, or name their ids',
    ),
  );
});

test("Given a frame of the desktop width and its frame of the mobile width, when Claude Code reads the first, then the server captures the second too, and the read holds both", async () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, (ask) => ({
    capture:
      ask.layers[0] === "2:1"
        ? capture([mobile], WIDTHS)
        : capture([desktop], WIDTHS, [{ id: "2:1", name: "Hero / Mobile" }]),
  }));

  const { read } = await readLayers(plugins, newFolder(), { file: FILE, layers: ["1:1"] });

  expect(plugin.asks.map((ask) => ask.layers)).toEqual([["1:1"], ["2:1"]]);
  expect(read.layers).toEqual([desktop, mobile]);
});

test("Given a frame whose frame of the mobile width is gone by its capture, when Claude Code reads the first, then the read holds the first alone", async () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const plugins = new Plugins();
  openPlugin(plugins, FILE, (ask) =>
    ask.layers[0] === "2:1"
      ? { missing: ["2:1"] }
      : { capture: capture([desktop], WIDTHS, [{ id: "2:1", name: "Hero / Mobile" }]) },
  );

  const { read } = await readLayers(plugins, newFolder(), { file: FILE, layers: ["1:1"] });

  expect(read.layers).toEqual([desktop]);
});

test("Given a frame with a vector and a picture, when Claude Code reads it, then the server asks Figma to draw them, keeps each in the read's folder, and the read gives each file's path", async () => {
  const frame = {
    ...HERO,
    children: [
      { id: "1:4", name: "Logo", type: "VECTOR" },
      { id: "1:5", name: "Photo", type: "RECTANGLE", fills: [{ type: "IMAGE", imageRef: "abc" }] },
    ],
  };
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, (ask) =>
    ask.ask === "capture"
      ? { capture: capture([frame]) }
      : {
          layers: [{ id: "1:4", svg: "<svg/>" }],
          pictures: [{ hash: "abc", data: png.toString("base64") }],
        },
  );

  const { path, read } = await readLayers(plugins, newFolder(), { file: FILE, layers: [] });

  const folder = dirname(path);
  expect(plugin.asks[1]).toEqual({
    id: expect.any(String),
    ask: "images",
    layers: ["1:4"],
    pictures: ["abc"],
  });
  expect([read.images, read.pictures]).toEqual([
    [{ layer: "1:4", file: join(folder, "images", "1-4.svg") }],
    [{ hash: "abc", file: join(folder, "pictures", "abc.png") }],
  ]);
  expect(readFileSync(join(folder, "images", "1-4.svg"), "utf8")).toBe("<svg/>");
  expect(readFileSync(join(folder, "pictures", "abc.png"))).toEqual(png);
});

test.each([
  ["a JPEG", [0xff, 0xd8, 0xff, 0xe0], "abc.jpg"],
  ["a GIF", [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], "abc.gif"],
  ["a WebP", [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], "abc.webp"],
  ["bytes of another kind", [0x00, 0x01, 0x02], "abc"],
])(
  "Given a picture of %s, when Claude Code reads its layer, then the server keeps it as %s",
  async (_, bytes, name) => {
    const photo = { ...HERO, fills: [{ type: "IMAGE", imageRef: "abc" }] };
    const plugins = new Plugins();
    openPlugin(plugins, FILE, (ask) =>
      ask.ask === "capture"
        ? { capture: capture([photo]) }
        : { layers: [], pictures: [{ hash: "abc", data: Buffer.from(bytes).toString("base64") }] },
    );

    const { path, read } = await readLayers(plugins, newFolder(), { file: FILE, layers: [] });

    expect(read.pictures).toEqual([{ hash: "abc", file: join(dirname(path), "pictures", name) }]);
  },
);

test("Given a picture that Figma no longer gives, when Claude Code reads its layer, then the server keeps no file of it, and the read names it among what couldn't be read", async () => {
  const photo = { ...HERO, fills: [{ type: "IMAGE", imageRef: "abc" }] };
  const plugins = new Plugins();
  openPlugin(plugins, FILE, (ask) =>
    ask.ask === "capture"
      ? { capture: capture([photo]) }
      : { layers: [], pictures: [{ hash: "abc", data: null }] },
  );

  const { read } = await readLayers(plugins, newFolder(), { file: FILE, layers: [] });

  expect([read.pictures, read.unread]).toEqual([
    [{ hash: "abc" }],
    [{ kind: "picture", why: "Figma gave no picture of the image hash abc" }],
  ]);
});

test("Given a vector that Figma doesn't draw, when Claude Code reads its frame, then the read names it among what couldn't be read", async () => {
  const frame = { ...HERO, children: [{ id: "1:4", name: "Logo", type: "VECTOR" }] };
  const plugins = new Plugins();
  openPlugin(plugins, FILE, (ask) =>
    ask.ask === "capture"
      ? { capture: capture([frame]) }
      : { layers: [{ id: "1:4", svg: null }], pictures: [] },
  );

  const { read } = await readLayers(plugins, newFolder(), { file: FILE, layers: [] });

  expect([read.images, read.unread]).toEqual([
    [{ layer: "1:4" }],
    [{ layer: "1:4", kind: "image", why: "Figma drew no image of the layer" }],
  ]);
});

test("Given no plugin open in the file, when Claude Code reads a layer, then the read is refused as the plugins refuse the ask", async () => {
  await expect(
    readLayers(new Plugins(), newFolder(), { file: FILE, layers: ["1:1"] }),
  ).rejects.toBeInstanceOf(Unanswered);
});

test("Given a plugin that answers in another form, when Claude Code reads a layer, then the read is refused as the capture's reader refuses it", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ capture: "frame" }));

  await expect(
    readLayers(plugins, newFolder(), { file: FILE, layers: ["1:1"] }),
  ).rejects.toBeInstanceOf(WrongCapture);
});

test("Given a project whose work folder can't be made, when Claude Code reads a layer, then the read is refused as the work folder refuses it", async () => {
  const project = newFolder();
  writeFileSync(join(project, ".utsushi"), "");
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ capture: capture([HERO]) }));

  await expect(
    readLayers(plugins, project, { file: FILE, layers: ["1:1"] }),
  ).rejects.toBeInstanceOf(Unkept);
});
