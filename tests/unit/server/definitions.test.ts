// The unit tests of what the file defines, as the server gives it to the plugin UI: the value of
// each variable, style, and component, the layers that a change of each reaches, and the others of
// the same value.
import { expect, test } from "bun:test";
import type {
  CapturedCollection,
  CapturedStyle,
  CapturedVariable,
} from "../../../plugins/utsushi/protocol";
import { definitionsOf } from "../../../plugins/utsushi/server/definitions";
import { readOf } from "../../../plugins/utsushi/server/design";
import type { Captured, Export, Json } from "../../../plugins/utsushi/server/design/capture";

// An export of the layer `document`, with the maps `maps` of what it names.
function exported(document: Json, maps: Partial<Export> = {}): Export {
  return { document, components: {}, componentSets: {}, styles: {}, ...maps };
}

// What the file defines, by the capture of the frames `frames` with the other parts `parts`.
function definitionsIn(frames: Export[], parts: Partial<Captured> = {}) {
  const captured: Captured = {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [] },
    layers: frames.map((json) => {
      const id = String(json.document.id);
      return { id, top: id, json };
    }),
    components: [],
    variables: [],
    collections: [],
    styles: [],
    modes: "",
    ...parts,
  };
  return definitionsOf(captured, readOf(captured).read);
}

function aliasOf(id: string): object {
  return { type: "VARIABLE_ALIAS", id };
}

// A collection of the id and name `name`, of the Figma modes `modes`, each by its id and name.
function collection(name: string, ...modes: string[]): CapturedCollection {
  return { id: name, name, modes: modes.map((mode) => ({ modeId: mode, name: mode })) };
}

// A variable of the id and name `name` in `of`, of the value `values` gives in each Figma mode.
function variable(
  name: string,
  of: CapturedCollection,
  resolvedType: string,
  ...values: unknown[]
): CapturedVariable {
  return {
    id: name,
    name,
    resolvedType,
    variableCollectionId: of.id,
    scopes: [],
    valuesByMode: Object.fromEntries(of.modes.map(({ modeId }, at) => [modeId, values[at]])),
  };
}

// A style of the key and name `name`, whose id is its key after `S:`.
function style(
  name: string,
  type: CapturedStyle["type"],
  values: CapturedStyle["values"],
  boundVariables: Json = {},
): CapturedStyle {
  return { id: `S:${name}`, key: name, name, type, values, boundVariables };
}

// A layer whose gap the variable of the id `gap` gives.
function spaced(id: string, gap: string, children: Json[] = []): Json {
  return { id, name: id, type: "FRAME", boundVariables: { itemSpacing: aliasOf(gap) }, children };
}

const BLUE = { r: 0, g: 0, b: 1, a: 1 };
const NAVY = { r: 0, g: 0, b: 0.5, a: 1 };
const PRIMITIVES = collection("Primitives", "Value");
const THEMES = collection("Themes", "Light", "Dark");

test("Given a frame and a frame inside it whose gaps one variable gives, and a variable of no use, when the server finds what the file defines, then it gives each variable, by name, with its value and the layers that use it", () => {
  const { variables } = definitionsIn([exported(spaced("1:1", "gap", [spaced("1:2", "gap")]))], {
    collections: [PRIMITIVES],
    variables: [
      variable("gap", PRIMITIVES, "FLOAT", 16),
      variable("blue", PRIMITIVES, "COLOR", BLUE),
    ],
  });

  expect(variables).toEqual([
    {
      id: "blue",
      name: "blue",
      collection: "Primitives",
      values: [{ mode: "Value", value: BLUE }],
      layers: [],
      same: [],
    },
    {
      id: "gap",
      name: "gap",
      collection: "Primitives",
      values: [{ mode: "Value", value: 16 }],
      layers: ["1:1", "1:2"],
      same: [],
    },
  ]);
});

test("Given a layer of a variable that stands for another in each theme, when the server finds what the file defines, then a change of each of the three reaches the layer, and the first gives each value with the variable it stands for", () => {
  const { variables } = definitionsIn([exported(spaced("1:1", "accent"))], {
    collections: [THEMES, PRIMITIVES],
    variables: [
      variable("accent", THEMES, "COLOR", aliasOf("blue"), aliasOf("navy")),
      variable("blue", PRIMITIVES, "COLOR", BLUE),
      variable("navy", PRIMITIVES, "COLOR", NAVY),
    ],
  });

  expect(variables.map(({ name, layers }) => [name, layers])).toEqual([
    ["accent", ["1:1"]],
    ["blue", ["1:1"]],
    ["navy", ["1:1"]],
  ]);
  expect(variables[0]!.values).toEqual([
    { mode: "Light", value: BLUE, standsFor: "blue" },
    { mode: "Dark", value: NAVY, standsFor: "navy" },
  ]);
});

test("Given a variable that stands for one of the same themes, when the server finds what the file defines, then it gives that one's value in each theme", () => {
  const { variables } = definitionsIn([], {
    collections: [THEMES],
    variables: [
      variable("button", THEMES, "COLOR", aliasOf("ink"), aliasOf("ink")),
      variable("ink", THEMES, "COLOR", BLUE, NAVY),
    ],
  });

  expect(variables[0]!.values).toEqual([
    { mode: "Light", value: BLUE, standsFor: "ink" },
    { mode: "Dark", value: NAVY, standsFor: "ink" },
  ]);
});

test("Given a variable that stands for one of a library, when the server finds what the file defines, then it gives no value of it", () => {
  const { variables } = definitionsIn([], {
    collections: [PRIMITIVES],
    variables: [variable("brand", PRIMITIVES, "COLOR", aliasOf("library/brand"))],
  });

  expect(variables[0]!.values).toEqual([{ mode: "Value" }]);
});

