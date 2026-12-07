// The unit tests of the design read of a capture: what it holds of the layers read, their tokens and
// components, the frames at other widths, the facts that the file lacks, and the files of its images.
import { expect, test } from "bun:test";
import {
  capturedOf,
  type Captured,
  type Json,
} from "../../../../plugins/utsushi/server/design/capture";
import { readOf, withFiles } from "../../../../plugins/utsushi/server/design";
import capture from "../../../fixtures/capture.json";

const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });
const WIDTHS = JSON.stringify({
  form: 1,
  modes: [
    { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 },
    { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 },
  ],
});

// The export of a layer, with no component or style.
function exported(document: Json) {
  return { document, components: {}, componentSets: {}, styles: {} };
}

// A capture of the file "Landing page" of the layers `documents`, each at the top of the page
// "Home", which holds them and `frames` besides, with `more` in place of its other parts.
function captured(documents: Json[], more: Partial<Captured> = {}): Captured {
  return {
    file: "Landing page",
    page: {
      id: "0:1",
      name: "Home",
      frames: documents.map(({ id, name }) => ({ id: String(id), name: String(name) })),
    },
    layers: documents.map((document) => ({
      id: String(document.id),
      top: String(document.id),
      json: exported(document),
    })),
    components: [],
    variables: [],
    collections: [],
    styles: [],
    modes: "",
    ...more,
  };
}

test("Given a capture of a frame in a file that keeps no modes, when the design reader reads it, then the read holds the frame, and lacks the widths and themes", () => {
  const frame = { id: "1:1", name: "Hero", type: "FRAME" };

  expect(readOf(captured([frame]))).toEqual({
    read: {
      form: 1,
      file: "Landing page",
      page: "Home",
      modes: [],
      layers: [frame],
      widths: [],
      tokens: [],
      components: [],
      images: [],
      pictures: [],
      unread: [],
      lacks: [
        "the widths and themes of the design, the end of a name of a frame or a variable that marks each, and where each width starts",
      ],
    },
    more: [],
  });
});

test("Given a file that keeps its modes in another form, when the design reader reads a capture, then the read holds no mode, and names why", () => {
  const { read } = readOf(captured([{ id: "1:1", name: "Hero", type: "FRAME" }], { modes: "x" }));

  expect(read.modes).toEqual([]);
  expect(read.unread).toEqual([
    {
      kind: "widths and themes",
      why: 'the widths and themes that the file keeps must be { "form": 1, "modes": [...] }, each mode with its "kind" of width or theme, "name", "suffix", and, for a width, the "start" in pixels where it\'s known',
    },
  ]);
});

test("Given a frame of the desktop width and its page's frame of the mobile width, when the design reader reads the frame, then it gives the frame's width and the id of the other frame to capture", () => {
  const capture = captured([{ id: "1:1", name: "Hero / Desktop", type: "FRAME" }], {
    modes: WIDTHS,
  });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });

  const { read, more } = readOf(capture);

  expect(read.widths).toEqual([{ layer: "1:1", width: "Desktop" }]);
  expect(more).toEqual(["2:1"]);
});

test("Given a frame of the desktop width and the capture of its frame of the mobile width, when the design reader reads both, then the read holds both with their widths, and nothing is left to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
  const capture = captured([desktop], { modes: WIDTHS });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });

  const { read, more } = readOf(capture, captured([mobile], { modes: WIDTHS }));

  expect(read.layers).toEqual([desktop, mobile]);
  expect(read.widths).toEqual([
    { layer: "1:1", width: "Desktop" },
    { layer: "2:1", width: "Mobile" },
  ]);
  expect(more).toEqual([]);
});

test("Given a frame of the desktop width whose frame of the mobile width the page lacks, when the design reader reads it, then it lists which frame shows it at the mobile width", () => {
  const capture = captured([{ id: "1:1", name: "Hero / Desktop", type: "FRAME" }], {
    modes: WIDTHS,
  });

  const { read, more } = readOf(capture);

  expect(read.lacks).toEqual(['which frame of the page "Home" shows "Hero" at the width "Mobile"']);
  expect(more).toEqual([]);
});

test("Given a frame whose name marks no width in a file that keeps widths, when the design reader reads it, then it lists which width the frame shows", () => {
  const capture = captured([{ id: "1:1", name: "Hero", type: "FRAME" }], { modes: WIDTHS });

  expect(readOf(capture).read.lacks).toEqual(['which width the frame "Hero" shows']);
});

