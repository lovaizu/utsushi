// The unit tests of the organizer: the order of the steps of a request's turn, which changes keep every value that
// the look rests on, the judgement of a step by its frames' images, and the changes that take a
// step back.
import { expect, test } from "bun:test";
import type { CapturedStyle, Change } from "../../../../plugins/utsushi/protocol";
import type { Captured } from "../../../../plugins/utsushi/server/design/capture";
import {
  Altering,
  finishOf,
  framesOf,
  judged,
  layersOf,
  layersToCapture,
  Order,
  OutOfOrder,
  undoOf,
  WrongChange,
} from "../../../../plugins/utsushi/server/organize";
import { base64Of } from "../look/png";

const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const BLUE = { r: 0.2, g: 0.4, b: 0.8, a: 1 };

// A capture of the layers `layers`, each inside the frame 1:1 but the frame itself, each text of
// the vertical trim, hanging punctuation, hanging list, and text wrap that its `leadingTrim`,
// `hangingPunctuation`, `hangingList`, and `textWrapStyle` name, or of Figma's default where it
// names none, with the file's variable of the id VariableID:3:1, `white`, in a collection of the
// modes 3:0 and 3:9.
function captured(...layers: Array<Record<string, unknown>>): Captured {
  return {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
    layers: layers.map(
      ({ leadingTrim, hangingPunctuation, hangingList, textWrapStyle, ...document }) => ({
        id: document.id as string,
        top: "1:1",
        ...(document.type === "TEXT" && {
          leadingTrim: (leadingTrim as string) ?? "NONE",
          hangingPunctuation: (hangingPunctuation as boolean) ?? false,
          hangingList: (hangingList as boolean) ?? false,
          textWrapStyle: (textWrapStyle as string) ?? "AUTO",
        }),
        json: { document, components: {}, componentSets: {}, styles: {} },
      }),
    ),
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

// A text of Inter Bold at 48 pixels, of the line height that Figma lays out by its font, with each
// other text value at the default that Figma's export leaves out.
const TITLE = {
  id: "1:2",
  name: "Title",
  type: "TEXT",
  style: {
    fontFamily: "Inter",
    fontStyle: "Bold",
    fontWeight: 700,
    fontSize: 48,
    lineHeightPx: 58.09375,
    lineHeightUnit: "INTRINSIC_%",
  },
};

// A text of Inter Regular at 16 pixels, of a line height of 150% and a letter spacing of -2%, with
// each other text value of Figma's export given.
const BODY = {
  id: "1:3",
  name: "Body",
  type: "TEXT",
  style: {
    fontFamily: "Inter",
    fontStyle: "Regular",
    fontWeight: 400,
    fontSize: 16,
    lineHeightPx: 24,
    lineHeightUnit: "FONT_SIZE_%",
    lineHeightPercentFontSize: 150,
    letterSpacing: -0.32,
    paragraphSpacing: 8,
    paragraphIndent: 4,
    textCase: "UPPER",
    textDecoration: "UNDERLINE",
  },
};

// A text style of the file of the id `id` and the values `values`, by Figma's Plugin API.
function textStyle(id: string, values: Record<string, unknown>): CapturedStyle {
  return { id, key: id, name: id, type: "TEXT", values, boundVariables: {} };
}

// The text style of the file that gives the values of BODY, in percent where BODY's are.
const BODY_STYLE = textStyle("S:body,5:3", {
  fontName: { family: "Inter", style: "Regular" },
  fontSize: 16,
  lineHeight: { unit: "PERCENT", value: 150 },
  letterSpacing: { unit: "PERCENT", value: -2 },
  paragraphSpacing: 8,
  paragraphIndent: 4,
  textCase: "UPPER",
  textDecoration: "UNDERLINE",
  leadingTrim: "NONE",
  listSpacing: 0,
  hangingPunctuation: false,
  hangingList: false,
  textWrapStyle: "AUTO",
});

// The text style of the file that gives the values of TITLE.
const TITLE_STYLE = textStyle("S:title,5:2", {
  fontName: { family: "Inter", style: "Bold" },
  fontSize: 48,
  lineHeight: { unit: "AUTO" },
  letterSpacing: { unit: "PIXELS", value: 0 },
  paragraphSpacing: 0,
  paragraphIndent: 0,
  textCase: "ORIGINAL",
  textDecoration: "NONE",
  leadingTrim: "NONE",
  listSpacing: 0,
  hangingPunctuation: false,
  hangingList: false,
  textWrapStyle: "AUTO",
});

// A drop shadow as Figma's export gives it, each value at its default left out.
const SHADOW = {
  type: "DROP_SHADOW",
  color: { r: 0, g: 0, b: 0, a: 0.25 },
  offset: { x: 0, y: 2 },
  radius: 4,
};

// The effect style of the file that gives SHADOW, with each value given, as Figma's Plugin API
// gives it.
const SHADOW_STYLE: CapturedStyle = {
  id: "S:shadow,5:4",
  key: "S:shadow,5:4",
  name: "shadow/raised",
  type: "EFFECT",
  values: {
    effects: [
      {
        ...SHADOW,
        visible: true,
        spread: 0,
        blendMode: "NORMAL",
        showShadowBehindNode: false,
        boundVariables: {},
      },
    ],
  },
  boundVariables: {},
};

// A capture of the layers `layers`, as captured() gives it, with the file's styles `styles`, and
// the variables of a font size of 48 and of the family Inter, VariableID:6:1 and VariableID:6:2.
function withStyles(layers: Array<Record<string, unknown>>, styles: CapturedStyle[]): Captured {
  const capture = captured(...layers);
  const font = (id: string, name: string, value: unknown) => ({
    id,
    name,
    resolvedType: typeof value === "number" ? "FLOAT" : "STRING",
    variableCollectionId: "VariableCollectionId:3:0",
    scopes: [],
    valuesByMode: { "3:0": value },
  });
  return {
    ...capture,
    variables: [
      ...capture.variables,
      font("VariableID:6:1", "font/size/xl", 48),
      font("VariableID:6:2", "font/family/sans", "Inter"),
      font("VariableID:6:3", "line/xl", 58.09375),
    ],
    styles,
  };
}

function textStyleOf(layer: string, variables: Record<string, string> = {}): Change {
  return { change: "text-style", ref: "heading", name: "heading/1", layer, variables };
}

const RAISED: Change = { change: "effect-style", ref: "raised", name: "raised", layer: "1:1" };

function applied(layer: string, style: string): Change {
  return { change: "apply", layer, style };
}

const SUBTITLE = { ...TITLE, id: "1:4", name: "Subtitle" };

test("Given a text style made of a title, tying its size, its family, and its line height to variables of the title's values, when the organizer checks it with the style given to another title of those values, then it lets it through, giving the frame", () => {
  const changes = [
    textStyleOf("1:2", {
      fontSize: "VariableID:6:1",
      fontFamily: "VariableID:6:2",
      lineHeight: "VariableID:6:3",
    }),
    applied("1:4", "heading"),
  ];

  expect(framesOf(changes, withStyles([TITLE, SUBTITLE], []))).toEqual(["1:1"]);
});

test("Given a title of 48 pixels, when the organizer checks a text style of it tying its size to a variable of 16, then it refuses, naming the change and both values", () => {
  const sixteen = withStyles([TITLE], []);
  sixteen.variables.push({
    id: "VariableID:6:9",
    name: "font/size/m",
    resolvedType: "FLOAT",
    variableCollectionId: "VariableCollectionId:3:0",
    scopes: [],
    valuesByMode: { "3:0": 16 },
  });

  expect(() => framesOf([textStyleOf("1:2", { fontSize: "VariableID:6:9" })], sixteen)).toThrow(
    new Altering(
      'change 1 would change fontSize of the text 1:2 from 48 to 16, the value of the variable "VariableID:6:9"; tie a variable of the same value',
    ),
  );
});

test("Given a title of the family Inter, when the organizer checks a text style of it tying its style to the variable of Inter, then it refuses, naming both values", () => {
  expect(() =>
    framesOf([textStyleOf("1:2", { fontStyle: "VariableID:6:2" })], withStyles([TITLE], [])),
  ).toThrow(
    new Altering(
      'change 1 would change fontStyle of the text 1:2 from "Bold" to "Inter", the value of the variable "VariableID:6:2"; tie a variable of the same value',
    ),
  );
});

test("Given a frame, when the organizer checks a text style made of it, then it refuses, naming the layer", () => {
  expect(() => framesOf([textStyleOf("1:1")], withStyles([HERO], []))).toThrow(
    new Altering(
      "change 1 makes a text style of the layer 1:1, which isn't a text; take a text whose characters share their values",
    ),
  );
});

test("Given a text whose characters from the first hold another weight, when the organizer checks a text style made of it, then it refuses, naming the layer", () => {
  const mixed = {
    ...TITLE,
    styleOverrideTable: { "1": { fontWeight: 400, fontStyle: "Regular" } },
  };

  expect(() => framesOf([textStyleOf("1:2")], withStyles([mixed], []))).toThrow(
    new Altering(
      "change 1 makes a text style of the layer 1:2, whose characters hold text values of their own; take a text whose characters share their values",
    ),
  );
});

test("Given a text whose characters from the first hold another fill alone, when the organizer checks a text style made of it, then it lets it through", () => {
  const filled = { ...TITLE, styleOverrideTable: { "1": { fills: [] } } };

  expect(framesOf([textStyleOf("1:2")], withStyles([filled], []))).toEqual(["1:1"]);
});

test("Given a text whose characters hold more than one vertical trim, when the organizer checks a text style made of it, then it refuses, naming the layer", () => {
  const mixed = { ...TITLE, leadingTrim: "MIXED" };

  expect(() => framesOf([textStyleOf("1:2")], withStyles([mixed], []))).toThrow(
    new Altering(
      "change 1 makes a text style of the layer 1:2, whose characters hold text values of their own; take a text whose characters share their values",
    ),
  );
});

const { fontStyle: _, ...NO_FONT_STYLE } = TITLE.style;

test.each([
  ["no font style", { ...TITLE, style: NO_FONT_STYLE }],
  ["no text values", { ...TITLE, style: undefined }],
])(
  "Given a text whose export gives %s, when the organizer checks a text style made of it, then it refuses, naming what the capture lacks",
  (_, title) => {
    expect(() => framesOf([textStyleOf("1:2")], withStyles([title], []))).toThrow(
      new Altering(
        "change 1 makes a text style of the layer 1:2, whose font, its size, its line height in pixels, its vertical trim, its hanging punctuation, its hanging list, or its text wrap the capture doesn't give; take a text whose characters share their values",
      ),
    );
  },
);

test.each([
  ["vertical trim", "leadingTrim"],
  ["hanging punctuation", "hangingPunctuation"],
  ["hanging list", "hangingList"],
  ["text wrap", "textWrapStyle"],
] as const)(
  "Given a text whose capture gives no %s, when the organizer checks a text style made of it, then it refuses, naming what the capture lacks",
  (_, field) => {
    const lacking = withStyles([TITLE], []);
    delete lacking.layers[0]![field];

    expect(() => framesOf([textStyleOf("1:2")], lacking)).toThrow(
      new Altering(
        "change 1 makes a text style of the layer 1:2, whose font, its size, its line height in pixels, its vertical trim, its hanging punctuation, its hanging list, or its text wrap the capture doesn't give; take a text whose characters share their values",
      ),
    );
  },
);

test("Given a text whose characters hold more than one text wrap, when the organizer checks a text style made of it, then it refuses, naming the layer", () => {
  const mixed = { ...TITLE, textWrapStyle: "MIXED" };

  expect(() => framesOf([textStyleOf("1:2")], withStyles([mixed], []))).toThrow(
    new Altering(
      "change 1 makes a text style of the layer 1:2, whose characters hold text values of their own; take a text whose characters share their values",
    ),
  );
});

test("Given a text whose characters from the first hold a list spacing of their own, when the organizer checks a text style made of it, then it refuses, naming the layer", () => {
  const spaced = { ...TITLE, styleOverrideTable: { "1": { listSpacing: 12 } } };

  expect(() => framesOf([textStyleOf("1:2")], withStyles([spaced], []))).toThrow(
    new Altering(
      "change 1 makes a text style of the layer 1:2, whose characters hold text values of their own; take a text whose characters share their values",
    ),
  );
});

// A title of a list spacing of 12 pixels, whose punctuation and list markers hang, and whose lines
// Figma balances.
const LISTED = {
  ...TITLE,
  style: { ...TITLE.style, listSpacing: 12 },
  hangingPunctuation: true,
  hangingList: true,
  textWrapStyle: "BALANCE",
};

test("Given a text style of the file of a title's list spacing, hanging punctuation, hanging list, and text wrap, when the organizer checks it given to that title, then it lets it through", () => {
  const listed = textStyle(TITLE_STYLE.id, {
    ...TITLE_STYLE.values,
    listSpacing: 12,
    hangingPunctuation: true,
    hangingList: true,
    textWrapStyle: "BALANCE",
  });

  expect(framesOf([applied("1:2", listed.id)], withStyles([LISTED], [listed]))).toEqual(["1:1"]);
});

test("Given a text style made of a title of list spacing, hanging punctuation, hanging list, and text wrap of its own, when the organizer checks it given to another title of those values, then it lets it through", () => {
  const changes = [textStyleOf("1:2"), applied("1:4", "heading")];
  const subtitle = { ...LISTED, id: "1:4", name: "Subtitle" };

  expect(framesOf(changes, withStyles([LISTED, subtitle], []))).toEqual(["1:1"]);
});

test("Given a title of a list spacing of 12, when the organizer checks a text style of the file of a list spacing of 0 given to it, then it refuses, naming the change and both list spacings", () => {
  const spaced = { ...TITLE, style: { ...TITLE.style, listSpacing: 12 } };

  expect(() =>
    framesOf([applied("1:2", TITLE_STYLE.id)], withStyles([spaced], [TITLE_STYLE])),
  ).toThrow(
    new Altering(
      'change 1 would change listSpacing of the text 1:2 from 12 to 0, as the text style "S:title,5:2" gives it; give a text style of the same values',
    ),
  );
});

test("Given a text style made of a title whose punctuation hangs, when the organizer checks it given to a title whose punctuation doesn't, then it refuses, naming the change and both values", () => {
  const hanging = { ...TITLE, hangingPunctuation: true };
  const changes = [textStyleOf("1:2"), applied("1:4", "heading")];

  expect(() => framesOf(changes, withStyles([hanging, SUBTITLE], []))).toThrow(
    new Altering(
      'change 2 would change hangingPunctuation of the text 1:4 from false to true, as the text style "heading" gives it; give a text style of the same values',
    ),
  );
});

test("Given a title whose list markers don't hang, when the organizer checks a text style of the file whose list markers hang given to it, then it refuses, naming the change and both values", () => {
  const hanging = textStyle(TITLE_STYLE.id, { ...TITLE_STYLE.values, hangingList: true });

  expect(() => framesOf([applied("1:2", hanging.id)], withStyles([TITLE], [hanging]))).toThrow(
    new Altering(
      'change 1 would change hangingList of the text 1:2 from false to true, as the text style "S:title,5:2" gives it; give a text style of the same values',
    ),
  );
});

test("Given a text style made of a balanced title, when the organizer checks it given to a title that Figma wraps by default, then it refuses, naming the change and both text wraps", () => {
  const balanced = { ...TITLE, textWrapStyle: "BALANCE" };
  const changes = [textStyleOf("1:2"), applied("1:4", "heading")];

  expect(() => framesOf(changes, withStyles([balanced, SUBTITLE], []))).toThrow(
    new Altering(
      'change 2 would change textWrapStyle of the text 1:4 from "AUTO" to "BALANCE", as the text style "heading" gives it; give a text style of the same values',
    ),
  );
});

test("Given a text style made of a bold title, when the organizer checks it given to a regular text, then it refuses, naming the first value it would change", () => {
  const changes = [textStyleOf("1:2"), applied("1:3", "heading")];

  expect(() => framesOf(changes, withStyles([TITLE, BODY], []))).toThrow(
    new Altering(
      'change 2 would change fontStyle of the text 1:3 from "Regular" to "Bold", as the text style "heading" gives it; give a text style of the same values',
    ),
  );
});

test("Given a text style of the file whose line height and letter spacing are in percent, when the organizer checks it given to a text of the same values in pixels, then it lets it through", () => {
  expect(framesOf([applied("1:3", BODY_STYLE.id)], withStyles([BODY], [BODY_STYLE]))).toEqual([
    "1:1",
  ]);
});

test("Given a text style of the file whose line height Figma lays out by the font, when the organizer checks it given to a title of the same values, then it lets it through", () => {
  expect(framesOf([applied("1:2", TITLE_STYLE.id)], withStyles([TITLE], [TITLE_STYLE]))).toEqual([
    "1:1",
  ]);
});

test("Given a title of a fixed line height, when the organizer checks a text style of the file whose line height Figma lays out by the font given to it, then it refuses, naming the line height", () => {
  const fixed = { ...TITLE, style: { ...TITLE.style, lineHeightUnit: "PIXELS" } };

  expect(() =>
    framesOf([applied("1:2", TITLE_STYLE.id)], withStyles([fixed], [TITLE_STYLE])),
  ).toThrow(
    new Altering(
      'change 1 would change lineHeight of the text 1:2 from 58.09375 to "AUTO", as the text style "S:title,5:2" gives it; give a text style of the same values',
    ),
  );
});

test("Given a title of no vertical trim, when the organizer checks a text style of the file that trims a text to its cap height given to it, then it refuses, naming the change and both trims", () => {
  const capped = textStyle(TITLE_STYLE.id, { ...TITLE_STYLE.values, leadingTrim: "CAP_HEIGHT" });

  expect(() => framesOf([applied("1:2", capped.id)], withStyles([TITLE], [capped]))).toThrow(
    new Altering(
      'change 1 would change leadingTrim of the text 1:2 from "NONE" to "CAP_HEIGHT", as the text style "S:title,5:2" gives it; give a text style of the same values',
    ),
  );
});

test("Given a text style made of a title trimmed to its cap height, when the organizer checks it given to a title of no vertical trim, then it refuses, naming both trims", () => {
  const capped = { ...TITLE, leadingTrim: "CAP_HEIGHT" };
  const changes = [textStyleOf("1:2"), applied("1:4", "heading")];

  expect(() => framesOf(changes, withStyles([capped, SUBTITLE], []))).toThrow(
    new Altering(
      'change 2 would change leadingTrim of the text 1:4 from "NONE" to "CAP_HEIGHT", as the text style "heading" gives it; give a text style of the same values',
    ),
  );
});

test("Given a frame, when the organizer checks a text style given to it, then it refuses, naming the layer", () => {
  expect(() =>
    framesOf([applied("1:1", TITLE_STYLE.id)], withStyles([HERO], [TITLE_STYLE])),
  ).toThrow(
    new Altering(
      'change 1 gives the text style "S:title,5:2" to the layer 1:1, which isn\'t a text; take a text whose characters share their values',
    ),
  );
});

test("Given an effect style made of a frame's shadow, when the organizer checks it given to a card of the same shadow, then it lets it through, giving the frame once", () => {
  const changes = [RAISED, applied("1:5", "raised")];
  const card = { ...HERO, id: "1:5", effects: [SHADOW] };

  expect(framesOf(changes, withStyles([{ ...HERO, effects: [SHADOW] }, card], []))).toEqual([
    "1:1",
  ]);
});

test.each([
  ["a blur beside its shadow", [SHADOW, { type: "LAYER_BLUR", radius: 8 }]],
  ["no effect", undefined],
])(
  "Given a frame of %s, when the organizer checks an effect style made of it, then it refuses, naming the layer",
  (_, effects) => {
    expect(() => framesOf([RAISED], withStyles([{ ...HERO, effects }], []))).toThrow(
      new Altering(
        "change 1 makes an effect style of the layer 1:1, whose effects aren't all shadows, or which holds none; make an effect style of a layer of shadows alone, as every other effect goes with its layer",
      ),
    );
  },
);

test("Given an effect style of the file that gives each value of a shadow, when the organizer checks it given to a frame whose export leaves out the defaults of the same shadow, then it lets it through", () => {
  expect(
    framesOf(
      [applied("1:1", SHADOW_STYLE.id)],
      withStyles([{ ...HERO, effects: [SHADOW] }], [SHADOW_STYLE]),
    ),
  ).toEqual(["1:1"]);
});

test("Given a frame of no effect, when the organizer checks an effect style of the file given to it, then it refuses, naming both effects", () => {
  expect(() =>
    framesOf([applied("1:1", SHADOW_STYLE.id)], withStyles([HERO], [SHADOW_STYLE])),
  ).toThrow(
    new Altering(
      'change 1 would change the effects of the layer 1:1 from [] to [{"type":"DROP_SHADOW","visible":true,"color":{"r":0,"g":0,"b":0,"a":0.25},"offset":{"x":0,"y":2},"radius":4,"spread":0,"blendMode":"NORMAL","showShadowBehindNode":false}], as the effect style "S:shadow,5:4" gives them; give an effect style of the same effects',
    ),
  );
});

test("Given a step that made a text style and an effect style and gave them to a title of a style of the file and to a card of none, when the organizer takes it back, then it gives the title its style again and leaves the card with none, last first, and removes each style it made", () => {
  const card = { ...HERO, id: "1:5", effects: [SHADOW] };
  const subtitle = { ...SUBTITLE, styles: { text: "5:2" } };
  const capture = withStyles(
    [{ ...HERO, effects: [SHADOW] }, TITLE, subtitle, card],
    [TITLE_STYLE],
  );
  capture.layers[2]!.json.styles = {
    "5:2": { key: TITLE_STYLE.key, name: "title", styleType: "TEXT" },
  };
  const changes = [textStyleOf("1:2"), RAISED, applied("1:4", "heading"), applied("1:5", "raised")];

  expect(undoOf(changes, capture, { heading: "S:h,9:1", raised: "S:r,9:2" })).toEqual([
    { change: "detach", layer: "1:5", type: "EFFECT" },
    { change: "apply", layer: "1:4", style: TITLE_STYLE.id },
    { change: "remove", id: "S:r,9:2" },
    { change: "remove", id: "S:h,9:1" },
  ]);
});

// A button of the id `id` at `x` in its frame, as Figma's export holds it: a frame of Auto Layout
// that hugs a label of the characters `label`, each character 8 pixels wide.
function button(id: string, label: string, x: number) {
  return {
    id,
    name: `Button ${label}`,
    type: "FRAME",
    layoutMode: "HORIZONTAL",
    paddingLeft: 16,
    paddingRight: 16,
    fills: [{ type: "SOLID", color: BLUE }],
    constraints: { vertical: "TOP", horizontal: "LEFT" },
    layoutSizingHorizontal: "HUG",
    absoluteBoundingBox: { x, y: 100, width: 32 + label.length * 8, height: 40 },
    children: [
      {
        id: `${id}/label`,
        name: "Label",
        type: "TEXT",
        characters: label,
        style: { fontFamily: "Inter", fontStyle: "Bold", fontWeight: 700, fontSize: 16 },
        fills: [{ type: "SOLID", color: WHITE }],
        absoluteBoundingBox: { x: x + 16, y: 110, width: label.length * 8, height: 20 },
      },
    ],
  };
}

const PRIMARY: Change = { change: "component", ref: "primary", name: "Button", layer: "1:2" };

function use(layer: string, component: string, ref = `use/${layer}`): Change {
  return { change: "instance", ref, layer, component };
}

test("Given a component made of a button, when the organizer checks uses of it in place of that button and of another of the same values but its place, its name, its size, its rotation, its sizing, its constraints, whether it shows, and the characters of its label, then it lets them through, giving the frame once", () => {
  const other = {
    ...button("1:3", "Sign in", 200),
    rotation: 0.5,
    constraints: { vertical: "BOTTOM", horizontal: "RIGHT" },
    layoutSizingHorizontal: "FIXED",
    layoutSizingVertical: "FILL",
    visible: false,
  };

  expect(
    framesOf(
      [PRIMARY, use("1:2", "primary"), use("1:3", "primary")],
      captured(button("1:2", "Start", 0), other),
    ),
  ).toEqual(["1:1"]);
});

test("Given a button whose fill differs from a component's, when the organizer checks a use of the component in its place, then it refuses, naming the change, the layer, and both values", () => {
  const white = { ...button("1:3", "Start", 200), fills: [{ type: "SOLID", color: WHITE }] };

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), white)),
  ).toThrow(
    new Altering(
      'change 2 would change fills of the layer 1:3 from [{"color":{"a":1,"b":1,"g":1,"r":1},"type":"SOLID"}] to [{"color":{"a":1,"b":0.8,"g":0.4,"r":0.2},"type":"SOLID"}], as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button whose label holds a stroke that a component's doesn't, when the organizer checks a use of the component in its place, then it refuses, naming the label and that the component gives none", () => {
  const stroked = button("1:3", "Start", 200);
  stroked.children[0] = { ...stroked.children[0]!, strokeWeight: 1 } as never;

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), stroked)),
  ).toThrow(
    new Altering(
      'change 2 would change strokeWeight of the layer 1:3/label from 1 to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button of the same label as a component's, placed 4 pixels lower in it, when the organizer checks a use of the component in its place, then it refuses, naming the label's box in the button's place", () => {
  const lower = button("1:3", "Start", 200);
  lower.children[0]!.absoluteBoundingBox.y += 4;

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), lower)),
  ).toThrow(
    new Altering(
      'change 2 would change absoluteBoundingBox of the layer 1:3/label from {"height":20,"width":40,"x":16,"y":14} to {"height":20,"width":40,"x":16,"y":10}, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button whose label Figma's export draws in a box that a component's doesn't, when the organizer checks a use of the component in its place, then it refuses, naming that box", () => {
  const drawn = button("1:3", "Start", 200);
  const label = drawn.children[0]!;
  drawn.children[0] = { ...label, absoluteRenderBounds: label.absoluteBoundingBox } as never;

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), drawn)),
  ).toThrow(
    new Altering(
      'change 2 would change absoluteRenderBounds of the layer 1:3/label from {"height":20,"width":40,"x":16,"y":10} to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

// A button of the label "Start" whose label holds `own`, a value of its place in the button that
// the label of the button 1:2 lacks.
function withLabelOf(own: Record<string, unknown>) {
  const held = button("1:3", "Start", 200);
  held.children[0] = { ...held.children[0]!, ...own } as never;
  return held;
}

test("Given a button whose label is hidden, when the organizer checks a use in its place of a component whose label shows, then it refuses, naming the label and both values", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:3", "primary")],
      captured(button("1:2", "Start", 0), withLabelOf({ visible: false })),
    ),
  ).toThrow(
    new Altering(
      'change 2 would change visible of the layer 1:3/label from false to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button whose label is rotated, when the organizer checks a use in its place of a component whose label isn't, then it refuses, naming the label and both values", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:3", "primary")],
      captured(button("1:2", "Start", 0), withLabelOf({ rotation: 0.5 })),
    ),
  ).toThrow(
    new Altering(
      'change 2 would change rotation of the layer 1:3/label from 0.5 to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button whose label keeps to its bottom right, when the organizer checks a use in its place of a component whose label keeps to Figma's default, then it refuses, naming the label and both constraints", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:3", "primary")],
      captured(
        button("1:2", "Start", 0),
        withLabelOf({ constraints: { vertical: "BOTTOM", horizontal: "RIGHT" } }),
      ),
    ),
  ).toThrow(
    new Altering(
      'change 2 would change constraints of the layer 1:3/label from {"horizontal":"RIGHT","vertical":"BOTTOM"} to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button whose label fills its height, when the organizer checks a use in its place of a component whose label is sized by Figma's default, then it refuses, naming the label and both vertical sizings", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:3", "primary")],
      captured(button("1:2", "Start", 0), withLabelOf({ layoutSizingVertical: "FILL" })),
    ),
  ).toThrow(
    new Altering(
      'change 2 would change layoutSizingVertical of the layer 1:3/label from "FILL" to none, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a button of two labels, when the organizer checks a use of a component of one label in its place, then it refuses, naming the number of layers of each", () => {
  const two = button("1:3", "Start", 200);
  two.children.push({ ...two.children[0]!, id: "1:3/more", characters: "More" });

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), two)),
  ).toThrow(
    new Altering(
      'change 2 would change children of the layer 1:3 from 2 layers to 1 layer, as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a group of a button's values, when the organizer checks a use of a component of the button in its place, then it refuses, naming the type", () => {
  const group = { ...button("1:3", "Start", 200), type: "GROUP" };

  expect(() =>
    framesOf([PRIMARY, use("1:3", "primary")], captured(button("1:2", "Start", 0), group)),
  ).toThrow(
    new Altering(
      'change 2 would change type of the layer 1:3 from "GROUP" to "FRAME", as a use of the component "primary" gives it; put in its place a use of a component of the same values',
    ),
  );
});

