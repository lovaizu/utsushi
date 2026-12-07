// The unit tests of what the plugin main captures of the layers that the server asks for, on a
// double of a Figma file.
import { expect, test } from "bun:test";
import { captureOf } from "../../../../figma/src/main/capture";
import { figmaOf, type Shape } from "../file";

const TITLE = { id: "1:2", name: "Title", type: "TEXT" };
const HERO: Shape = { id: "1:1", name: "Hero / Desktop", type: "FRAME", children: [TITLE] };
const MOBILE: Shape = { id: "2:1", name: "Hero / Mobile", type: "FRAME" };
const HOME = { id: "0:1", name: "Home", children: [HERO, MOBILE] };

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

test("Given a text inside a frame, when the server asks a capture of it, then the plugin main names the frame as the layer at the top of the page that holds it", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  const answer = await captureOf(figma, ["1:2"]);

  expect("capture" in answer && answer.capture.layers.map(({ id, top }) => [id, top])).toEqual([
    ["1:2", "1:1"],
  ]);
});

test("Given a frame on a page that isn't shown, when the server asks a capture of it, then the plugin main captures the frames of that page", async () => {
  const other = {
    id: "0:2",
    name: "Other",
    children: [{ id: "3:1", name: "Card", type: "FRAME" }],
  };
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME, other] });

  const answer = await captureOf(figma, ["3:1"]);

  expect("capture" in answer && answer.capture.page).toEqual({
    id: "0:2",
    name: "Other",
    frames: [{ id: "3:1", name: "Card" }],
  });
});

test("Given a layer selected, when the server asks a capture with no layers, then the plugin main captures the layer selected", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [{ id: "2:1", name: "Hero / Mobile" }],
    pages: [HOME],
  });

  const answer = await captureOf(figma, []);

  expect("capture" in answer && answer.capture.layers.map(({ id }) => id)).toEqual(["2:1"]);
});

test("Given no layer selected, when the server asks a capture with no layers, then the plugin main captures no layer, on the page shown", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [], pages: [HOME] });

  const answer = await captureOf(figma, []);

  expect("capture" in answer && [answer.capture.layers, answer.capture.page.id]).toEqual([
    [],
    "0:1",
  ]);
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

  const answer = await captureOf(figma, ["1:1"]);

  expect(
    "capture" in answer &&
      answer.capture.components.map((each) => (each as { document: { id: string } }).document.id),
  ).toEqual(["4:1", "5:1"]);
});

test("Given a use of a component selected, whose component Figma doesn't give, when the server asks a capture of it, then the plugin main captures no component", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [{ id: "1:3", name: "Gone", type: "INSTANCE" }] }],
  });

  const answer = await captureOf(figma, ["1:3"]);

  expect("capture" in answer && answer.capture.components).toEqual([]);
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
        listSpacing: 0,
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

  const answer = await captureOf(figma, ["1:1"]);

  expect(
    "capture" in answer && {
      variables: answer.capture.variables,
      collections: answer.capture.collections,
      styles: answer.capture.styles,
      modes: answer.capture.modes,
    },
  ).toEqual({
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
        },
        boundVariables: { fontSize: alias },
      },
      {
        key: "s2",
        name: "Shadow/sm",
        type: "EFFECT",
        values: { effects: [{ type: "DROP_SHADOW", radius: 4 }] },
        boundVariables: {},
      },
    ],
    modes: '{"form":1,"modes":[]}',
  });
});
