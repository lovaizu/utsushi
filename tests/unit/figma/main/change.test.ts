// The unit tests of how the plugin main makes a step's changes, on a double of a Figma file.
import { expect, test } from "bun:test";
import { changedOf } from "../../../../figma/src/main/change";
import type { Change } from "../../../../plugins/utsushi/protocol";
import {
  changedFileOf,
  type HeldCollection,
  type HeldStyle,
  type HeldVariable,
  type Layer,
} from "../changes";

const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const FILL = { type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 1 };
const HERO: Layer = { id: "1:1", type: "FRAME", fills: [FILL], strokes: [], itemSpacing: 16 };
const PRIMITIVES: HeldCollection = {
  id: "VariableCollectionId:3:0",
  name: "Primitives",
  modes: [
    { modeId: "3:0", name: "Light" },
    { modeId: "3:9", name: "Dark" },
  ],
};
const SPACE: HeldVariable = {
  id: "VariableID:3:1",
  name: "space/m",
  type: "FLOAT",
  collection: "VariableCollectionId:3:0",
  valuesByMode: { "3:0": 16 },
  scopes: ["GAP"],
};

const COLLECTION: Change = { change: "collection", ref: "colors", name: "Colors" };
const WHITE_VARIABLE: Change = {
  change: "variable",
  ref: "white",
  collection: "colors",
  name: "white",
  type: "COLOR",
  value: WHITE,
  scopes: [],
};
const PAGE_VARIABLE: Change = {
  change: "variable",
  ref: "surface/page",
  collection: "VariableCollectionId:3:0",
  name: "surface/page",
  type: "COLOR",
  value: { alias: "white" },
  scopes: ["FRAME_FILL"],
};

test("Given a file, when the server asks a step that makes a collection, a variable, one that stands for it in a collection of two modes, and ties a fill and a gap, then the plugin main makes each, closes Figma's undo before and after, and gives what it made by each ref", async () => {
  const file = changedFileOf({ layers: [HERO], variables: [SPACE], collections: [PRIMITIVES] });

  const made = await changedOf(file.figma, [
    COLLECTION,
    WHITE_VARIABLE,
    PAGE_VARIABLE,
    { change: "bind", layer: "1:1", field: "fills/0", variable: "surface/page" },
    { change: "bind", layer: "1:1", field: "itemSpacing", variable: "VariableID:3:1" },
  ]);

  expect(made).toEqual({
    made: {
      colors: "VariableCollectionId:9:1",
      white: "VariableID:9:2",
      "surface/page": "VariableID:9:3",
    },
  });
  expect(file.collections.get("VariableCollectionId:9:1")?.name).toBe("Colors");
  expect(file.variables.get("VariableID:9:2")).toEqual({
    id: "VariableID:9:2",
    name: "white",
    type: "COLOR",
    collection: "VariableCollectionId:9:1",
    valuesByMode: { "9:1": WHITE },
    scopes: [],
  });
  expect(file.variables.get("VariableID:9:3")).toEqual({
    id: "VariableID:9:3",
    name: "surface/page",
    type: "COLOR",
    collection: "VariableCollectionId:3:0",
    valuesByMode: {
      "3:0": { type: "VARIABLE_ALIAS", id: "VariableID:9:2" },
      "3:9": { type: "VARIABLE_ALIAS", id: "VariableID:9:2" },
    },
    scopes: ["FRAME_FILL"],
  });
  expect(file.layers.get("1:1")).toEqual({
    ...HERO,
    fills: [
      { ...FILL, boundVariables: { color: { type: "VARIABLE_ALIAS", id: "VariableID:9:3" } } },
    ],
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
  });
  expect(file.commits()).toBe(2);
});

test("Given a fill and a gap tied to variables, when the server asks a step that sets each back, then the plugin main unties each and gives it the value asked", async () => {
  const tied: Layer = {
    ...HERO,
    fills: [
      { ...FILL, boundVariables: { color: { type: "VARIABLE_ALIAS", id: "VariableID:9:3" } } },
    ],
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
  };
  const file = changedFileOf({ layers: [tied] });

  await changedOf(file.figma, [
    { change: "set", layer: "1:1", field: "fills/0", value: { r: 0, g: 0, b: 1, a: 0.5 } },
    { change: "set", layer: "1:1", field: "itemSpacing", value: 12 },
  ]);

  expect(file.layers.get("1:1")).toEqual({
    ...HERO,
    fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 1 }, opacity: 0.5 }],
    itemSpacing: 12,
    boundVariables: {},
  });
});

test("Given a variable and a collection that a step made, when the server asks a step that removes them, then the plugin main removes each", async () => {
  const file = changedFileOf({ layers: [], variables: [SPACE], collections: [PRIMITIVES] });

  expect(
    await changedOf(file.figma, [
      { change: "remove", id: "VariableID:3:1" },
      { change: "remove", id: "VariableCollectionId:3:0" },
    ]),
  ).toEqual({ made: {} });
  expect([...file.variables.keys(), ...file.collections.keys()]).toEqual([]);
});