test("Given a component of the file whose values are a button's, but its properties and how they reach its label, when the organizer checks a use of it in place of the button, then it lets it through, giving the button's frame alone", () => {
  const held = button("4:2", "Start", 900);
  const component = {
    ...held,
    type: "COMPONENT",
    componentPropertyDefinitions: { "Label#1:0": { type: "TEXT", defaultValue: "Start" } },
    children: [{ ...held.children[0]!, componentPropertyReferences: { characters: "Label#1:0" } }],
  };

  expect(framesOf([use("1:3", "4:2")], captured(button("1:3", "Go", 0), component))).toEqual([
    "1:1",
  ]);
});

test("Given a text of the file, when the organizer checks a use of it as a component in place of a button, then it refuses, naming the layer and its type", () => {
  expect(() => framesOf([use("1:3", "1:2")], captured(TITLE, button("1:3", "Go", 0)))).toThrow(
    new Altering(
      "change 1 puts a use of the layer 1:2 in place of a layer, but the layer 1:2 is a TEXT, not a component; name a component as the design read gives it, or make one in this step",
    ),
  );
});

test("Given a frame at the top of the page, when the organizer checks a use of a component in its place, then it refuses, naming the frame", () => {
  expect(() =>
    framesOf([PRIMARY, use("1:1", "primary")], captured(button("1:2", "Start", 0), HERO)),
  ).toThrow(
    new Altering(
      "change 2 puts a use of a component in place of the frame 1:1 at the top of its page, whose look the check compares before and after the step; put uses of components in place of layers inside a frame",
    ),
  );
});

