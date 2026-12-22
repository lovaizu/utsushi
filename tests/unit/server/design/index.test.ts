// The unit tests of the design read of a capture: what it holds of the layers read, their tokens and
// components, the frames at other widths, the facts that the file lacks, and the files of its images.
import { expect, test } from "bun:test";
import {
  capturedOf,
  type Captured,
  type Json,
} from "../../../../plugins/utsushi/server/design/capture";
import { readOf, withFiles, type DesignRead } from "../../../../plugins/utsushi/server/design";
import type { Mode } from "../../../../plugins/utsushi/server/design/modes";
import capture from "../../../fixtures/capture.json";

const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });
const DESKTOP: Mode = { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 };
const TABLET: Mode = { kind: "width", name: "Tablet", suffix: " / Tablet", start: 600 };
const MOBILE: Mode = { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 };
const WIDTHS = JSON.stringify({ form: 1, modes: [DESKTOP, MOBILE] });
// What a read lacks of a file that keeps no widths and themes.
const NO_MODES =
  "the widths and themes of the design, the end of a name of a frame or a variable that marks each, and where each width starts";

// A read of the file "Landing page" on the page "Home", with `more` in place of its parts, each
// of which holds none where `more` doesn't name it.
function readWith(more: Partial<DesignRead>): DesignRead {
  return {
    form: 3,
    file: "Landing page",
    page: "Home",
    modes: [],
    layers: [],
    widths: [],
    tokens: [],
    components: [],
    images: [],
    pictures: [],
    unread: [],
    lacks: [],
    collections: [],
    styles: [],
    ...more,
  };
}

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
      form: 3,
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
      lacks: [NO_MODES],
      collections: [],
      styles: [],
    },
    more: [],
  });
});

test("Given a file that keeps its modes in another form, when the design reader reads a capture, then the read holds no mode, and names why", () => {
  const frame = { id: "1:1", name: "Hero", type: "FRAME" };

  expect(readOf(captured([frame], { modes: "x" }))).toEqual({
    read: readWith({
      layers: [frame],
      unread: [
        {
          kind: "widths and themes",
          why: 'the widths and themes that the file keeps must be { "form": 1, "modes": [...] }, each mode with its "kind" of width or theme, "name", "suffix", and, for a width, the "start" in pixels where it\'s known',
        },
      ],
      lacks: [NO_MODES],
    }),
    more: [],
  });
});

test("Given a frame of the desktop width and its page's frame of the mobile width, when the design reader reads the frame, then it gives the frame's width and the id of the other frame to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const capture = captured([desktop], { modes: WIDTHS });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });

  expect(readOf(capture)).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop],
      widths: [{ layer: "1:1", width: "Desktop" }],
    }),
    more: ["2:1"],
  });
});

test("Given a frame of the desktop width and the capture of its frame of the mobile width, when the design reader reads both, then the read holds both with their widths, and nothing is left to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
  const capture = captured([desktop], { modes: WIDTHS });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });

  const others = { captured: captured([mobile], { modes: WIDTHS }), gone: [] };

  expect(readOf(capture, others)).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop, mobile],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Mobile" },
      ],
    }),
    more: [],
  });
});

test("Given a frame of the desktop width whose frame of the mobile width was gone by its capture, when the design reader reads it, then the read names that frame among what couldn't be read, and nothing is left to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const capture = captured([desktop], { modes: WIDTHS });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });

  expect(readOf(capture, { gone: ["2:1"] })).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop],
      widths: [{ layer: "1:1", width: "Desktop" }],
      unread: [
        {
          layer: "1:1",
          kind: "width",
          why: 'the frame "Hero / Mobile" of the id 2:1, which shows the layer at the width "Mobile", was gone from the page "Home" by the time the server captured it',
        },
      ],
    }),
    more: [],
  });
});

test("Given frames of the desktop and the tablet widths that share their frame of the mobile width, when the design reader reads them, then it gives that frame's id once to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const tablet = { id: "2:1", name: "Hero / Tablet", type: "FRAME" };
  const modes = JSON.stringify({ form: 1, modes: [DESKTOP, TABLET, MOBILE] });
  const capture = captured([desktop, tablet], { modes });
  capture.page.frames.push({ id: "3:1", name: "Hero / Mobile" });

  expect(readOf(capture)).toEqual({
    read: readWith({
      modes: [DESKTOP, TABLET, MOBILE],
      layers: [desktop, tablet],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Tablet" },
      ],
    }),
    more: ["3:1"],
  });
});