test("Given a gap tied to a variable of the file, when Figma refuses a later change of the step, then the plugin main takes back each change made before it, the gap tied again to that variable, and throws what Figma said", async () => {
  const tied: Layer = {
    ...HERO,
    paddingTop: 8,
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
  };
  const file = changedFileOf({ layers: [tied], variables: [SPACE], refuses: "paddingTop" });

  await expect(
    changedOf(file.figma, [
      COLLECTION,
      WHITE_VARIABLE,
      { change: "bind", layer: "1:1", field: "fills/0", variable: "white" },
      { change: "set", layer: "1:1", field: "itemSpacing", value: 20 },
      { change: "bind", layer: "1:1", field: "paddingTop", variable: "VariableID:3:1" },
    ]),
  ).rejects.toThrow("in setBoundVariable: can't tie paddingTop");
  expect(file.layers.get("1:1")).toEqual({
    ...tied,
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
  });
  expect([...file.variables.keys()]).toEqual(["VariableID:3:1"]);
  expect([...file.collections.keys()]).toEqual([]);
});

test("Given a gap that a step ties to a variable of the file, then to one that it makes, when Figma refuses a later change of the step, then the plugin main takes back each change last first, the gap tied again to the variable it was tied to before the step", async () => {
  const tied: Layer = {
    ...HERO,
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:2" } },
  };
  const before: HeldVariable = { ...SPACE, id: "VariableID:3:2", name: "space/s" };
  const file = changedFileOf({
    layers: [tied],
    variables: [SPACE, before],
    collections: [PRIMITIVES],
    refuses: "paddingTop",
  });

  await expect(
    changedOf(file.figma, [
      { change: "bind", layer: "1:1", field: "itemSpacing", variable: "VariableID:3:1" },
      {
        ...WHITE_VARIABLE,
        ref: "space/l",
        name: "space/l",
        collection: "VariableCollectionId:3:0",
        type: "FLOAT",
        value: 16,
      },
      { change: "bind", layer: "1:1", field: "itemSpacing", variable: "space/l" },
      { change: "bind", layer: "1:1", field: "paddingTop", variable: "VariableID:3:1" },
    ]),
  ).rejects.toThrow("in setBoundVariable: can't tie paddingTop");
  expect(file.layers.get("1:1")).toEqual({
    ...HERO,
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:3:2" } },
  });
  expect([...file.variables.keys()]).toEqual(["VariableID:3:1", "VariableID:3:2"]);
});

test("Given a gap tied to no variable, when Figma refuses a later change of the step, then the plugin main unties the gap it tied and gives it its value again", async () => {
  const file = changedFileOf({ layers: [HERO], variables: [SPACE], refuses: "paddingTop" });

  await expect(
    changedOf(file.figma, [
      { change: "bind", layer: "1:1", field: "itemSpacing", variable: "VariableID:3:1" },
      { change: "bind", layer: "1:1", field: "paddingTop", variable: "VariableID:3:1" },
    ]),
  ).rejects.toThrow("can't tie paddingTop");
  expect(file.layers.get("1:1")).toEqual({ ...HERO, boundVariables: {} });
});

test.each([
  [
    "a layer that the file doesn't hold",
    { change: "bind", layer: "9:9", field: "itemSpacing", variable: "VariableID:3:1" },
    "the file holds no layer of the id 9:9",
  ],
  [
    "a page in place of a layer",
    { change: "bind", layer: "0:1", field: "itemSpacing", variable: "VariableID:3:1" },
    "the file holds no layer of the id 0:1",
  ],
  [
    "a variable that's neither made nor held",
    { change: "bind", layer: "1:1", field: "itemSpacing", variable: "space/l" },
    'no variable is made or held under "space/l"',
  ],
  [
    "a collection that's neither made nor held",
    { ...WHITE_VARIABLE, collection: "colors" },
    'no collection is made or held under "colors"',
  ],
  [
    "a removal of what the file doesn't hold",
    { change: "remove", id: "VariableID:8:8" },
    "the file holds no variable, collection, or style of the id VariableID:8:8",
  ],
  [
    "a style that's neither made nor held",
    { change: "apply", layer: "1:1", style: "heading" },
    'no style is made or held under "heading"',
  ],
] as Array<[string, Change, string]>)(
  "Given a change that names %s, when the server asks the step, then the plugin main throws, naming it, with nothing made",
  async (_, change, said) => {
    const file = changedFileOf({ layers: [HERO], variables: [SPACE] });

    await expect(changedOf(file.figma, [change])).rejects.toThrow(said);
    expect([...file.variables.keys()]).toEqual(["VariableID:3:1"]);
  },
);

