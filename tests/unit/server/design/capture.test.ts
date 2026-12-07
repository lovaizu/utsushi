// The unit tests of what the server takes from the plugin's answers as a capture or a drawing, and
// of each refusal of an answer that doesn't take the protocol's form.
import { expect, test } from "bun:test";
import {
  capturedOf,
  drawnOf,
  WrongCapture,
} from "../../../../plugins/utsushi/server/design/capture";

const DOCUMENT = { id: "1:1", name: "Hero", type: "FRAME" };

// A capture of the frame DOCUMENT, with no variable, style, or mode, with `more` in its place.
function capture(more: Record<string, unknown> = {}) {
  return {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
    layers: [{ id: "1:1", top: "1:1", json: { document: DOCUMENT } }],
    components: [],
    variables: [],
    collections: [],
    styles: [],
    modes: "",
    ...more,
  };
}

test("Given a capture whose export leaves out its maps, when the server reads it, then it gives the capture, each map empty", () => {
  expect(capturedOf({ capture: capture() }, ["1:1"])).toEqual({
    ...capture(),
    layers: [
      {
        id: "1:1",
        top: "1:1",
        json: { document: DOCUMENT, components: {}, componentSets: {}, styles: {} },
      },
    ],
  });
});

test("Given a capture of a component whose export holds its maps, and of a text style, when the server reads it, then it gives both as they came", () => {
  const component = {
    document: { id: "4:1", name: "Button", type: "COMPONENT_SET" },
    components: { "4:2": { name: "State=Default" } },
    componentSets: { "4:1": { name: "Button" } },
    styles: { "5:1": { key: "s1", name: "Heading/1", styleType: "TEXT" } },
  };
  const style = { key: "s1", name: "Heading/1", type: "TEXT", values: {}, boundVariables: {} };

  const read = capturedOf({ capture: capture({ components: [component], styles: [style] }) }, [
    "1:1",
  ]);

  expect(read).toEqual({
    ...capture({ components: [component], styles: [style] }),
    layers: [
      {
        id: "1:1",
        top: "1:1",
        json: { document: DOCUMENT, components: {}, componentSets: {}, styles: {} },
      },
    ],
  });
});

test("Given a capture with a variable of a collection that it holds, when the server reads it, then it gives both", () => {
  const variables = [
    {
      id: "V:1",
      name: "white",
      resolvedType: "COLOR",
      variableCollectionId: "C",
      scopes: [],
      valuesByMode: { m: { r: 1, g: 1, b: 1, a: 1 } },
    },
  ];
  const collections = [{ id: "C", name: "Primitives", modes: [{ modeId: "m", name: "Mode 1" }] }];

  const read = capturedOf({ capture: capture({ variables, collections }) }, ["1:1"]);

  expect(read).toEqual({
    ...capture({ variables, collections }),
    layers: [
      {
        id: "1:1",
        top: "1:1",
        json: { document: DOCUMENT, components: {}, componentSets: {}, styles: {} },
      },
    ],
  });
});

test("Given the id of a layer asked that the plugin found missing, when the server reads the answer, then it gives the id", () => {
  expect(capturedOf({ missing: ["1:9"] }, ["1:1", "1:9"])).toEqual({ missing: ["1:9"] });
});

test("Given no id that the plugin found missing, when the server reads the answer, then it refuses, naming the ids asked", () => {
  expect(() => capturedOf({ missing: [] }, ["1:9"])).toThrow(
    new WrongCapture('the plugin\'s "missing" must list one or more of the ids asked, ["1:9"]'),
  );
});

test("Given an id that the plugin found missing among none asked, when the server reads the answer, then it refuses, naming the ids asked", () => {
  expect(() => capturedOf({ missing: ["1:9"] }, [])).toThrow(
    new WrongCapture('the plugin\'s "missing" must list one or more of the ids asked, []'),
  );
});

test("Given missing ids that aren't strings, when the server reads the answer, then it refuses, naming the ids asked", () => {
  expect(() => capturedOf({ missing: [9] }, ["1:9"])).toThrow(
    new WrongCapture('the plugin\'s "missing" must list one or more of the ids asked, ["1:9"]'),
  );
});

test("Given what Figma said where it failed to capture, when the server reads the answer, then it gives what Figma said", () => {
  expect(capturedOf({ failed: "Error: in exportAsync: Failed to export node." }, ["1:1"])).toEqual({
    failed: "Error: in exportAsync: Failed to export node.",
  });
});

test("Given an answer that isn't an object, when the server reads it as a capture, then it refuses, naming what a capture holds", () => {
  expect(() => capturedOf("capture", ["1:1"])).toThrow(
    new WrongCapture("the plugin's capture must hold an object"),
  );
});

test("Given an answer without a capture, when the server reads it, then it refuses, naming what a capture holds", () => {
  expect(() => capturedOf({}, ["1:1"])).toThrow(
    new WrongCapture("the plugin's capture must hold an object"),
  );
});