test("Given frames of the desktop and the tablet widths whose shared frame of the mobile width was gone by its capture, when the design reader reads them, then the read names that frame among what couldn't be read for each", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const tablet = { id: "2:1", name: "Hero / Tablet", type: "FRAME" };
  const modes = JSON.stringify({ form: 1, modes: [DESKTOP, TABLET, MOBILE] });
  const capture = captured([desktop, tablet], { modes });
  capture.page.frames.push({ id: "3:1", name: "Hero / Mobile" });
  const why =
    'the frame "Hero / Mobile" of the id 3:1, which shows the layer at the width "Mobile", was gone from the page "Home" by the time the server captured it';

  expect(readOf(capture, { gone: ["3:1"] })).toEqual({
    read: readWith({
      modes: [DESKTOP, TABLET, MOBILE],
      layers: [desktop, tablet],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Tablet" },
      ],
      unread: [
        { layer: "1:1", kind: "width", why },
        { layer: "2:1", kind: "width", why },
      ],
    }),
    more: [],
  });
});

test("Given a frame of the desktop width whose frame of the mobile width the page lacks, when the design reader reads it, then it lists which frame shows it at the mobile width", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };

  expect(readOf(captured([desktop], { modes: WIDTHS }))).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop],
      widths: [{ layer: "1:1", width: "Desktop" }],
      lacks: ['which frame of the page "Home" shows "Hero" at the width "Mobile"'],
    }),
    more: [],
  });
});

test("Given a frame whose name marks no width in a file that keeps widths, when the design reader reads it, then it lists which width the frame shows", () => {
  const frame = { id: "1:1", name: "Hero", type: "FRAME" };

  expect(readOf(captured([frame], { modes: WIDTHS }))).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [frame],
      lacks: ['which width the frame "Hero" shows'],
    }),
    more: [],
  });
});

test("Given a frame of each width, both read, when the design reader reads them, then nothing is left to capture", () => {
  const desktop = { id: "1:1", name: "Hero / Desktop", type: "FRAME" };
  const mobile = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };

  expect(readOf(captured([desktop, mobile], { modes: WIDTHS }))).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop, mobile],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Mobile" },
      ],
    }),
    more: [],
  });
});

test("Given a layer inside a frame of a width, when the design reader reads it, then it gives no width of it and nothing to capture", () => {
  const title = { id: "1:2", name: "Title / Desktop", type: "TEXT", style: { lineHeightPx: 24 } };
  const capture = captured([title], { modes: WIDTHS });
  capture.layers[0]!.top = "1:1";
  capture.page.frames = [
    { id: "1:1", name: "Hero / Desktop" },
    { id: "2:2", name: "Title / Mobile" },
  ];

  expect(readOf(capture)).toEqual({
    read: readWith({ modes: [DESKTOP, MOBILE], layers: [title] }),
    more: [],
  });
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

  const capture = captured([desktop], { modes: WIDTHS, components: [exported(set)] });
  capture.page.frames.push({ id: "2:1", name: "Hero / Mobile" });
  const others = {
    captured: captured([mobile], { modes: WIDTHS, components: [exported(set)] }),
    gone: [],
  };

  expect(readOf(capture, others)).toEqual({
    read: readWith({
      modes: [DESKTOP, MOBILE],
      layers: [desktop, mobile],
      widths: [
        { layer: "1:1", width: "Desktop" },
        { layer: "2:1", width: "Mobile" },
      ],
      components: [set],
    }),
    more: [],
  });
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
        id: "S:s1,",
        key: "s1",
        name: "Heading/1",
        type: "TEXT",
        values: { fontSize: 48 },
        boundVariables: { fontSize: alias("V:1") },
      },
      {
        id: "S:s2,",
        key: "s2",
        name: "Body",
        type: "TEXT",
        values: { fontSize: 16 },
        boundVariables: {},
      },
    ],
  });
  capture.layers[0]!.json.styles = { "5:1": { key: "s1", name: "Heading/1", styleType: "TEXT" } };

  expect(readOf(capture)).toEqual({
    read: readWith({
      layers: [
        {
          id: "1:1",
          name: "Title",
          type: "TEXT",
          style: { lineHeightPx: 58 },
          names: { style: { token: "Heading/1" } },
        },
      ],
      tokens: [
        {
          name: "Heading/1",
          category: "Text styles",
          type: "typography",
          value: { fontSize: 48 },
          names: { fontSize: { token: "font/size/xl" } },
        },
        {
          name: "font/size/xl",
          category: "Font size",
          type: "dimension",
          tier: "primitive",
          collection: "Type",
          scopes: [],
          value: 48,
        },
      ],
      lacks: [NO_MODES],
      collections: [
        {
          id: "C",
          name: "Type",
          modes: ["Mode 1"],
          variables: [
            {
              id: "V:1",
              name: "font/size/xl",
              type: "FLOAT",
              scopes: [],
              values: { "Mode 1": 48 },
            },
          ],
        },
      ],
      styles: [
        { id: "S:s1,", name: "Heading/1", type: "TEXT", values: { fontSize: 48 } },
        { id: "S:s2,", name: "Body", type: "TEXT", values: { fontSize: 16 } },
      ],
    }),
    more: [],
  });
});

