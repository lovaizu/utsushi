// The unit tests of the form of the changes that each kind of step takes from Claude Code.
import { expect, test } from "bun:test";
import { changesOf, WrongChange } from "../../../../plugins/utsushi/server/organize/changes";

const COLLECTION = { change: "collection", ref: "primitives", name: "Primitives" };
const WHITE = {
  change: "variable",
  ref: "white",
  collection: "primitives",
  name: "white",
  type: "COLOR",
  value: { r: 1, g: 1, b: 1, a: 1 },
  scopes: [],
};
const PAGE = {
  change: "variable",
  ref: "surface/page",
  collection: "VariableCollectionId:3:0",
  name: "surface/page",
  type: "COLOR",
  value: { alias: "white" },
  scopes: ["FRAME_FILL", "SHAPE_FILL"],
};
const BIND_FILL = { change: "bind", layer: "1:1", field: "fills/0", variable: "surface/page" };

test("Given a variables step that makes a collection and a variable, makes one that stands for it, and ties it to a fill, when the organizer reads it, then it gives the changes as they came, in order", () => {
  expect(changesOf("variables", [COLLECTION, WHITE, PAGE, BIND_FILL])).toEqual([
    COLLECTION,
    WHITE,
    PAGE,
    BIND_FILL,
  ] as never);
});

test.each([
  ["FLOAT", 16],
  ["STRING", "Inter"],
])(
  "Given a variable of the type %s holding a value of that type, when the organizer reads it, then it gives it as it came",
  (type, value) => {
    const variable = { ...WHITE, type, value, scopes: ["GAP"] };

    expect(changesOf("variables", [variable])).toEqual([variable] as never);
  },
);

test("Given a change that ties a variable to a number of a layer, when the organizer reads it, then it gives it as it came", () => {
  const bind = { change: "bind", layer: "1:1", field: "paddingLeft", variable: "space/m" };

  expect(changesOf("variables", [bind])).toEqual([bind] as never);
});

test("Given a step of no change, when the organizer reads it, then it gives none", () => {
  expect(changesOf("styles", [])).toEqual([]);
});

test("Given a change of a kind that a variables step doesn't take, when the organizer reads it, then it refuses, naming the change and the kinds it takes", () => {
  expect(() => changesOf("variables", [COLLECTION, { change: "style", ref: "h1" }])).toThrow(
    new WrongChange(
      'change 2 of the variables step: its "change" must be one of collection, variable, bind',
    ),
  );
});

test("Given a change whose kind is a name that every object answers to, when the organizer reads it, then it refuses, naming the kinds", () => {
  expect(() => changesOf("variables", [{ change: "toString" }])).toThrow(
    new WrongChange(
      'change 1 of the variables step: its "change" must be one of collection, variable, bind',
    ),
  );
});

test("Given a change that isn't an object, when the organizer reads it, then it refuses, naming the kinds", () => {
  expect(() => changesOf("variables", ["collection"])).toThrow(
    new WrongChange(
      'change 1 of the variables step: its "change" must be one of collection, variable, bind',
    ),
  );
});

test("Given a components step with a change, when the organizer reads it, then it refuses, saying that a components step takes no change yet", () => {
  expect(() => changesOf("components", [COLLECTION])).toThrow(
    new WrongChange("change 1 of the components step: a components step takes no change yet"),
  );
});

const TEXT_STYLE = {
  change: "text-style",
  ref: "heading",
  name: "heading/1",
  layer: "1:2",
  variables: { fontSize: "font/size/xl", fontFamily: "font/family/sans" },
};
const EFFECT_STYLE = { change: "effect-style", ref: "raised", name: "shadow/raised", layer: "1:3" };
const APPLY = { change: "apply", layer: "1:4", style: "heading" };

test("Given a styles step that makes a text style tying two fields to variables, makes an effect style, and gives a layer a style, when the organizer reads it, then it gives the changes as they came, in order", () => {
  expect(changesOf("styles", [TEXT_STYLE, EFFECT_STYLE, APPLY])).toEqual([
    TEXT_STYLE,
    EFFECT_STYLE,
    APPLY,
  ] as never);
});

test("Given a text style that ties no variable, when the organizer reads it, then it gives it with no variable tied", () => {
  const { variables: _, ...untied } = TEXT_STYLE;

  expect(changesOf("styles", [untied])).toEqual([{ ...untied, variables: {} }] as never);
});

test("Given a change of a kind that a styles step doesn't take, when the organizer reads it, then it refuses, naming the kinds it takes", () => {
  expect(() => changesOf("styles", [BIND_FILL])).toThrow(
    new WrongChange(
      'change 1 of the styles step: its "change" must be one of text-style, effect-style, apply',
    ),
  );
});