test("Given a text, when the organizer checks a component made of it, then it refuses, naming the layer and its type", () => {
  expect(() => framesOf([{ ...PRIMARY, layer: "1:2" }], captured(TITLE))).toThrow(
    new Altering(
      "change 1 makes a component of the layer 1:2, a TEXT; make a component of a frame, whose look a component keeps whole",
    ),
  );
});

// A card of the id 1:4 holding the button 1:5.
const CARD = { id: "1:4", name: "Card", type: "FRAME", children: [button("1:5", "Buy", 0)] };

const CARD_COMPONENT: Change = { change: "component", ref: "card", name: "Card", layer: "1:4" };

test("Given a use of a component in place of a button inside a card, when the organizer checks a component made of the card after it, then it refuses, naming both changes and to make the card's component in a later step", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:5", "primary"), CARD_COMPONENT],
      captured(button("1:2", "Start", 0), CARD, button("1:5", "Buy", 0)),
    ),
  ).toThrow(
    new Altering(
      "change 3 makes a component of the layer 1:4, which holds the layer 1:5 whose place change 2 gives a use of a component, so the component would hold a copy of that layer rather than the use; leave the component of the layer 1:4 and each use of it out of this step, and make them in a later components step, once Utsushi keeps this one",
    ),
  );
});