test("Given a step that removes a variable, then what the file doesn't hold, when the server asks it, then the plugin main throws, and the variable stays removed, as Figma can't make it again", async () => {
  const file = changedFileOf({ layers: [], variables: [SPACE] });

  await expect(
    changedOf(file.figma, [
      { change: "remove", id: "VariableID:3:1" },
      { change: "remove", id: "VariableID:8:8" },
    ]),
  ).rejects.toThrow("the file holds no variable, collection, or style of the id VariableID:8:8");
  expect([...file.variables.keys()]).toEqual([]);
});

const BOLD = { family: "Inter", style: "Bold" };
const REGULAR = { family: "Inter", style: "Regular" };
const LINE = { unit: "AUTO" };
const SPACING = { unit: "PERCENT", value: 0 };

// A text of Inter Bold at 48 pixels, of a list spacing of 12, whose punctuation and list markers
// hang, and whose lines Figma balances, as the Plugin API gives it.
const TITLE: Layer = {
  id: "1:2",
  type: "TEXT",
  characters: "Hello",
  fontName: BOLD,
  fontSize: 48,
  lineHeight: LINE,
  letterSpacing: SPACING,
  paragraphSpacing: 0,
  paragraphIndent: 0,
  textCase: "ORIGINAL",
  textDecoration: "NONE",
  leadingTrim: "NONE",
  listSpacing: 12,
  hangingPunctuation: true,
  hangingList: true,
  textWrapStyle: "BALANCE",
  textStyleId: "",
};
const SHADOW = { type: "DROP_SHADOW", radius: 4, visible: true };
const CARD: Layer = { ...HERO, id: "1:5", effects: [SHADOW], effectStyleId: "" };
const SIZE: HeldVariable = { ...SPACE, id: "VariableID:6:1", name: "font/size/xl" };

// A text style of the file of Inter Regular, and an effect style of the file of SHADOW.
const BODY_STYLE: HeldStyle = {
  id: "S:body,5:3",
  name: "body",
  type: "TEXT",
  values: { fontName: REGULAR },
  boundVariables: {},
};
const RAISED_STYLE: HeldStyle = {
  id: "S:raised,5:4",
  name: "raised",
  type: "EFFECT",
  values: { effects: [SHADOW] },
  boundVariables: {},
};

const HEADING: Change = {
  change: "text-style",
  ref: "heading",
  name: "heading/1",
  layer: "1:2",
  variables: { fontSize: "VariableID:6:1" },
};
const RAISED: Change = {
  change: "effect-style",
  ref: "raised",
  name: "shadow/raised",
  layer: "1:5",
};

function applied(layer: string, style: string): Change {
  return { change: "apply", layer, style };
}