test("Given a frame of each width, both read, when the design reader reads them, then nothing is left to capture", () => {
  const capture = captured(
    [
      { id: "1:1", name: "Hero / Desktop", type: "FRAME" },
      { id: "2:1", name: "Hero / Mobile", type: "FRAME" },
    ],
    { modes: WIDTHS },
  );

  expect(readOf(capture).more).toEqual([]);
});

test("Given a layer inside a frame of a width, when the design reader reads it, then it gives no width of it and nothing to capture", () => {
  const capture = captured([{ id: "1:2", name: "Title / Desktop", type: "TEXT" }], {
    modes: WIDTHS,
  });
  capture.layers[0]!.top = "1:1";
  capture.layers[0]!.json.document.style = { lineHeightPx: 24 };
  capture.page.frames = [
    { id: "1:1", name: "Hero / Desktop" },
    { id: "2:2", name: "Title / Mobile" },
  ];

  const { read, more } = readOf(capture);

  expect([read.widths, read.lacks, more]).toEqual([[], [], []]);
});

test("Given a component set that both captures hold, when the design reader reads them, then the read holds it once, with every variant", () => {
  const set = {
    id: "4:1",
    name: "Button",
    type: "COMPONENT_SET",
    children: [
      { id: "4:2", name: "State=Default", type: "COMPONENT" },
      { id: "4:4", name: "State=Hover", type: "COMPONENT" },
    ],
  };
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };

  const { read } = readOf(
    captured([desktop], { modes: WIDTHS, components: [exported(set)] }),
    captured([mobile], { modes: WIDTHS, components: [exported(set)] }),
  );

  expect(read.components).toEqual([set]);
});

test("Given a text style that a text uses, with its font size bound to a variable, when the design reader reads it, then the read holds the style's token and the variable's token of Font size", () => {
  const title = {
    id: "1:1",
    name: "Title",
    type: "TEXT",
    style: { lineHeightPx: 58 },
    styles: { text: "5:1" },
  };
  const capture = captured([title], {
    variables: [
      {
        id: "V:1",
        name: "font/size/xl",
        resolvedType: "FLOAT",
        variableCollectionId: "C",
        scopes: [],
        valuesByMode: { m: 48 },
      },
    ],
    collections: [{ id: "C", name: "Type", modes: [{ modeId: "m", name: "Mode 1" }] }],
    styles: [
      {
        key: "s1",
        name: "Heading/1",
        type: "TEXT",
        values: { fontSize: 48 },
        boundVariables: { fontSize: alias("V:1") },
      },
      { key: "s2", name: "Body", type: "TEXT", values: { fontSize: 16 }, boundVariables: {} },
    ],
  });
  capture.layers[0]!.json.styles = { "5:1": { key: "s1", name: "Heading/1", styleType: "TEXT" } };

  const { read } = readOf(capture);

  expect(read.tokens.map(({ name, category }) => [name, category])).toEqual([
    ["Heading/1", "Text styles"],
    ["font/size/xl", "Font size"],
  ]);
  expect(read.layers[0]!.names).toEqual({ style: { token: "Heading/1" } });
});

test("Given a text style of a library that a text uses, when the design reader reads it, then the read holds no token of it, and names the text's style by the style", () => {
  const title = {
    id: "1:1",
    name: "Title",
    type: "TEXT",
    style: { lineHeightPx: 58 },
    styles: { text: "5:1" },
  };
  const capture = captured([title]);
  capture.layers[0]!.json.styles = { "5:1": { key: "lib", name: "Display", styleType: "TEXT" } };

  const { read } = readOf(capture);

  expect(read.tokens).toEqual([]);
  expect(read.layers[0]!.names).toEqual({ style: { style: "Display" } });
});

test("Given a text whose style the export doesn't describe, when the design reader reads it, then the read holds no token of it", () => {
  const title = {
    id: "1:1",
    name: "Title",
    type: "TEXT",
    style: { lineHeightPx: 58 },
    styles: { text: "5:9" },
  };
  const capture = captured([title], {
    styles: [{ key: "s1", name: "Heading/1", type: "TEXT", values: {}, boundVariables: {} }],
  });

  expect(readOf(capture).read.tokens).toEqual([]);
});

