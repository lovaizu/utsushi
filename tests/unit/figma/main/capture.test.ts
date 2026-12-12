// The unit tests of what the plugin main captures of the layers that the server asks for, on a
// double of a Figma file.
import { expect, test } from "bun:test";
import { captureOf } from "../../../../figma/src/main/capture";
import { figmaOf, type Shape } from "../file";

// A title trimmed to its cap height, whose punctuation hangs, whose list markers don't, and whose
// lines Figma balances.
const TITLE = {
  id: "1:2",
  name: "Title",
  type: "TEXT",
  leadingTrim: "CAP_HEIGHT",
  hangingPunctuation: true,
  hangingList: false,
  textWrapStyle: "BALANCE",
};
const HERO: Shape = { id: "1:1", name: "Hero / Desktop", type: "FRAME", children: [TITLE] };
const MOBILE: Shape = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
const HOME = { id: "0:1", name: "Home", children: [HERO, MOBILE] };
const HOME_PAGE = {
  id: "0:1",
  name: "Home",
  frames: [
    { id: "1:1", name: "Hero / Desktop" },
    { id: "2:1", name: "Hero / Mobile" },
  ],
};
// What a capture holds of a file with no variable, no style, and no modes kept.
const NONE = { components: [], variables: [], collections: [], styles: [], modes: "" };

test("Given a frame on the page shown, when the server asks a capture of it, then the plugin main captures the file, the page with its frames, and the frame's export as Figma gives it", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  expect(await captureOf(figma, ["1:1"])).toEqual({
    capture: {
      file: "Landing page",
      page: {
        id: "0:1",
        name: "Home",
        frames: [
          { id: "1:1", name: "Hero / Desktop" },
          { id: "2:1", name: "Hero / Mobile" },
        ],
      },
      layers: [
        {
          id: "1:1",
          top: "1:1",
          json: {
            document: {
              id: "1:1",
              name: "Hero / Desktop",
              type: "FRAME",
              children: [{ id: "1:2", name: "Title", type: "TEXT", children: undefined }],
            },
          },
        },
      ],
      components: [],
      variables: [],
      collections: [],
      styles: [],
      modes: "",
    },
  });
});

test("Given a text inside a frame, when the server asks a capture of it, then the plugin main names the frame as the layer at the top of the page that holds it, and captures the text's vertical trim, hanging punctuation, hanging list, and text wrap", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  expect(await captureOf(figma, ["1:2"])).toEqual({
    capture: {
      file: "Landing page",
      page: HOME_PAGE,
      layers: [
        {
          id: "1:2",
          top: "1:1",
          leadingTrim: "CAP_HEIGHT",
          hangingPunctuation: true,
          hangingList: false,
          textWrapStyle: "BALANCE",
          json: { document: { id: "1:2", name: "Title", type: "TEXT", children: undefined } },
        },
      ],
      ...NONE,
    },
  });
});

test("Given a text whose characters hold more than one vertical trim, when the server asks a capture of it, then the plugin main captures its trim as MIXED", async () => {
  const mixed = { ...TITLE, leadingTrim: Symbol("mixed") };
  const page = { ...HOME, children: [{ ...HERO, children: [mixed] }, MOBILE] };
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [page] });

  expect(await captureOf(figma, ["1:2"])).toEqual({
    capture: {
      file: "Landing page",
      page: HOME_PAGE,
      layers: [
        {
          id: "1:2",
          top: "1:1",
          leadingTrim: "MIXED",
          hangingPunctuation: true,
          hangingList: false,
          textWrapStyle: "BALANCE",
          json: { document: { id: "1:2", name: "Title", type: "TEXT", children: undefined } },
        },
      ],
      ...NONE,
    },
  });
});

test("Given a text whose characters hold more than one text wrap, when the server asks a capture of it, then the plugin main captures its wrap as MIXED", async () => {
  const mixed = { ...TITLE, textWrapStyle: Symbol("mixed") };
  const page = { ...HOME, children: [{ ...HERO, children: [mixed] }, MOBILE] };
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [page] });

  expect(await captureOf(figma, ["1:2"])).toEqual({
    capture: {
      file: "Landing page",
      page: HOME_PAGE,
      layers: [
        {
          id: "1:2",
          top: "1:1",
          leadingTrim: "CAP_HEIGHT",
          hangingPunctuation: true,
          hangingList: false,
          textWrapStyle: "MIXED",
          json: { document: { id: "1:2", name: "Title", type: "TEXT", children: undefined } },
        },
      ],
      ...NONE,
    },
  });
});