test("Given a file of an effect style that no layer uses, with a variable bound to its shadow's color, when the design reader reads a frame, then the read lists the style by its id, name, type, and values, without the variable", () => {
  const shadow = {
    type: "DROP_SHADOW",
    radius: 4,
    boundVariables: { color: alias("V:1") },
  };
  const capture = captured([{ id: "1:1", name: "Hero", type: "FRAME" }], {
    styles: [
      {
        id: "S:s3,",
        key: "s3",
        name: "Shadow/sm",
        type: "EFFECT",
        values: { effects: [shadow] },
        boundVariables: {},
      },
    ],
  });

  expect(readOf(capture).read.styles).toEqual([
    {
      id: "S:s3,",
      name: "Shadow/sm",
      type: "EFFECT",
      values: { effects: [{ type: "DROP_SHADOW", radius: 4 }] },
    },
  ]);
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

  expect(readOf(capture)).toEqual({
    read: readWith({
      layers: [
        {
          id: "1:1",
          name: "Title",
          type: "TEXT",
          style: { lineHeightPx: 58 },
          names: { style: { style: "Display" } },
        },
      ],
      unread: [
        {
          layer: "1:1",
          kind: "style",
          why: "the style \"Display\" comes from a library, whose values Utsushi can't read, so it goes with the layer's own values",
        },
      ],
      lacks: [NO_MODES],
    }),
    more: [],
  });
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
    styles: [
      { id: "S:s1,", key: "s1", name: "Heading/1", type: "TEXT", values: {}, boundVariables: {} },
    ],
  });

  expect(readOf(capture)).toEqual({
    read: readWith({
      layers: [{ id: "1:1", name: "Title", type: "TEXT", style: { lineHeightPx: 58 } }],
      unread: [
        {
          layer: "1:1",
          kind: "style",
          why: "Figma names a style of the id 5:9 that it doesn't describe",
        },
      ],
      lacks: [NO_MODES],
      styles: [{ id: "S:s1,", name: "Heading/1", type: "TEXT", values: {} }],
    }),
    more: [],
  });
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
    styles: [],
  });
  capture.layers[0]!.json.components = { "4:1": { key: "k41", name: "Chip" } };

  expect(readOf(capture)).toEqual({
    read: readWith({
      layers: [
        {
          id: "1:3",
          name: "Chip",
          type: "INSTANCE",
          componentId: "4:1",
          component: { name: "Chip" },
          changes: [],
        },
      ],
      tokens: [
        {
          name: "space/xs",
          category: "Spacing",
          type: "dimension",
          tier: "primitive",
          collection: "Spacing",
          scopes: [],
          value: 4,
        },
      ],
      components: [
        {
          id: "4:1",
          name: "Chip",
          type: "COMPONENT",
          itemSpacing: 4,
          names: { itemSpacing: { token: "space/xs" } },
        },
      ],
      lacks: [NO_MODES],
      collections: [
        {
          id: "C",
          name: "Spacing",
          modes: ["Mode 1"],
          variables: [
            { id: "V:1", name: "space/xs", type: "FLOAT", scopes: [], values: { "Mode 1": 4 } },
          ],
        },
      ],
    }),
    more: [],
  });
});