test.each([
  ["no file name", { file: 1 }, 'the "file" name'],
  [
    "a page without its frames",
    { page: { id: "0:1", name: "Home" } },
    'the "page", with its "id", "name", and "frames" of an "id" and a "name"',
  ],
  ["modes that aren't a string", { modes: {} }, 'the "modes" that the file keeps, as a string'],
  ["layers that aren't a list", { layers: {} }, 'a list of "layers"'],
  [
    "a layer without its top",
    { layers: [{ id: "1:1", json: { document: DOCUMENT } }] },
    '"layers", each with its "id", "top", and "json"',
  ],
  [
    "a layer whose export holds no document",
    { layers: [{ id: "1:1", top: "1:1", json: {} }] },
    '"layers", each with its "document"',
  ],
  [
    "a layer whose document has no type",
    { layers: [{ id: "1:1", top: "1:1", json: { document: { id: "1:1", name: "Hero" } } }] },
    '"layers", each "document" with its "id", "name", and "type"',
  ],
  [
    "a component whose map of styles holds a string",
    { components: [{ document: DOCUMENT, styles: { "5:1": "Heading" } }] },
    '"components", each "styles" a map of objects',
  ],
  [
    "a component whose map of components isn't a map",
    { components: [{ document: DOCUMENT, components: [] }] },
    '"components", each "components" a map of objects',
  ],
  [
    "a component whose map of component sets isn't a map",
    { components: [{ document: DOCUMENT, componentSets: 1 }] },
    '"components", each "componentSets" a map of objects',
  ],
  [
    "a variable without its scopes",
    {
      variables: [
        {
          id: "V:1",
          name: "a",
          resolvedType: "FLOAT",
          variableCollectionId: "C",
          valuesByMode: {},
        },
      ],
    },
    '"variables", each with its "id", "name", "resolvedType", "variableCollectionId", "scopes", and "valuesByMode"',
  ],
  [
    "a variable without its values by mode",
    {
      variables: [
        { id: "V:1", name: "a", resolvedType: "FLOAT", variableCollectionId: "C", scopes: [] },
      ],
    },
    '"variables", each with its "id", "name", "resolvedType", "variableCollectionId", "scopes", and "valuesByMode"',
  ],
  [
    "a collection whose mode has no name",
    { collections: [{ id: "C", name: "Primitives", modes: [{ modeId: "m" }] }] },
    '"collections", each with its "id", "name", and "modes" of a "modeId" and a "name"',
  ],
  [
    "a style of a type other than text or effect",
    { styles: [{ key: "s", name: "Fill", type: "PAINT", values: {}, boundVariables: {} }] },
    '"styles", each with its "key", "name", "type" of TEXT or EFFECT, "values", and "boundVariables"',
  ],
  [
    "a variable of a collection that it doesn't hold",
    {
      variables: [
        {
          id: "V:1",
          name: "a",
          resolvedType: "FLOAT",
          variableCollectionId: "C",
          scopes: [],
          valuesByMode: {},
        },
      ],
    },
    'the collection of each of its "variables" among its "collections"',
  ],
])(
  "Given a capture with %s, when the server reads it, then it refuses, naming what it must hold",
  (_, more, what) => {
    expect(() => capturedOf({ capture: capture(more) }, ["1:1"])).toThrow(
      new WrongCapture(`the plugin's capture must hold ${what}`),
    );
  },
);

test("Given a drawing of a layer and a picture that Figma didn't give, when the server reads it, then it gives both as they came", () => {
  const drawn = { layers: [{ id: "1:4", svg: "<svg/>" }], pictures: [{ hash: "abc", data: null }] };

  expect(drawnOf(drawn)).toEqual(drawn);
});

test("Given what Figma said where it failed to draw, when the server reads the answer, then it gives what Figma said", () => {
  expect(drawnOf({ failed: "Error: in exportAsync: Failed to export node." })).toEqual({
    failed: "Error: in exportAsync: Failed to export node.",
  });
});

test("Given a drawing without pictures, when the server reads it, then it refuses, naming what the images hold", () => {
  expect(() => drawnOf({ layers: [] })).toThrow(
    new WrongCapture('the plugin\'s images must hold "layers" and "pictures"'),
  );
});

test("Given a drawing of a layer whose SVG is a number, when the server reads it, then it refuses, naming what each layer holds", () => {
  expect(() => drawnOf({ layers: [{ id: "1:4", svg: 1 }], pictures: [] })).toThrow(
    new WrongCapture('the plugin\'s images must hold "layers", each with its "id" and "svg"'),
  );
});

test("Given a drawing of a picture without its hash, when the server reads it, then it refuses, naming what each picture holds", () => {
  expect(() => drawnOf({ layers: [], pictures: [{ data: "AA==" }] })).toThrow(
    new WrongCapture('the plugin\'s images must hold "pictures", each with its "hash" and "data"'),
  );
});