test("Given a frame on a page that isn't loaded, when the server asks a capture of it, then the plugin main loads that page and captures its frames", async () => {
  const other = {
    id: "0:2",
    name: "Other",
    children: [{ id: "3:1", name: "Card", type: "FRAME" }],
  };
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME, other] });

  expect(await captureOf(figma, ["3:1"])).toEqual({
    capture: {
      file: "Landing page",
      page: { id: "0:2", name: "Other", frames: [{ id: "3:1", name: "Card" }] },
      layers: [
        {
          id: "3:1",
          top: "3:1",
          json: { document: { id: "3:1", name: "Card", type: "FRAME", children: undefined } },
        },
      ],
      ...NONE,
    },
  });
});

test("Given a layer selected, when the server asks a capture with no layers, then the plugin main captures the layer selected", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [{ id: "2:1", name: "Hero / Mobile" }],
    pages: [HOME],
  });

  expect(await captureOf(figma, [])).toEqual({
    capture: {
      file: "Landing page",
      page: HOME_PAGE,
      layers: [
        {
          id: "2:1",
          top: "2:1",
          json: {
            document: { id: "2:1", name: "Hero / Mobile", type: "FRAME", children: undefined },
          },
        },
      ],
      ...NONE,
    },
  });
});

test("Given no layer selected, when the server asks a capture with no layers, then the plugin main captures no layer, on the page shown", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  expect(await captureOf(figma, [])).toEqual({
    capture: { file: "Landing page", page: HOME_PAGE, layers: [], ...NONE },
  });
});

test("Given a layer that the file no longer holds and a page, when the server asks a capture of them and a frame, then the plugin main answers the ids of both in place of a capture", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  expect(await captureOf(figma, ["1:9", "1:1", "0:1"])).toEqual({ missing: ["1:9", "0:1"] });
});

test("Given a frame with a use of a variant whose component set uses another component, when the server asks a capture of the frame, then the plugin main captures the set and the other component, each once", async () => {
  const icon: Shape = { id: "5:1", name: "Icon", type: "COMPONENT" };
  const set: Shape = {
    id: "4:1",
    name: "Button",
    type: "COMPONENT_SET",
    children: [
      {
        id: "4:2",
        name: "State=Default",
        type: "COMPONENT",
        children: [{ id: "4:3", name: "Icon", type: "INSTANCE", main: "5:1" }],
      },
      { id: "4:4", name: "State=Hover", type: "COMPONENT" },
    ],
  };
  const card: Shape = {
    id: "1:1",
    name: "Card",
    type: "FRAME",
    children: [
      { id: "1:3", name: "Button", type: "INSTANCE", main: "4:2" },
      { id: "1:4", name: "Button", type: "INSTANCE", main: "4:4" },
    ],
  };
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [
      { id: "0:1", name: "Home", children: [card] },
      { id: "0:2", name: "Parts", children: [set, icon] },
    ],
  });

  expect(await captureOf(figma, ["1:1"])).toEqual({
    capture: {
      file: "Landing page",
      page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Card" }] },
      layers: [
        {
          id: "1:1",
          top: "1:1",
          json: {
            document: {
              id: "1:1",
              name: "Card",
              type: "FRAME",
              children: [
                { id: "1:3", name: "Button", type: "INSTANCE", children: undefined },
                { id: "1:4", name: "Button", type: "INSTANCE", children: undefined },
              ],
            },
          },
        },
      ],
      components: [
        {
          document: {
            id: "4:1",
            name: "Button",
            type: "COMPONENT_SET",
            children: [
              {
                id: "4:2",
                name: "State=Default",
                type: "COMPONENT",
                children: [{ id: "4:3", name: "Icon", type: "INSTANCE", children: undefined }],
              },
              { id: "4:4", name: "State=Hover", type: "COMPONENT", children: undefined },
            ],
          },
        },
        { document: { id: "5:1", name: "Icon", type: "COMPONENT", children: undefined } },
      ],
      variables: [],
      collections: [],
      styles: [],
      modes: "",
    },
  });
});