// A capture of a frame whose fill holds blue raw, in a file of the collection Brand, which holds the
// variable brand/blue that no layer uses, and the collection Semantic of no variable.
function withUnused(): Captured {
  const blue = { r: 0, g: 0.4, b: 1, a: 1 };
  return captured(
    [{ id: "1:1", name: "Hero", type: "FRAME", fills: [{ type: "SOLID", color: blue }] }],
    {
      variables: [
        {
          id: "V:1",
          name: "brand/blue",
          resolvedType: "COLOR",
          variableCollectionId: "C:1",
          scopes: ["ALL_SCOPES"],
          valuesByMode: { m: blue },
        },
      ],
      collections: [
        { id: "C:1", name: "Brand", modes: [{ modeId: "m", name: "Mode 1" }] },
        { id: "C:2", name: "Semantic", modes: [{ modeId: "n", name: "Mode 1" }] },
      ],
    },
  );
}

test("Given a file of a variable that no layer uses and a collection of no variable, when the design reader reads a frame, then the read lists each collection with each variable in it, the unused one included", () => {
  expect(readOf(withUnused()).read.collections).toEqual([
    {
      id: "C:1",
      name: "Brand",
      modes: ["Mode 1"],
      variables: [
        {
          id: "V:1",
          name: "brand/blue",
          type: "COLOR",
          scopes: ["ALL_SCOPES"],
          values: { "Mode 1": { r: 0, g: 0.4, b: 1, a: 1 } },
        },
      ],
    },
    { id: "C:2", name: "Semantic", modes: ["Mode 1"], variables: [] },
  ]);
});

test("Given a variable of the file whose collection the file doesn't hold, when the design reader reads a frame, then the read lists it in no collection", () => {
  const capture = withUnused();
  capture.collections = capture.collections.slice(1);

  expect(readOf(capture).read.collections).toEqual([
    { id: "C:2", name: "Semantic", modes: ["Mode 1"], variables: [] },
  ]);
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

  expect(readOf(captured([frame]))).toEqual({
    read: readWith({
      layers: [frame],
      images: [{ layer: "1:4" }],
      pictures: [{ hash: "abc" }],
      lacks: [NO_MODES],
    }),
    more: [],
  });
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

  expect(filed).toEqual({
    ...given,
    images: [{ layer: "1:4", file: "/work/.utsushi/reads/r/images/1-4.svg" }, { layer: "1:6" }],
    pictures: [{ hash: "abc", file: "/work/.utsushi/reads/r/pictures/abc.png" }, { hash: "def" }],
    unread: [
      { layer: "1:6", kind: "image", why: "Figma drew no image of the layer" },
      { kind: "picture", why: "Figma gave no picture of the image hash def" },
    ],
  });
});