test("Given variables of one number, a text of the same characters, and one that stands for the first, when the server finds what the file defines, then only those that hold the number themselves name each other as the same", () => {
  const legacy = collection("Legacy", "Mode 1");
  const { variables } = definitionsIn([], {
    collections: [PRIMITIVES, legacy],
    variables: [
      variable("a/number", PRIMITIVES, "FLOAT", 16),
      variable("b/text", PRIMITIVES, "STRING", "16"),
      variable("c/role", PRIMITIVES, "FLOAT", aliasOf("a/number")),
      variable("d/number", legacy, "FLOAT", 16),
    ],
  });

  expect(variables.map(({ name, same }) => [name, same])).toEqual([
    ["a/number", ["d/number"]],
    ["b/text", []],
    ["c/role", []],
    ["d/number", ["a/number"]],
  ]);
});

test("Given variables of one number that the ends of their name or their collection's name mark for two widths, when the server finds what the file defines, then none is the same as another, as a token takes one for each width", () => {
  const desktop = collection("Spacing / Desktop", "Value");
  const { variables } = definitionsIn([], {
    modes: JSON.stringify({
      form: 1,
      modes: [
        { kind: "width", name: "Desktop", suffix: " / Desktop" },
        { kind: "width", name: "Mobile", suffix: " / Mobile" },
      ],
    }),
    collections: [desktop, PRIMITIVES],
    variables: [
      variable("gap", desktop, "FLOAT", 16),
      variable("gap / Mobile", PRIMITIVES, "FLOAT", 16),
    ],
  });

  expect(variables.map(({ name, same }) => [name, same])).toEqual([
    ["gap", []],
    ["gap / Mobile", []],
  ]);
});

test("Given a text of a text style whose size a variable gives, when the server finds what the file defines, then a change of the style and of the variable reaches the text, and the style gives its values", () => {
  const title = { id: "1:1", name: "Title", type: "TEXT", styles: { text: "5:1" } };
  const { variables, styles } = definitionsIn(
    [
      exported(title, {
        styles: { "5:1": { key: "Heading", name: "Heading", styleType: "TEXT" } },
      }),
    ],
    {
      collections: [PRIMITIVES],
      variables: [variable("size", PRIMITIVES, "FLOAT", 48)],
      styles: [style("Heading", "TEXT", { fontSize: 48 }, { fontSize: aliasOf("size") })],
    },
  );

  expect(variables.map(({ layers }) => layers)).toEqual([["1:1"]]);
  expect(styles).toEqual([
    {
      id: "S:Heading",
      name: "Heading",
      type: "TEXT",
      values: { fontSize: 48 },
      layers: ["1:1"],
      same: [],
    },
  ]);
});

test("Given two effect styles of the same effects and one of others, when the server finds what the file defines, then it gives them by name, the two naming each other as the same", () => {
  const blur = { type: "LAYER_BLUR", radius: 4 };
  const { styles } = definitionsIn([], {
    styles: [
      style("Soft", "EFFECT", { effects: [blur] }),
      style("Hard", "EFFECT", { effects: [] }),
      style("Mist", "EFFECT", { effects: [blur] }),
    ],
  });

  expect(styles.map(({ name, same }) => [name, same])).toEqual([
    ["Hard", []],
    ["Mist", ["Soft"]],
    ["Soft", ["Mist"]],
  ]);
});

test("Given a use of a variant that holds a use of an icon, whose gap a variable gives, when the server finds what the file defines, then a change of the set, the icon, and the variable reaches the outer use, and a component that no layer uses reaches none", () => {
  const icon = { ...spaced("I1:2;4:3", "gap"), type: "INSTANCE", componentId: "6:1" };
  const button = { id: "1:2", name: "Buy", type: "INSTANCE", componentId: "4:2", children: [icon] };
  const hero = { id: "1:1", name: "Hero", type: "FRAME", children: [button] };
  const { variables, components } = definitionsIn(
    [
      exported(hero, {
        components: {
          "4:2": { name: "State=Default", componentSetId: "4:1" },
          "6:1": { name: "Icon" },
        },
      }),
    ],
    {
      collections: [PRIMITIVES],
      variables: [variable("gap", PRIMITIVES, "FLOAT", 16)],
      components: [
        exported({ id: "6:1", name: "Icon", type: "COMPONENT", children: [{ name: "Path" }] }),
        exported({
          id: "4:1",
          name: "Button",
          type: "COMPONENT_SET",
          children: [{ name: "State=Default" }, { name: "State=Hover" }],
        }),
        exported({ id: "7:1", name: "Spinner", type: "COMPONENT" }),
      ],
    },
  );

  expect(variables.map(({ layers }) => layers)).toEqual([["1:2"]]);
  expect(components).toEqual([
    { id: "4:1", name: "Button", variants: ["State=Default", "State=Hover"], layers: ["1:2"] },
    { id: "6:1", name: "Icon", variants: [], layers: ["1:2"] },
    { id: "7:1", name: "Spinner", variants: [], layers: [] },
  ]);
});

test("Given a shape made of a shape whose value a variable gives, when the server finds what the file defines, then a change of the variable reaches the outer shape, as the tree shows it without its shapes", () => {
  const logo = {
    id: "1:1",
    name: "Logo",
    type: "BOOLEAN_OPERATION",
    children: [spaced("1:2", "gap")],
  };
  const { variables } = definitionsIn([exported(logo)], {
    collections: [PRIMITIVES],
    variables: [variable("gap", PRIMITIVES, "FLOAT", 16)],
  });

  expect(variables.map(({ layers }) => layers)).toEqual([["1:1"]]);
});
