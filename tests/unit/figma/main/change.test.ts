// The unit tests of how the plugin main makes a step's changes, on a double of a Figma file.
import { expect, test } from "bun:test";
import { changedOf } from "../../../../figma/src/main/change";
import type { Change } from "../../../../plugins/utsushi/protocol";
import { changedFileOf, type HeldCollection, type HeldVariable, type Layer } from "../changes";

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
    "the file holds no variable or collection of the id VariableID:8:8",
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
  ).rejects.toThrow("the file holds no variable or collection of the id VariableID:8:8");
  expect([...file.variables.keys()]).toEqual([]);
});