test.each([
  ["a field that a text style doesn't tie", { textCase: "case/upper" }],
  ["a variable that isn't a name", { fontSize: 16 }],
  ["a list in place of a map", ["font/size/xl"]],
])(
  "Given a text style whose variables hold %s, when the organizer reads it, then it refuses, naming the fields it ties",
  (_, variables) => {
    expect(() => changesOf("styles", [{ ...TEXT_STYLE, variables }])).toThrow(
      new WrongChange(
        'change 1 of the styles step: its "variables" must map fields of fontFamily, fontStyle, fontWeight, fontSize, lineHeight, letterSpacing, paragraphSpacing, paragraphIndent each to the variable it ties',
      ),
    );
  },
);

test("Given an effect style without a layer, when the organizer reads it, then it refuses, naming the field", () => {
  const { layer: _, ...style } = EFFECT_STYLE;

  expect(() => changesOf("styles", [style])).toThrow(
    new WrongChange('change 1 of the styles step: its "layer" must be a text that isn\'t empty'),
  );
});

test("Given a style given to a layer without naming the style, when the organizer reads it, then it refuses, naming the field", () => {
  expect(() => changesOf("styles", [{ ...APPLY, style: "" }])).toThrow(
    new WrongChange('change 1 of the styles step: its "style" must be a text that isn\'t empty'),
  );
});

test("Given a collection without a name, when the organizer reads it, then it refuses, naming the field", () => {
  expect(() => changesOf("variables", [{ change: "collection", ref: "primitives" }])).toThrow(
    new WrongChange('change 1 of the variables step: its "name" must be a text that isn\'t empty'),
  );
});

test("Given a variable of a type that a token doesn't take, when the organizer reads it, then it refuses, naming the types", () => {
  expect(() => changesOf("variables", [{ ...WHITE, type: "BOOLEAN", value: true }])).toThrow(
    new WrongChange(
      'change 1 of the variables step: its "type" must be one of COLOR, FLOAT, STRING',
    ),
  );
});

test.each([
  ["a color whose channel is past 1", "COLOR", { r: 1.5, g: 1, b: 1, a: 1 }],
  ["a number for a color", "COLOR", 1],
  ["a text for a number", "FLOAT", "16"],
  ["a number that isn't finite", "FLOAT", Infinity],
  ["a number for a text", "STRING", 400],
  ["an alias of an empty name", "COLOR", { alias: "" }],
])(
  "Given a variable holding %s, when the organizer reads it, then it refuses, naming the value it takes",
  (_, type, value) => {
    expect(() => changesOf("variables", [{ ...WHITE, type, value }])).toThrow(
      new WrongChange(
        `change 1 of the variables step: its "value" must be a value of its type ${type}, such as { "r": 1, "g": 1, "b": 1, "a": 1 } for COLOR, or { "alias": <the variable it stands for> }`,
      ),
    );
  },
);

test("Given a variable of a scope that no token category takes, when the organizer reads it, then it refuses, naming the scopes", () => {
  expect(() => changesOf("variables", [{ ...WHITE, scopes: ["ALL_SCOPES"] }])).toThrow(
    /^change 1 of the variables step: its "scopes" must be a list of the scopes ALL_FILLS, FRAME_FILL, .*, PARAGRAPH_SPACING$/,
  );
});

test("Given a tie of a field that a variables step doesn't tie, when the organizer reads it, then it refuses, naming the fields", () => {
  expect(() => changesOf("variables", [{ ...BIND_FILL, field: "fontSize" }])).toThrow(
    new WrongChange(
      'change 1 of the variables step: its "field" must be fills/<index>, strokes/<index>, or one of itemSpacing, counterAxisSpacing, paddingLeft, paddingRight, paddingTop, paddingBottom, topLeftRadius, topRightRadius, bottomLeftRadius, bottomRightRadius, strokeWeight, strokeTopWeight, strokeRightWeight, strokeBottomWeight, strokeLeftWeight, opacity',
    ),
  );
});

test("Given a tie without a layer, when the organizer reads it, then it refuses, naming the field", () => {
  const { layer: _, ...bind } = BIND_FILL;

  expect(() => changesOf("variables", [bind])).toThrow(
    new WrongChange('change 1 of the variables step: its "layer" must be a text that isn\'t empty'),
  );
});

test("Given two changes that make the same ref, when the organizer reads them, then it refuses, naming the ref", () => {
  expect(() => changesOf("variables", [COLLECTION, { ...WHITE, ref: "primitives" }])).toThrow(
    new WrongChange(
      'two changes of the variables step make the ref "primitives"; give each its own',
    ),
  );
});