test("Given a component made of a card, when the organizer checks a use of a component in place of a button inside the card after it, then it refuses, naming both changes and to make the card's component in a later step", () => {
  expect(() =>
    framesOf(
      [PRIMARY, CARD_COMPONENT, use("1:5", "primary")],
      captured(button("1:2", "Start", 0), CARD, button("1:5", "Buy", 0)),
    ),
  ).toThrow(
    new Altering(
      "change 2 makes a component of the layer 1:4, which holds the layer 1:5 whose place change 3 gives a use of a component, so the component would hold a copy of that layer rather than the use; leave the component of the layer 1:4 and each use of it out of this step, and make them in a later components step, once Utsushi keeps this one",
    ),
  );
});

test("Given a component made of a button, when the organizer checks a use of it before that change, then it refuses, naming both changes and to make the component first", () => {
  expect(() =>
    framesOf([use("1:2", "primary"), PRIMARY], captured(button("1:2", "Start", 0))),
  ).toThrow(
    new Altering(
      'change 1 puts a use of the component "primary" in place of a layer, but change 2 makes that component after it; put the change that makes a component before each use of it',
    ),
  );
});

test("Given a use of a component in place of a button, when the organizer checks another use in place of the same button, then it refuses, naming both changes and to put one use in place of each layer", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:3", "primary"), use("1:3", "primary", "use/again")],
      captured(button("1:2", "Start", 0), button("1:3", "Go", 200)),
    ),
  ).toThrow(
    new Altering(
      "change 3 puts a use of a component in place of the layer 1:3, whose place change 2 already gives a use of a component; put one use in place of each layer",
    ),
  );
});