test("Given a component whose layer binds a token, when the design reader reads a use of it, then the read holds the token", () => {
  const set = {
    id: "4:1",
    name: "Chip",
    type: "COMPONENT",
    itemSpacing: 4,
    boundVariables: { itemSpacing: alias("V:1") },
  };
  const capture = captured([{ id: "1:3", name: "Chip", type: "INSTANCE", componentId: "4:1" }], {
    components: [exported(set)],
    variables: [
      {
        id: "V:1",
        name: "space/xs",
        resolvedType: "FLOAT",
        variableCollectionId: "C",
        scopes: [],
        valuesByMode: { m: 4 },
      },
    ],
    collections: [{ id: "C", name: "Spacing", modes: [{ modeId: "m", name: "Mode 1" }] }],
  });

  expect(readOf(capture).read.tokens.map(({ name }) => name)).toEqual(["space/xs"]);
});

test("Given a frame with a vector and a picture, when the design reader reads it, then the read lists the vector's image and the picture", () => {
  const frame = {
    id: "1:1",
    name: "Hero",
    type: "FRAME",
    children: [
      { id: "1:4", name: "Logo", type: "VECTOR" },
      { id: "1:5", name: "Photo", type: "RECTANGLE", fills: [{ type: "IMAGE", imageRef: "abc" }] },
    ],
  };

  const { read } = readOf(captured([frame]));

  expect([read.images, read.pictures]).toEqual([[{ layer: "1:4" }], [{ hash: "abc" }]]);
});

test("Given a read with an image and a picture that the server kept, and ones that Figma didn't draw, when the files go in the read, then each kept one has its path, and each other is named among what couldn't be read", () => {
  const { read } = readOf(captured([{ id: "1:1", name: "Hero", type: "FRAME" }]));
  const given = {
    ...read,
    images: [{ layer: "1:4" }, { layer: "1:6" }],
    pictures: [{ hash: "abc" }, { hash: "def" }],
  };

  const filed = withFiles(given, {
    layers: new Map([
      ["1:4", "/work/.utsushi/reads/r/images/1-4.svg"],
      ["1:6", null],
    ]),
    pictures: new Map([["abc", "/work/.utsushi/reads/r/pictures/abc.png"]]),
  });

  expect([filed.images, filed.pictures, filed.unread]).toEqual([
    [{ layer: "1:4", file: "/work/.utsushi/reads/r/images/1-4.svg" }, { layer: "1:6" }],
    [{ hash: "abc", file: "/work/.utsushi/reads/r/pictures/abc.png" }, { hash: "def" }],
    [
      { layer: "1:6", kind: "image", why: "Figma drew no image of the layer" },
      { kind: "picture", why: "Figma gave no picture of the image hash def" },
    ],
  ]);
});

test("Given a capture of a hero frame at the desktop width, in the form that the plugin gives, when the design reader reads it, then the read names each value's token and style, the button's variant and its label, the logo and the photo, the hero at the mobile width to capture, and where that width starts as a lack", () => {
  const { read, more } = readOf(capturedOf({ capture }) as Captured);
  const [title, button, logo, photo] = read.layers[0]!.children!;

  expect(more).toEqual(["2:1"]);
  expect(read.widths).toEqual([{ layer: "1:1", width: "Desktop" }]);
  expect(read.layers[0]!.names).toEqual({
    "fills/0/color": { token: "surface/page" },
    itemSpacing: { token: "space/gap" },
    paddingLeft: { token: "space/inset" },
  });
  expect(title!.names).toEqual({ style: { token: "Heading/1" } });
  expect([button!.component, button!.changes]).toEqual([
    { name: "Button", variant: "State=Default" },
    [{ layer: "I1:3;4:3", name: "Label", values: { characters: "Start" } }],
  ]);
  expect([logo!.children, read.images, photo!.name, read.pictures]).toEqual([
    undefined,
    [{ layer: "1:4" }],
    "Photo",
    [{ hash: "abc123" }],
  ]);
  expect(read.tokens.find(({ name }) => name === "surface/page")).toMatchObject({
    tier: "semantic",
    values: { Light: { token: "white" }, Dark: { token: "black" } },
  });
  expect([read.components.map(({ name }) => name), read.unread, read.lacks]).toEqual([
    ["Button"],
    [],
    ['where the width "Mobile" starts, in pixels'],
  ]);
});
