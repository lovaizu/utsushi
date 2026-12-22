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

test("Given a change of a kind that a components step doesn't take, when the organizer reads it, then it refuses, naming the kinds it takes", () => {
  expect(() => changesOf("components", [COLLECTION])).toThrow(
    new WrongChange(
      'change 1 of the components step: its "change" must be one of component, variants, instance',
    ),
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

// A component that a components step makes of the layer `layer`, under the ref `ref`, named `name`.
function component(ref: string, name: string, layer = "1:2") {
  return { change: "component", ref, name, layer };
}

function variants(...components: string[]) {
  return { change: "variants", ref: "button", name: "Button", components };
}

const PRIMARY = component("primary", "Kind=Primary, State=Default");
const SECONDARY = component("secondary", "State=Default, Kind=Secondary", "1:4");

test("Given a components step that makes two components, puts them into one set, and puts uses of one and of a component of the file in place of layers, when the organizer reads it, then it gives the changes as they came, in order", () => {
  const changes = [
    PRIMARY,
    SECONDARY,
    variants("primary", "secondary"),
    { change: "instance", ref: "use/1", layer: "1:2", component: "primary" },
    { change: "instance", ref: "use/2", layer: "1:6", component: "4:2" },
  ];

  expect(changesOf("components", changes)).toEqual(changes as never);
});

test.each([
  ["a list of no component", []],
  ["a component that isn't a ref", [1]],
  ["a ref that is empty", [""]],
])(
  "Given a component set of %s, when the organizer reads it, then it refuses, naming the field",
  (_, components) => {
    expect(() => changesOf("components", [{ ...variants(), components } as unknown])).toThrow(
      new WrongChange(
        'change 1 of the components step: its "components" must be a list of the refs of the components it puts together',
      ),
    );
  },
);

test("Given a use of a component that names neither a component of the step nor the id of one, when the organizer reads it, then it refuses, naming the field and what it takes", () => {
  expect(() =>
    changesOf("components", [
      PRIMARY,
      { change: "instance", ref: "use", layer: "1:6", component: "Button" },
    ]),
  ).toThrow(
    new WrongChange(
      'change 2 of the components step: its "component" must be the ref of a component that this step makes, or the id of a component of the file, such as 4:2, as the design read gives it',
    ),
  );
});

test("Given a component set that names a component that the step doesn't make, when the organizer reads it, then it refuses, naming the component", () => {
  expect(() => changesOf("components", [PRIMARY, variants("primary", "4:2")])).toThrow(
    new WrongChange(
      'change 2 of the components step: its "components" names "4:2", which no component change of this step makes; put together only components that the step makes',
    ),
  );
});

test.each([
  ["twice in one set", [PRIMARY, SECONDARY, variants("primary", "primary")], 3],
  [
    "in two sets",
    [PRIMARY, SECONDARY, variants("primary"), { ...variants("primary", "secondary"), ref: "b" }],
    4,
  ],
])(
  "Given a component %s, when the organizer reads the step, then it refuses, naming the change and the component",
  (_, changes, at) => {
    expect(() => changesOf("components", changes)).toThrow(
      new WrongChange(
        `change ${at} of the components step: the component "primary" takes more than one place in the component sets; put each component in one`,
      ),
    );
  },
);

test("Given a component set of a component whose name gives no variant, when the organizer reads it, then it refuses, naming the name", () => {
  expect(() =>
    changesOf("components", [PRIMARY, component("plain", "Button"), variants("primary", "plain")]),
  ).toThrow(
    new WrongChange(
      'change 3 of the components step: the component name "Button" gives no variant; name each component of a set by its variant, such as "Size=Large, State=Hover"',
    ),
  );
});

test("Given a component set of components whose names give other properties, when the organizer reads it, then it refuses, naming both names", () => {
  expect(() =>
    changesOf("components", [
      PRIMARY,
      component("small", "Size=Small"),
      variants("primary", "small"),
    ]),
  ).toThrow(
    new WrongChange(
      'change 3 of the components step: the component names "Kind=Primary, State=Default" and "Size=Small" give other properties; give each component of a set the same properties',
    ),
  );
});

test("Given a component set of two components whose names give the same values in another order, when the organizer reads it, then it refuses, naming the variant", () => {
  const again = component("again", "State=Default, Kind=Primary");

  expect(() => changesOf("components", [PRIMARY, again, variants("primary", "again")])).toThrow(
    new WrongChange(
      'change 3 of the components step: two components of the set give the variant "State=Default, Kind=Primary"; give each its own values',
    ),
  );
});

test("Given a components step that makes a component and puts it into a component set of the file, named by its id, when the organizer reads it, then it gives the changes as they came", () => {
  const changes = [
    component("pressed", "Kind=Primary, State=Pressed"),
    { change: "variants", set: "4:1", components: ["pressed"] },
  ];

  expect(changesOf("components", changes)).toEqual(changes as never);
});

test.each([
  ["a name", "Button"],
  ["a number", 4],
])(
  "Given a component set of the file named by %s, when the organizer reads a component put into it, then it refuses, naming the field and what it takes",
  (_, set) => {
    expect(() =>
      changesOf("components", [PRIMARY, { change: "variants", set, components: ["primary"] }]),
    ).toThrow(
      new WrongChange(
        'change 2 of the components step: its "set" must be the id of a component set of the file, such as 4:1, as the design read gives it',
      ),
    );
  },
);

test("Given a component set of the file, when the organizer reads a component of the file put into it, then it refuses, naming the component and to put in only components that the step makes", () => {
  expect(() =>
    changesOf("components", [PRIMARY, { change: "variants", set: "4:1", components: ["4:2"] }]),
  ).toThrow(
    new WrongChange(
      'change 2 of the components step: its "components" names "4:2", which no component change of this step makes; put together only components that the step makes',
    ),
  );
});