// A component of the file of a card's values, of the id 9:1.
const CARD_HELD = { ...CARD, id: "9:1", type: "COMPONENT", children: [button("9:2", "Buy", 0)] };

test("Given a use of a component in place of a card, when the organizer checks a use in place of a button inside the card after it, then it refuses, naming both changes and to leave one of them out", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:4", "9:1"), use("1:5", "primary")],
      captured(button("1:2", "Start", 0), CARD, button("1:5", "Buy", 0), CARD_HELD),
    ),
  ).toThrow(
    new Altering(
      "change 3 puts a use of a component in place of the layer 1:5, which lies inside the layer 1:4 whose place change 2 gives a use of a component, a use that takes the place of each layer inside 1:4 too; leave out the use in place of the layer 1:5 or the one in place of the layer 1:4",
    ),
  );
});

test("Given a use of a component in place of a card, when the organizer checks a use in place of a button inside the card before it, then it refuses, naming both changes and to leave one of them out", () => {
  expect(() =>
    framesOf(
      [PRIMARY, use("1:5", "primary"), use("1:4", "9:1")],
      captured(button("1:2", "Start", 0), CARD, button("1:5", "Buy", 0), CARD_HELD),
    ),
  ).toThrow(
    new Altering(
      "change 2 puts a use of a component in place of the layer 1:5, which lies inside the layer 1:4 whose place change 3 gives a use of a component, a use that takes the place of each layer inside 1:4 too; leave out the use in place of the layer 1:5 or the one in place of the layer 1:4",
    ),
  );
});