test("Given a capture of a hero frame at the desktop width, in the form that the plugin gives, when the design reader reads it, then the read names each value's token and style, the button's variant and its label, the logo and the photo, the hero at the mobile width to capture, and where that width starts as a lack", () => {
  const label = { fontFamily: "Inter", fontSize: 16, lineHeightPx: 24 };
  const white = { r: 1, g: 1, b: 1, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };

  expect(readOf(capturedOf({ capture }) as Captured)).toEqual({
    read: {
      form: 3,
      file: "Landing page",
      page: "Home",
      modes: [
        { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 },
        { kind: "width", name: "Mobile", suffix: " / Mobile" },
        { kind: "theme", name: "Light", suffix: "-light" },
        { kind: "theme", name: "Dark", suffix: "-dark" },
      ],
      layers: [
        {
          id: "1:1",
          name: "Hero / Desktop",
          type: "FRAME",
          layoutMode: "VERTICAL",
          itemSpacing: 16,
          paddingLeft: 32,
          paddingRight: 32,
          paddingTop: 32,
          paddingBottom: 32,
          fills: [{ blendMode: "NORMAL", type: "SOLID", color: white }],
          absoluteBoundingBox: { x: 0, y: 0, width: 1440, height: 400 },
          names: {
            "fills/0/color": { token: "surface/page" },
            itemSpacing: { token: "space/gap" },
            paddingLeft: { token: "space/inset" },
          },
          children: [
            {
              id: "1:2",
              name: "Title",
              type: "TEXT",
              characters: "Hello",
              style: {
                fontFamily: "Inter",
                fontWeight: 700,
                fontSize: 48,
                lineHeightPx: 58.09,
                lineHeightUnit: "INTRINSIC_%",
              },
              fills: [{ type: "SOLID", color: { r: 0.1, g: 0.1, b: 0.1, a: 1 } }],
              absoluteBoundingBox: { x: 32, y: 32, width: 200, height: 58 },
              names: { style: { token: "Heading/1" } },
            },
            {
              id: "1:3",
              name: "Button",
              type: "INSTANCE",
              componentId: "4:2",
              overrides: [{ id: "I1:3;4:3", overriddenFields: ["characters"] }],
              component: { name: "Button", variant: "State=Default" },
              changes: [{ layer: "I1:3;4:3", name: "Label", values: { characters: "Start" } }],
            },
            { id: "1:4", name: "Logo", type: "VECTOR", fills: [{ type: "SOLID", color: black }] },
            {
              id: "1:5",
              name: "Photo",
              type: "RECTANGLE",
              fills: [{ type: "IMAGE", scaleMode: "FILL", imageRef: "abc123" }],
            },
          ],
        },
      ],
      widths: [{ layer: "1:1", width: "Desktop" }],
      tokens: [
        {
          name: "Heading/1",
          category: "Text styles",
          type: "typography",
          value: {
            fontName: { family: "Inter", style: "Bold" },
            fontSize: 48,
            lineHeight: { unit: "AUTO" },
          },
        },
        {
          name: "black",
          category: "Colors",
          type: "color",
          tier: "primitive",
          collection: "Primitives",
          scopes: [],
          value: black,
        },
        {
          name: "space/gap",
          category: "Spacing",
          type: "dimension",
          tier: "primitive",
          collection: "Primitives",
          scopes: ["ALL_SCOPES"],
          value: 16,
        },
        {
          name: "space/inset",
          category: "Spacing",
          type: "dimension",
          tier: "primitive",
          collection: "Primitives",
          scopes: ["ALL_SCOPES"],
          value: 32,
        },
        {
          name: "surface/page",
          category: "Colors",
          type: "color",
          tier: "semantic",
          collection: "Semantic",
          scopes: ["FRAME_FILL"],
          values: { Light: { token: "white" }, Dark: { token: "black" } },
        },
        {
          name: "white",
          category: "Colors",
          type: "color",
          tier: "primitive",
          collection: "Primitives",
          scopes: [],
          value: white,
        },
      ],
      components: [
        {
          id: "4:1",
          name: "Button",
          type: "COMPONENT_SET",
          children: [
            {
              id: "4:2",
              name: "State=Default",
              type: "COMPONENT",
              children: [
                { id: "4:3", name: "Label", type: "TEXT", characters: "Button", style: label },
              ],
            },
            {
              id: "4:4",
              name: "State=Hover",
              type: "COMPONENT",
              children: [
                { id: "4:5", name: "Label", type: "TEXT", characters: "Button", style: label },
              ],
            },
          ],
        },
      ],
      images: [{ layer: "1:4" }],
      pictures: [{ hash: "abc123" }],
      unread: [],
      lacks: ['where the width "Mobile" starts, in pixels'],
      collections: [
        {
          id: "VariableCollectionId:3:0",
          name: "Semantic",
          modes: ["Light", "Dark"],
          variables: [
            {
              id: "VariableID:3:1",
              name: "surface/page",
              type: "COLOR",
              scopes: ["FRAME_FILL"],
              values: { Light: alias("VariableID:3:2"), Dark: alias("VariableID:3:5") },
            },
          ],
        },
        {
          id: "VariableCollectionId:3:8",
          name: "Primitives",
          modes: ["Mode 1"],
          variables: [
            {
              id: "VariableID:3:2",
              name: "white",
              type: "COLOR",
              scopes: [],
              values: { "Mode 1": white },
            },
            {
              id: "VariableID:3:5",
              name: "black",
              type: "COLOR",
              scopes: [],
              values: { "Mode 1": black },
            },
            {
              id: "VariableID:3:3",
              name: "space/gap",
              type: "FLOAT",
              scopes: ["ALL_SCOPES"],
              values: { "Mode 1": 16 },
            },
            {
              id: "VariableID:3:4",
              name: "space/inset",
              type: "FLOAT",
              scopes: ["ALL_SCOPES"],
              values: { "Mode 1": 32 },
            },
          ],
        },
      ],
      styles: [
        {
          id: "S:s51,5:1",
          name: "Heading/1",
          type: "TEXT",
          values: {
            fontName: { family: "Inter", style: "Bold" },
            fontSize: 48,
            lineHeight: { unit: "AUTO" },
          },
        },
      ],
    },
    more: ["2:1"],
  });
});
