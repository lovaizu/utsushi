// The unit tests of the order of a read: the captures and the images asked of the plugin open in the
// file, the read kept in the work folder with its images, and each refusal of a read.
import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import type { Mode } from "../../../plugins/utsushi/server/design/modes";
import { Plugins, Unanswered } from "../../../plugins/utsushi/server/plugins";
import { readLayers, Unreadable } from "../../../plugins/utsushi/server/read";
import { Unkept } from "../../../plugins/utsushi/server/work";
import { newFolder } from "../folders";
import { escaped } from "../patterns";
import type { ServerAsk } from "../../../plugins/utsushi/protocol";
import { openPlugin } from "./plugin";

const FILE = "Landing page";
const DESKTOP: Mode = { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 };
const TABLET: Mode = { kind: "width", name: "Tablet", suffix: " / Tablet", start: 600 };
const MOBILE: Mode = { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 };
const WIDTHS = JSON.stringify({ form: 1, modes: [DESKTOP, MOBILE] });
// What a read holds of a file that keeps no widths and themes, as the file lacks them.
const NO_MODES =
  "the widths and themes of the design, the end of a name of a frame or a variable that marks each, and where each width starts";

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

// The path of read.json in a new folder of a read in the work folder of the project `project`, with
// the system's separator.
function readPathIn(project: string) {
  const reads = escaped(join(project, ".utsushi", "reads"));
  const slash = escaped(sep);
  return expect.stringMatching(new RegExp(`^${reads}${slash}[0-9a-f-]{36}${slash}read\\.json$`));
}

// The layers that an ask of a read names, as each ask that a read makes names its layers.
function layersOf(ask: ServerAsk): string[] {
  return (ask as Extract<ServerAsk, { layers: string[] }>).layers;
}

const HERO = { id: "1:1", name: "Hero", type: "FRAME" };
const FAILED =
  "Error: in exportAsync: Failed to export node. This node may not have any visible layers.";

test("Given a plugin open in the file, when Claude Code reads a frame, then the server asks the plugin a capture of it, and gives the read and the path of read.json in the project's work folder, which holds the read", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, () => ({ capture: capture([HERO]) }));
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: ["1:1"] });

  expect(plugin.asks).toEqual([{ id: expect.any(String), ask: "capture", layers: ["1:1"] }]);
  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [],
      layers: [HERO],
      widths: [],
      tokens: [],
      components: [],
      images: [],
      pictures: [],
      unread: [],
      lacks: [NO_MODES],
      collections: [],
      styles: [],
    },
  });
  expect(JSON.parse(readFileSync(given.path, "utf8"))).toEqual(given.read);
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

test("Given two layers of which the file still holds one, when Claude Code reads both, then the server refuses the whole read, naming the one gone", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ missing: ["1:8"] }));

  await expect(
    readLayers(plugins, newFolder(), { file: FILE, layers: ["1:1", "1:8"] }),
  ).rejects.toThrow(
    new Unreadable(
      'the Figma file "Landing page" holds no layer of the ids 1:8 any longer; ask the designer to select the layers again',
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

test("Given a frame that Figma fails to capture, when Claude Code reads it, then the server refuses, giving what Figma said and asking the designer to mend the layers", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, () => ({ failed: FAILED }));

  await expect(readLayers(plugins, newFolder(), { file: FILE, layers: ["1:1"] })).rejects.toThrow(
    new Unreadable(
      `Figma failed to capture the layers in the Figma file "Landing page", saying: ${FAILED}; tell the designer what Figma said, and try again once they've mended the layers in Figma`,
    ),
  );
});

test("Given a frame of the desktop width and its frame of the mobile width, when Claude Code reads the first, then the server captures the second too, and the read holds both", async () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, (ask) => ({
    capture:
      layersOf(ask)[0] === "2:1"
        ? capture([mobile], WIDTHS)
        : capture([desktop], WIDTHS, [{ id: "2:1", name: "Hero / Mobile" }]),
  }));
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: ["1:1"] });

  expect(plugin.asks.map((ask) => layersOf(ask))).toEqual([["1:1"], ["2:1"]]);
  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [DESKTOP, MOBILE],
      layers: [desktop, mobile],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Mobile" },
      ],
      tokens: [],
      components: [],
      images: [],
      pictures: [],
      unread: [],
      lacks: [],
      collections: [],
      styles: [],
    },
  });
});