// A component set of the file, 4:1, of a button's variants of the names `names`.
function buttonSet(...names: string[]) {
  return {
    id: "4:1",
    name: "Button",
    type: "COMPONENT_SET",
    children: names.map((name, at) => ({ id: `4:${at + 2}`, name, type: "COMPONENT" })),
  };
}

const HELD = ["Size=Large, State=Default", "Size=Large, State=Hover"];

// A components step that makes a component of the button 1:2 named `name` and puts it into the
// component set 4:1 of the file.
function joining(name: string): Change[] {
  return [
    { change: "component", ref: "pressed", name, layer: "1:2" },
    { change: "variants", set: "4:1", components: ["pressed"] },
  ];
}

test("Given a component set of the file of a button's variants, when the organizer checks a component made of a new state, of the same properties in another order, put into it, then it lets it through, giving the button's frame", () => {
  expect(
    framesOf(
      joining("State=Pressed, Size=Large"),
      captured(button("1:2", "Go", 0), buttonSet(...HELD)),
    ),
  ).toEqual(["1:1"]);
});

test("Given a component set of the file of a button's variants, when the organizer checks a component put into it whose name gives other properties, then it refuses, naming the change, the name, a variant of the set, and what to mend", () => {
  expect(() =>
    framesOf(joining("State=Pressed"), captured(button("1:2", "Go", 0), buttonSet(...HELD))),
  ).toThrow(
    new WrongChange(
      'change 2 of the components step puts components into the component set 4:1, but the component name "State=Pressed" gives other properties than the set\'s variant "Size=Large, State=Default"; give each component that joins a set the properties of its variants',
    ),
  );
});