test("Given a title, a card of a shadow, and a text style and an effect style of the file, when the server asks a styles step that makes a text style of the title tying its size to a variable and an effect style of the card's shadow, and gives each style to a layer, then the plugin main loads each font, makes each, and gives what it made by each ref", async () => {
  const subtitle: Layer = { ...TITLE, id: "1:4" };
  const body: Layer = { ...TITLE, id: "1:3", fontName: REGULAR };
  const file = changedFileOf({
    layers: [TITLE, subtitle, body, CARD, HERO],
    variables: [SIZE],
    styles: [BODY_STYLE, RAISED_STYLE],
  });

  const made = await changedOf(file.figma, [
    HEADING,
    RAISED,
    applied("1:4", "heading"),
    applied("1:1", "raised"),
    applied("1:3", "S:body,5:3"),
    applied("1:5", "S:raised,5:4"),
  ]);

  expect(made).toEqual({ made: { heading: "S:1,", raised: "S:2," } });
  expect(file.styles.get("S:1,")).toEqual({
    id: "S:1,",
    name: "heading/1",
    type: "TEXT",
    values: {
      fontName: BOLD,
      fontSize: 48,
      lineHeight: LINE,
      letterSpacing: SPACING,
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
    boundVariables: { fontSize: { type: "VARIABLE_ALIAS", id: "VariableID:6:1" } },
  });
  expect(file.styles.get("S:2,")).toEqual({
    id: "S:2,",
    name: "shadow/raised",
    type: "EFFECT",
    values: { effects: [SHADOW] },
    boundVariables: {},
  });
  expect(["1:4", "1:3"].map((id) => file.layers.get(id)?.textStyleId)).toEqual([
    "S:1,",
    "S:body,5:3",
  ]);
  expect(["1:1", "1:5"].map((id) => file.layers.get(id)?.effectStyleId)).toEqual([
    "S:2,",
    "S:raised,5:4",
  ]);
  expect(file.loaded).toEqual([BOLD, REGULAR]);
  expect(file.commits()).toBe(2);
});

test("Given an empty title and an empty text, when the server asks a step that makes a text style of the title and gives it to the text, then the plugin main loads the font of each and makes the step", async () => {
  const empty: Layer = { ...TITLE, characters: "" };
  const other: Layer = { ...TITLE, id: "1:4", characters: "", fontName: REGULAR };
  const file = changedFileOf({ layers: [empty, other], variables: [SIZE] });

  const made = await changedOf(file.figma, [HEADING, applied("1:4", "heading")]);

  expect(made).toEqual({ made: { heading: "S:1," } });
  expect(file.layers.get("1:4")?.textStyleId).toBe("S:1,");
  expect(file.loaded).toEqual([BOLD, REGULAR]);
});

test("Given a title of a font that Figma lacks, when the server asks a step that makes a text style of it, then the plugin main answers the font, with nothing made and Figma's undo untouched", async () => {
  const file = changedFileOf({ layers: [TITLE], variables: [SIZE], fonts: [REGULAR] });

  expect(await changedOf(file.figma, [HEADING])).toEqual({ fontsMissing: ["Inter Bold"] });
  expect([...file.styles.keys()]).toEqual([]);
  expect(file.loaded).toEqual([]);
  expect(file.commits()).toBe(0);
});

test("Given a text style of the file of a font that Figma lacks, when the server asks a step that gives it to a text of a font that Figma has, then the plugin main answers the style's font, with the text as it was", async () => {
  const file = changedFileOf({ layers: [TITLE], styles: [BODY_STYLE], fonts: [BOLD] });

  expect(await changedOf(file.figma, [applied("1:2", "S:body,5:3")])).toEqual({
    fontsMissing: ["Inter Regular"],
  });
  expect(file.layers.get("1:2")?.textStyleId).toBe("");
});

test("Given a text and a frame of styles of the file, when the server asks a step that leaves each with no style, then the plugin main leaves them with none", async () => {
  const styled: Layer = { ...TITLE, textStyleId: "S:body,5:3" };
  const raised: Layer = { ...CARD, effectStyleId: "S:raised,5:4" };
  const file = changedFileOf({ layers: [styled, raised], styles: [BODY_STYLE, RAISED_STYLE] });

  await changedOf(file.figma, [
    { change: "detach", layer: "1:2", type: "TEXT" },
    { change: "detach", layer: "1:5", type: "EFFECT" },
  ]);

  expect(file.layers.get("1:2")?.textStyleId).toBe("");
  expect(file.layers.get("1:5")?.effectStyleId).toBe("");
  expect(file.loaded).toEqual([BOLD]);
});

test("Given a text of a style of the file and a card of none, when Figma fails at a later change of a styles step, then the plugin main gives each layer its style again and removes each style it made, and throws", async () => {
  const subtitle: Layer = { ...TITLE, id: "1:4", textStyleId: "S:body,5:3" };
  const file = changedFileOf({
    layers: [TITLE, subtitle, CARD],
    variables: [SIZE],
    styles: [BODY_STYLE],
  });

  await expect(
    changedOf(file.figma, [
      HEADING,
      RAISED,
      applied("1:4", "heading"),
      applied("1:5", "raised"),
      applied("1:2", "S:gone,5:9"),
    ]),
  ).rejects.toThrow('no style is made or held under "S:gone,5:9"');
  expect(file.layers.get("1:4")?.textStyleId).toBe("S:body,5:3");
  expect(file.layers.get("1:5")?.effectStyleId).toBe("");
  expect([...file.styles.keys()]).toEqual(["S:body,5:3"]);
});

test("Given a size that Figma refuses to tie to a text style, when the server asks a step that makes the style, then the plugin main removes the style and throws what Figma said", async () => {
  const file = changedFileOf({ layers: [TITLE], variables: [SIZE], refuses: "fontSize" });

  await expect(changedOf(file.figma, [HEADING])).rejects.toThrow(
    "in setBoundVariable: can't tie fontSize",
  );
  expect([...file.styles.keys()]).toEqual([]);
});

test("Given a style that a step made, when the server asks a step that removes it, then the plugin main removes it", async () => {
  const file = changedFileOf({ layers: [], styles: [RAISED_STYLE] });

  expect(await changedOf(file.figma, [{ change: "remove", id: "S:raised,5:4" }])).toEqual({
    made: {},
  });
  expect([...file.styles.keys()]).toEqual([]);
});

test("Given a text style made of a layer that the file doesn't hold, when the server asks the step, then the plugin main throws, naming the layer, with nothing made", async () => {
  const file = changedFileOf({ layers: [], variables: [SIZE] });

  await expect(changedOf(file.figma, [{ ...HEADING, layer: "9:9" }])).rejects.toThrow(
    "the file holds no layer of the id 9:9",
  );
  expect([...file.styles.keys()]).toEqual([]);
});