test("Given a frame whose frame of the mobile width is gone by its capture, when Claude Code reads the first, then the read holds the first alone, and names the frame gone among what couldn't be read", async () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, (ask) =>
    layersOf(ask)[0] === "2:1"
      ? { missing: ["2:1"] }
      : { capture: capture([desktop], WIDTHS, [{ id: "2:1", name: "Hero / Mobile" }]) },
  );
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: ["1:1"] });

  expect(plugin.asks.map((ask) => layersOf(ask))).toEqual([["1:1"], ["2:1"]]);
  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [DESKTOP, MOBILE],
      layers: [desktop],
      widths: [{ layer: "1:1", width: "Desktop" }],
      tokens: [],
      components: [],
      images: [],
      pictures: [],
      unread: [
        {
          layer: "1:1",
          kind: "width",
          why: 'the frame "Hero / Mobile" of the id 2:1, which shows the layer at the width "Mobile", was gone from the page "Home" by the time the server captured it',
        },
      ],
      lacks: [],
      collections: [],
      styles: [],
    },
  });
});

test("Given a frame whose frame of the tablet width is there and whose frame of the mobile width is gone, when Claude Code reads the first, then the server captures the tablet's again alone, and the read holds it and names the mobile's among what couldn't be read", async () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const tablet = { id: "2:1", name: "Hero / Tablet", type: "FRAME" };
  const modes = JSON.stringify({ form: 1, modes: [DESKTOP, TABLET, MOBILE] });
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, (ask) => {
    if (layersOf(ask).includes("3:1")) return { missing: ["3:1"] };
    if (layersOf(ask)[0] === "2:1") return { capture: capture([tablet], modes) };
    return {
      capture: capture([desktop], modes, [
        { id: "2:1", name: "Hero / Tablet" },
        { id: "3:1", name: "Hero / Mobile" },
      ]),
    };
  });
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: ["1:1"] });

  expect(plugin.asks.map((ask) => layersOf(ask))).toEqual([["1:1"], ["2:1", "3:1"], ["2:1"]]);
  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [DESKTOP, TABLET, MOBILE],
      layers: [desktop, tablet],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Tablet" },
      ],
      tokens: [],
      components: [],
      images: [],
      pictures: [],
      unread: [
        {
          layer: "1:1",
          kind: "width",
          why: 'the frame "Hero / Mobile" of the id 3:1, which shows the layer at the width "Mobile", was gone from the page "Home" by the time the server captured it',
        },
      ],
      lacks: [],
      collections: [],
      styles: [],
    },
  });
});

test("Given a frame with a vector and a picture, when Claude Code reads it, then the server asks Figma to draw them, keeps each in the read's folder, and the read gives each file's path", async () => {
  const logo = { id: "1:4", name: "Logo", type: "VECTOR" };
  const photo = {
    id: "1:5",
    name: "Photo",
    type: "RECTANGLE",
    fills: [{ type: "IMAGE", imageRef: "abc" }],
  };
  const frame = { ...HERO, children: [logo, photo] };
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
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: [] });

  const folder = dirname(given.path);
  expect(plugin.asks).toEqual([
    { id: expect.any(String), ask: "capture", layers: [] },
    { id: expect.any(String), ask: "images", layers: ["1:4"], pictures: ["abc"] },
  ]);
  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [],
      layers: [{ ...HERO, children: [logo, photo] }],
      widths: [],
      tokens: [],
      components: [],
      images: [{ layer: "1:4", file: join(folder, "images", "1-4.svg") }],
      pictures: [{ hash: "abc", file: join(folder, "pictures", "abc.png") }],
      unread: [],
      lacks: [NO_MODES],
      collections: [],
      styles: [],
    },
  });
  expect(readFileSync(join(folder, "images", "1-4.svg"), "utf8")).toBe("<svg/>");
  expect(readFileSync(join(folder, "pictures", "abc.png"))).toEqual(png);
});