test("Given a component set of the file of a button's variants, when the organizer checks a component put into it whose name gives the values of one of them in another order, then it refuses, naming the change, the name, that variant, and what to mend", () => {
  expect(() =>
    framesOf(
      joining("State=Hover, Size=Large"),
      captured(button("1:2", "Go", 0), buttonSet(...HELD)),
    ),
  ).toThrow(
    new WrongChange(
      'change 2 of the components step puts components into the component set 4:1, but the component name "State=Hover, Size=Large" gives the variant that the set holds as "Size=Large, State=Hover"; give each component that joins a set values that none of its variants holds',
    ),
  );
});

test("Given a component set of the file one of whose components Figma names by no variant, when the organizer checks a component put into it, then it refuses, naming that component as of other properties", () => {
  expect(() =>
    framesOf(
      joining("State=Pressed"),
      captured(button("1:2", "Go", 0), buttonSet("State=Default", "Button")),
    ),
  ).toThrow(
    new WrongChange(
      'change 2 of the components step puts components into the component set 4:1, but the component name "State=Pressed" gives other properties than the set\'s variant "Button"; give each component that joins a set the properties of its variants',
    ),
  );
});

test("Given a component of the file, when the organizer checks a component put into it as into a set, then it refuses, naming the layer, its type, and to name a component set", () => {
  const lone = { id: "4:1", name: "Chip", type: "COMPONENT", children: [] };

  expect(() => framesOf(joining("State=Pressed"), captured(button("1:2", "Go", 0), lone))).toThrow(
    new Altering(
      "change 2 puts components into the layer 4:1, a COMPONENT, not a component set; name a component set as the design read gives it, or make one in this step",
    ),
  );
});