test("Given a use of a component selected, whose component Figma doesn't give, when the server asks a capture of it, then the plugin main captures no component", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [{ id: "1:3", name: "Gone", type: "INSTANCE" }] }],
  });

  expect(await captureOf(figma, ["1:3"])).toEqual({
    capture: {
      file: "Landing page",
      page: { id: "0:1", name: "Home", frames: [{ id: "1:3", name: "Gone" }] },
      layers: [
        {
          id: "1:3",
          top: "1:3",
          json: { document: { id: "1:3", name: "Gone", type: "INSTANCE", children: undefined } },
        },
      ],
      ...NONE,
    },
  });
});

test("Given a file with a variable, its collection, a text style, an effect style, and kept modes, when the server asks a capture, then the plugin main captures each by the fields of the protocol", async () => {
  const alias = { type: "VARIABLE_ALIAS", id: "V:1" };
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [HOME],
    variables: [
      {
        id: "V:1",
        name: "font/size/xl",
        key: "k1",
        resolvedType: "FLOAT",
        variableCollectionId: "C",
        scopes: ["FONT_SIZE"],
        valuesByMode: { m: 48 },
      },
    ],
    collections: [
      {
        id: "C",
        name: "Type",
        defaultModeId: "m",
        modes: [{ modeId: "m", name: "Mode 1", parentModeId: null }],
      },
    ],
    textStyles: [
      {
        id: "S:s1,",
        key: "s1",
        name: "Heading/1",
        type: "TEXT",
        fontName: { family: "Inter", style: "Bold" },
        fontSize: 48,
        lineHeight: { unit: "AUTO" },
        letterSpacing: { unit: "PERCENT", value: 0 },
        paragraphSpacing: 0,
        paragraphIndent: 0,
        textCase: "ORIGINAL",
        textDecoration: "NONE",
        leadingTrim: "NONE",
        listSpacing: 12,
        hangingPunctuation: true,
        hangingList: true,
        textWrapStyle: "BALANCE",
        boundVariables: { fontSize: alias },
      },
    ],
    effectStyles: [
      {
        id: "S:s2,",
        key: "s2",
        name: "Shadow/sm",
        type: "EFFECT",
        effects: [{ type: "DROP_SHADOW", radius: 4 }],
        boundVariables: {},
      },
    ],
    modes: '{"form":1,"modes":[]}',
  });

  expect(await captureOf(figma, ["1:2"])).toEqual({
    capture: {
      file: "Landing page",
      page: HOME_PAGE,
      layers: [
        {
          id: "1:2",
          top: "1:1",
          leadingTrim: "CAP_HEIGHT",
          hangingPunctuation: true,
          hangingList: false,
          textWrapStyle: "BALANCE",
          json: { document: { id: "1:2", name: "Title", type: "TEXT", children: undefined } },
        },
      ],
      components: [],
      variables: [
        {
          id: "V:1",
          name: "font/size/xl",
          resolvedType: "FLOAT",
          variableCollectionId: "C",
          scopes: ["FONT_SIZE"],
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
          values: {
            fontName: { family: "Inter", style: "Bold" },
            fontSize: 48,
            lineHeight: { unit: "AUTO" },
            letterSpacing: { unit: "PERCENT", value: 0 },
            paragraphSpacing: 0,
            paragraphIndent: 0,
            textCase: "ORIGINAL",
            textDecoration: "NONE",
            leadingTrim: "NONE",
            listSpacing: 12,
            hangingPunctuation: true,
            hangingList: true,
            textWrapStyle: "BALANCE",
          },
          boundVariables: { fontSize: alias },
        },
        {
          id: "S:s2,",
          key: "s2",
          name: "Shadow/sm",
          type: "EFFECT",
          values: { effects: [{ type: "DROP_SHADOW", radius: 4 }] },
          boundVariables: {},
        },
      ],
      modes: '{"form":1,"modes":[]}',
    },
  });
});