test.each([
  ["a JPEG", "abc.jpg", [0xff, 0xd8, 0xff, 0xe0]],
  ["a GIF", "abc.gif", [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]],
  ["a WebP", "abc.webp", [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]],
  ["bytes of another kind", "abc", [0x00, 0x01, 0x02]],
])(
  "Given a picture of %s, when Claude Code reads its layer, then the server keeps it as %s",
  async (_, name, bytes) => {
    const photo = { ...HERO, fills: [{ type: "IMAGE", imageRef: "abc" }] };
    const plugins = new Plugins();
    openPlugin(plugins, FILE, (ask) =>
      ask.ask === "capture"
        ? { capture: capture([photo]) }
        : { layers: [], pictures: [{ hash: "abc", data: Buffer.from(bytes).toString("base64") }] },
    );
    const project = newFolder();

    const given = await readLayers(plugins, project, { file: FILE, layers: [] });

    const file = join(dirname(given.path), "pictures", name);
    expect(given).toEqual({
      path: readPathIn(project),
      read: {
        form: 3,
        file: FILE,
        page: "Home",
        modes: [],
        layers: [photo],
        widths: [],
        tokens: [],
        components: [],
        images: [],
        pictures: [{ hash: "abc", file }],
        unread: [],
        lacks: [NO_MODES],
        collections: [],
        styles: [],
      },
    });
    expect(readFileSync(file)).toEqual(Buffer.from(bytes));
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
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: [] });

  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [],
      layers: [photo],
      widths: [],
      tokens: [],
      components: [],
      images: [],
      pictures: [{ hash: "abc" }],
      unread: [{ kind: "picture", why: "Figma gave no picture of the image hash abc" }],
      lacks: [NO_MODES],
      collections: [],
      styles: [],
    },
  });
});

test("Given a vector that Figma doesn't draw, when Claude Code reads its frame, then the read names it among what couldn't be read", async () => {
  const logo = { id: "1:4", name: "Logo", type: "VECTOR" };
  const frame = { ...HERO, children: [logo] };
  const plugins = new Plugins();
  openPlugin(plugins, FILE, (ask) =>
    ask.ask === "capture"
      ? { capture: capture([frame]) }
      : { layers: [{ id: "1:4", svg: null }], pictures: [] },
  );
  const project = newFolder();

  const given = await readLayers(plugins, project, { file: FILE, layers: [] });

  expect(given).toEqual({
    path: readPathIn(project),
    read: {
      form: 3,
      file: FILE,
      page: "Home",
      modes: [],
      layers: [{ ...HERO, children: [logo] }],
      widths: [],
      tokens: [],
      components: [],
      images: [{ layer: "1:4" }],
      pictures: [],
      unread: [{ layer: "1:4", kind: "image", why: "Figma drew no image of the layer" }],
      lacks: [NO_MODES],
      collections: [],
      styles: [],
    },
  });
});

test("Given a vector that Figma fails to draw, when Claude Code reads its frame, then the server refuses, giving what Figma said and asking the designer to mend the layers", async () => {
  const frame = { ...HERO, children: [{ id: "1:4", name: "Logo", type: "VECTOR" }] };
  const plugins = new Plugins();
  openPlugin(plugins, FILE, (ask) =>
    ask.ask === "capture" ? { capture: capture([frame]) } : { failed: FAILED },
  );

  await expect(readLayers(plugins, newFolder(), { file: FILE, layers: [] })).rejects.toThrow(
    new Unreadable(
      `Figma failed to draw the images in the Figma file "Landing page", saying: ${FAILED}; tell the designer what Figma said, and try again once they've mended the layers in Figma`,
    ),
  );
});

test("Given no plugin open in the file, when Claude Code reads a layer, then the read is refused as the plugins refuse the ask", async () => {
  await expect(
    readLayers(new Plugins(), newFolder(), { file: FILE, layers: ["1:1"] }),
  ).rejects.toBeInstanceOf(Unanswered);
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
