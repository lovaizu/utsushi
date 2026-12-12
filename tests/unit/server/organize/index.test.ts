// The unit tests of the organizer: the order of the steps of a request's turn, which changes keep every value that
// the look rests on, the judgement of a step by its frames' images, and the changes that take a
// step back.
import { expect, test } from "bun:test";
import type { Change } from "../../../../plugins/utsushi/protocol";
import type { Captured } from "../../../../plugins/utsushi/server/design/capture";
import {
  Altering,
  framesOf,
  judged,
  layersOf,
  Order,
  OutOfOrder,
  undoOf,
} from "../../../../plugins/utsushi/server/organize";
import { base64Of } from "../look/png";

const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const BLUE = { r: 0.2, g: 0.4, b: 0.8, a: 1 };

// A capture of the layers `layers`, each inside the frame 1:1 but the frame itself, with the file's
// variable of the id VariableID:3:1, `white`, in a collection of the modes 3:0 and 3:9.
function captured(...layers: Array<Record<string, unknown>>): Captured {
  return {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
    layers: layers.map((document) => ({
      id: document.id as string,
      top: "1:1",
      json: { document, components: {}, componentSets: {}, styles: {} },
    })),
    components: [],
    variables: [
      {
        id: "VariableID:3:1",
        name: "white",
        resolvedType: "COLOR",
        variableCollectionId: "VariableCollectionId:3:0",
        scopes: [],
        valuesByMode: { "3:0": WHITE, "3:9": BLUE },
      },
      {
        id: "VariableID:3:2",
        name: "surface/page",
        resolvedType: "COLOR",
        variableCollectionId: "VariableCollectionId:3:0",
        scopes: ["FRAME_FILL"],
        valuesByMode: { "3:0": { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
      },
      {
        id: "VariableID:4:1",
        name: "lost",
        resolvedType: "COLOR",
        variableCollectionId: "VariableCollectionId:9:9",
        scopes: [],
        valuesByMode: { "9:0": WHITE },
      },
    ],
    collections: [
      {
        id: "VariableCollectionId:3:0",
        name: "Primitives",
        modes: [
          { modeId: "3:0", name: "Light" },
          { modeId: "3:9", name: "Dark" },
        ],
      },
    ],
    styles: [],
    modes: "",
  };
}

const COLLECTION: Change = { change: "collection", ref: "space", name: "Space" };

// A variable that the step makes, of the ref `ref`, holding `value`.
function made(ref: string, value: Extract<Change, { change: "variable" }>["value"]): Change {
  const type = typeof value === "number" ? "FLOAT" : "COLOR";
  return { change: "variable", ref, collection: "space", name: ref, type, value, scopes: [] };
}

function bind(layer: string, field: string, variable: string): Change {
  return { change: "bind", layer, field, variable };
}

const HERO = { id: "1:1", name: "Hero", type: "FRAME", fills: [{ type: "SOLID", color: WHITE }] };

test("Given a turn that took no step, when the organizer checks a step of any kind, then it lets it through", () => {
  const order = new Order();

  expect(() => order.check("components")).not.toThrow();
});

test("Given a turn that took a variables step, when the organizer checks another variables step, then it lets it through", () => {
  const order = new Order();
  order.take("variables");

  expect(() => order.check("variables")).not.toThrow();
});

test("Given a turn that took a styles step, when the organizer checks a variables step, then it refuses, naming the order", () => {
  const order = new Order();
  order.take("styles");

  expect(() => order.check("variables")).toThrow(
    new OutOfOrder(
      "a variables step can't come after the styles step of this turn, as the steps go variables, then styles, then components; take it in the designer's next request",
    ),
  );
});

test("Given a turn that took a components step and then a variables one, when the organizer checks a styles step, then it refuses, naming the components step", () => {
  const order = new Order();
  order.take("components");
  order.take("variables");

  expect(() => order.check("styles")).toThrow(
    new OutOfOrder(
      "a styles step can't come after the components step of this turn, as the steps go variables, then styles, then components; take it in the designer's next request",
    ),
  );
});

test("Given a turn that took a styles step, when the designer's next request starts its turn and the organizer checks a variables step, then it lets it through", () => {
  const order = new Order();
  order.take("styles");
  order.startTurn();

  expect(() => order.check("variables")).not.toThrow();
});

test("Given changes that make variables and tie two fields of one layer and one of another, when the organizer lists the layers they touch, then it gives each layer once, in order", () => {
  const changes = [
    COLLECTION,
    bind("1:2", "fills/0", "a"),
    bind("1:3", "opacity", "b"),
    bind("1:2", "strokes/0", "a"),
  ];

  expect(layersOf(changes)).toEqual(["1:2", "1:3"]);
});

test("Given a step that makes a white variable and ties it to the white fill of a frame and of a layer in it, when the organizer checks it, then it gives the frame once", () => {
  const card = { ...HERO, id: "1:2", name: "Card" };
  const changes = [
    COLLECTION,
    made("white", WHITE),
    bind("1:1", "fills/0", "white"),
    bind("1:2", "fills/0", "white"),
  ];

  expect(framesOf(changes, captured(HERO, card))).toEqual(["1:1"]);
});

test("Given a fill of the file's variable that stands for white in its first mode, when the organizer checks a tie of it to a white fill, then it lets it through", () => {
  expect(framesOf([bind("1:1", "fills/0", "VariableID:3:2")], captured(HERO))).toEqual(["1:1"]);
});

test("Given a fill of blue at half its opacity, when the organizer checks a tie of a variable of that blue at an alpha of a half, then it lets it through", () => {
  const layer = { ...HERO, fills: [{ type: "SOLID", color: BLUE, opacity: 0.5 }] };
  const changes = [COLLECTION, made("blue", { ...BLUE, a: 0.5 }), bind("1:1", "fills/0", "blue")];

  expect(framesOf(changes, captured(layer))).toEqual(["1:1"]);
});

test("Given a white fill, when the organizer checks a tie of a blue variable to it, then it refuses, naming the change and both values", () => {
  const changes = [COLLECTION, made("blue", BLUE), bind("1:1", "fills/0", "blue")];

  expect(() => framesOf(changes, captured(HERO))).toThrow(
    new Altering(
      'change 3 would change fills/0 of the layer 1:1 from { "r": 1, "g": 1, "b": 1, "a": 1 } to { "r": 0.2, "g": 0.4, "b": 0.8, "a": 1 }, the value of the variable "blue"; tie a variable of the same value',
    ),
  );
});

test("Given a gradient fill, when the organizer checks a tie of a variable to it, then it refuses, naming the field", () => {
  const layer = { ...HERO, fills: [{ type: "GRADIENT_LINEAR" }] };

  expect(() => framesOf([bind("1:1", "fills/0", "VariableID:3:1")], captured(layer))).toThrow(
    new Altering(
      "change 1 ties fills/0 of the layer 1:1, which holds no solid paint or number there; tie only a value that the layer holds",
    ),
  );
});

test("Given a layer with no stroke, when the organizer checks a tie of a variable to its first stroke, then it refuses, naming the field", () => {
  expect(() => framesOf([bind("1:1", "strokes/0", "VariableID:3:1")], captured(HERO))).toThrow(
    new Altering(
      "change 1 ties strokes/0 of the layer 1:1, which holds no solid paint or number there; tie only a value that the layer holds",
    ),
  );
});

test("Given a variable of the step that stands for one that the file doesn't hold, such as one of a library, when the organizer checks a tie of it, then it refuses, naming the variable", () => {
  const changes = [COLLECTION, made("a", { alias: "VariableID:8:8" }), bind("1:1", "fills/0", "a")];

  expect(() => framesOf(changes, captured(HERO))).toThrow(
    new Altering(
      'change 3 ties the variable "a", whose value the file doesn\'t hold, as it stands for a variable of another file or, in turn, for itself; tie a variable that holds its value in this file',
    ),
  );
});

test("Given a variable of the file whose collection the file doesn't hold, when the organizer checks a tie of it, then it refuses, naming the variable and the collection", () => {
  expect(() => framesOf([bind("1:1", "fills/0", "VariableID:4:1")], captured(HERO))).toThrow(
    new Altering(
      'change 1 ties the variable "VariableID:4:1", whose value the file doesn\'t hold, as the variable "lost" of the id VariableID:4:1, which gives it its value, lies in the collection VariableCollectionId:9:9, which the file doesn\'t hold; tie a variable of a collection that the file holds',
    ),
  );
});

test("Given two variables of the step that stand for each other, when the organizer checks a tie of one, then it refuses, naming the variable", () => {
  const changes = [
    COLLECTION,
    made("a", { alias: "b" }),
    made("b", { alias: "a" }),
    bind("1:1", "fills/0", "a"),
  ];

  expect(() => framesOf(changes, captured(HERO))).toThrow(
    new Altering(
      'change 4 ties the variable "a", whose value the file doesn\'t hold, as it stands for a variable of another file or, in turn, for itself; tie a variable that holds its value in this file',
    ),
  );
});

test("Given a color variable, when the organizer checks a tie of it to a layer's opacity, then it refuses, naming both values", () => {
  expect(() => framesOf([bind("1:1", "opacity", "VariableID:3:1")], captured(HERO))).toThrow(
    new Altering(
      'change 1 would change opacity of the layer 1:1 from 1 to { "r": 1, "g": 1, "b": 1, "a": 1 }, the value of the variable "VariableID:3:1"; tie a variable of the same value',
    ),
  );
});

test.each([
  ["the gap that Figma's export leaves out at 0", "itemSpacing", {}, 0],
  ["the padding that the layer holds", "paddingLeft", { paddingLeft: 24 }, 24],
  ["the opacity that Figma's export leaves out at 1", "opacity", {}, 1],
  ["a corner of the radius of every corner", "topRightRadius", { cornerRadius: 8 }, 8],
  ["a corner of a layer with no radius", "bottomLeftRadius", {}, 0],
  [
    "a corner of the radii of each corner",
    "bottomRightRadius",
    { cornerRadius: 8, rectangleCornerRadii: [1, 2, 3, 4] },
    3,
  ],
  ["a side of the stroke weight of every side", "strokeLeftWeight", { strokeWeight: 2 }, 2],
  [
    "a side of the stroke weights of each side",
    "strokeTopWeight",
    { strokeWeight: 2, individualStrokeWeights: { top: 4, right: 1, bottom: 1, left: 1 } },
    4,
  ],
])(
  "Given %s, when the organizer checks a tie of a variable of the same number, then it lets it through",
  (_, field, fields, value) => {
    const changes = [COLLECTION, made("n", value), bind("1:1", field, "n")];

    expect(framesOf(changes, captured({ ...HERO, ...fields }))).toEqual(["1:1"]);
  },
);

test("Given a layer whose export holds no stroke weight, when the organizer checks a tie of a variable to it, then it refuses, naming the field", () => {
  const changes = [COLLECTION, made("n", 1), bind("1:1", "strokeWeight", "n")];

  expect(() => framesOf(changes, captured(HERO))).toThrow(
    /^change 3 ties strokeWeight of the layer 1:1, which holds no/,
  );
});

test("Given a gap of 16, when the organizer checks a tie of a variable of 16.000001, which Figma keeps as another number, then it refuses", () => {
  const changes = [COLLECTION, made("n", 16.000001), bind("1:1", "itemSpacing", "n")];

  expect(() => framesOf(changes, captured({ ...HERO, itemSpacing: 16 }))).toThrow(Altering);
});

test("Given a gap of 0.1, when the organizer checks a tie of a variable of 0.1 as Figma keeps it in 32 bits, then it lets it through", () => {
  const changes = [COLLECTION, made("n", Math.fround(0.1)), bind("1:1", "itemSpacing", "n")];

  expect(framesOf(changes, captured({ ...HERO, itemSpacing: 0.1 }))).toEqual(["1:1"]);
});

const PNG = base64Of({ width: 1, height: 1, pixels: [[1, 2, 3, 255]] });
const OTHER = base64Of({ width: 1, height: 1, pixels: [[1, 2, 4, 255]] });

test("Given the same images of two frames before and after a step, when the organizer judges it, then no frame differs", () => {
  const looks = {
    layers: [
      { id: "1:1", png: PNG },
      { id: "2:1", png: OTHER },
    ],
  };

  expect(judged(looks, looks)).toEqual({ differ: [], unchecked: [] });
});

test("Given a frame whose image after the step differs, when the organizer judges it, then it names that frame as differing", () => {
  const before = {
    layers: [
      { id: "1:1", png: PNG },
      { id: "2:1", png: PNG },
    ],
  };
  const after = {
    layers: [
      { id: "1:1", png: PNG },
      { id: "2:1", png: OTHER },
    ],
  };

  expect(judged(before, after)).toEqual({ differ: ["2:1"], unchecked: [] });
});

test("Given frames with no image before, with none after, and with an image that isn't a PNG, when the organizer judges the step, then it names each as unchecked", () => {
  const before = {
    layers: [
      { id: "1:1", png: null },
      { id: "2:1", png: PNG },
      { id: "3:1", png: PNG },
      { id: "4:1", png: PNG },
    ],
  };
  const after = {
    layers: [
      { id: "1:1", png: PNG },
      { id: "2:1", png: null },
      { id: "3:1", png: "PHN2Zz4=" },
    ],
  };

  expect(judged(before, after)).toEqual({ differ: [], unchecked: ["1:1", "2:1", "3:1", "4:1"] });
});

test("Given a step that made a collection and a variable, tied a white fill that no variable tied, and tied a padding that a variable of the file tied, when the organizer takes it back, then it sets each field back, last first, and removes the variable, then the collection", () => {
  const layer = {
    ...HERO,
    paddingTop: 8,
    boundVariables: { paddingTop: { type: "VARIABLE_ALIAS", id: "VariableID:5:5" } },
  };
  const changes = [
    COLLECTION,
    made("white", WHITE),
    bind("1:1", "fills/0", "white"),
    bind("1:1", "paddingTop", "VariableID:3:9"),
  ];

  expect(
    undoOf(changes, captured(layer), {
      space: "VariableCollectionId:7:0",
      white: "VariableID:7:1",
    }),
  ).toEqual([
    { change: "bind", layer: "1:1", field: "paddingTop", variable: "VariableID:5:5" },
    { change: "set", layer: "1:1", field: "fills/0", value: WHITE },
    { change: "remove", id: "VariableID:7:1" },
    { change: "remove", id: "VariableCollectionId:7:0" },
  ]);
});

test("Given a step that tied a fill that a variable of the file tied already, when the organizer takes it back, then it ties that variable again", () => {
  const layer = {
    ...HERO,
    fills: [
      {
        type: "SOLID",
        color: WHITE,
        boundVariables: { color: { type: "VARIABLE_ALIAS", id: "VariableID:3:1" } },
      },
    ],
  };

  expect(undoOf([bind("1:1", "fills/0", "VariableID:3:2")], captured(layer), {})).toEqual([
    { change: "bind", layer: "1:1", field: "fills/0", variable: "VariableID:3:1" },
  ]);
});

test("Given a step that tied an opacity that no variable tied, when the organizer takes it back, then it sets the opacity back", () => {
  expect(undoOf([bind("1:1", "opacity", "o")], captured({ ...HERO, opacity: 0.5 }), {})).toEqual([
    { change: "set", layer: "1:1", field: "opacity", value: 0.5 },
  ]);
});