test("Given a component put into a component set of the file, when the organizer lists the layers to capture, then it gives the button, then the set", () => {
  expect(layersToCapture(joining("State=Pressed, Size=Large"))).toEqual(["1:2", "4:1"]);
});

test("Given a component set that the step makes, when the organizer lists the layers to capture, then it gives the layers of its components alone", () => {
  expect(
    layersToCapture([
      { change: "component", ref: "on", name: "State=On", layer: "1:2" },
      { change: "variants", ref: "switch", name: "Switch", components: ["on"] },
    ]),
  ).toEqual(["1:2"]);
});

test("Given a step that made two components and put them into a component set of the file, when the organizer takes it back, then it removes each component, last first, and leaves the set", () => {
  const changes: Change[] = [
    { change: "component", ref: "pressed", name: "Size=Large, State=Pressed", layer: "1:2" },
    { change: "component", ref: "off", name: "Size=Large, State=Off", layer: "1:2" },
    { change: "variants", set: "4:1", components: ["pressed", "off"] },
  ];

  expect(undoOf(changes, captured(button("1:2", "Go", 0)), { pressed: "K:1", off: "K:2" })).toEqual(
    [
      { change: "remove", id: "K:2" },
      { change: "remove", id: "K:1" },
    ],
  );
});

test("Given uses of a component that the step makes and of two of the file, one named twice, when the organizer lists the layers to capture, then it gives the layers, then each component of the file once", () => {
  expect(
    layersToCapture([
      PRIMARY,
      use("1:3", "primary"),
      use("1:4", "4:2"),
      use("1:5", "4:3"),
      use("1:6", "4:2"),
    ]),
  ).toEqual(["1:2", "1:3", "1:4", "1:5", "1:6", "4:2", "4:3"]);
});

test("Given a step that made two components, a set of them, a lone component, and uses in place of a shown layer and of a layer whose showing a variable gave, when the organizer takes it back, then it removes each use and shows each layer again as it was, last first, then removes the set, then the lone component", () => {
  const tied = {
    ...button("1:4", "Go", 200),
    boundVariables: { visible: { type: "VARIABLE_ALIAS", id: "VariableID:5:1" } },
  };
  const changes: Change[] = [
    { change: "component", ref: "on", name: "State=On", layer: "1:2" },
    { change: "component", ref: "off", name: "State=Off", layer: "1:2" },
    { change: "variants", ref: "switch", name: "Switch", components: ["on", "off"] },
    { change: "component", ref: "chip", name: "Chip", layer: "1:4" },
    use("1:3", "on", "use/1"),
    use("1:4", "chip", "use/2"),
  ];
  const made = {
    on: "K:1",
    off: "K:2",
    switch: "V:3",
    chip: "K:4",
    "use/1": "I:5",
    "use/2": "I:6",
  };

  expect(
    undoOf(changes, captured(button("1:2", "On", 0), button("1:3", "On", 100), tied), made),
  ).toEqual([
    { change: "remove", id: "I:6" },
    { change: "bind", layer: "1:4", field: "visible", variable: "VariableID:5:1" },
    { change: "remove", id: "I:5" },
    { change: "set", layer: "1:3", field: "visible", value: true },
    { change: "remove", id: "V:3" },
    { change: "remove", id: "K:4" },
  ]);
});

test("Given a step that put a use of a component in place of a hidden layer, when the organizer takes it back, then it leaves the layer hidden", () => {
  const hidden = { ...button("1:3", "On", 100), visible: false };

  expect(undoOf([use("1:3", "4:2", "use")], captured(hidden), { use: "I:5" })).toEqual([
    { change: "remove", id: "I:5" },
    { change: "set", layer: "1:3", field: "visible", value: false },
  ]);
});

test("Given a kept step that put uses of components in place of two layers, when the organizer ends it, then it removes each layer, in order", () => {
  expect(finishOf([PRIMARY, use("1:3", "primary"), use("1:4", "4:2")])).toEqual([
    { change: "remove", id: "1:3" },
    { change: "remove", id: "1:4" },
  ]);
});

test("Given a kept step that put no use of a component in place of a layer, when the organizer ends it, then it gives no change", () => {
  expect(finishOf([PRIMARY])).toEqual([]);
});
