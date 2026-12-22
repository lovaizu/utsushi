// The unit tests of each layer's condition for building, as the server judges it from a design read:
// what blocks building, what can improve, what's fine, and the count of each inside a layer.
import { expect, test } from "bun:test";
import type { LayerCondition } from "../../../plugins/utsushi/protocol";
import type { DesignRead } from "../../../plugins/utsushi/server/design";
import type { ReadLayer } from "../../../plugins/utsushi/server/design/layers";
import { conditionsOf } from "../../../plugins/utsushi/server/conditions";

// A read of the layers `layers` of the file "Landing page", with the values that couldn't be read
// `unread`, and none of the other parts of a read.
function readOf(layers: ReadLayer[], unread: DesignRead["unread"] = []): DesignRead {
  return {
    form: 3,
    file: "Landing page",
    page: "Home",
    modes: [],
    layers,
    widths: [],
    tokens: [],
    components: [],
    images: [],
    pictures: [],
    unread,
    lacks: [],
    collections: [],
    styles: [],
  };
}

// The count of the layers inside a layer in each condition.
function inside(blocks: number, improve: number, fine: number): LayerCondition["inside"] {
  return { blocks, improve, fine };
}

// A layer with no layer inside, in the condition `condition` for the reasons `reasons`, which uses
// `uses` of the file, where it uses anything.
function leaf(
  id: string,
  name: string,
  condition: LayerCondition["condition"],
  reasons: LayerCondition["reasons"] = [],
  uses?: LayerCondition["uses"],
): LayerCondition {
  return {
    id,
    name,
    condition,
    reasons,
    inside: inside(0, 0, 0),
    ...(uses === undefined ? {} : { uses }),
    children: [],
  };
}

const COLOR = { r: 0.1, g: 0.2, b: 0.3, a: 1 };
const SOLID = { type: "SOLID", color: COLOR };

// A text whose color and font values the file names.
const TITLE: ReadLayer = {
  id: "1:3",
  name: "Title",
  type: "TEXT",
  fills: [SOLID],
  names: { "fills/0/color": { token: "text/heading" }, style: { token: "Heading" } },
};

// TITLE as the server judges it: fine, with what it uses.
const TITLE_JUDGED = leaf(
  "1:3",
  "Title",
  "fine",
  [],
  [
    { kind: "variable", name: "text/heading" },
    { kind: "style", name: "Heading" },
  ],
);

// What a frame of stack() uses, as the server gives it beside its condition.
const STACK_USES: LayerCondition["uses"] = [
  { kind: "variable", name: "gap/section" },
  { kind: "variable", name: "space/24" },
  { kind: "variable", name: "surface/page" },
];

// A frame in Auto Layout whose fill, gap, and padding the file names.
function stack(id: string, children: ReadLayer[]): ReadLayer {
  return {
    id,
    name: "Stack",
    type: "FRAME",
    layoutMode: "VERTICAL",
    itemSpacing: 16,
    paddingTop: 24,
    fills: [SOLID],
    names: {
      "fills/0/color": { token: "surface/page" },
      itemSpacing: { token: "gap/section" },
      paddingTop: { token: "space/24" },
    },
    children,
  };
}

test("Given a frame in Auto Layout that holds a frame in Auto Layout and a text, each value of them named by the file, when the server judges the read, then each is fine, and each frame counts the layers inside it", () => {
  const read = readOf([stack("1:1", [stack("1:2", [TITLE])])]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Stack",
      condition: "fine",
      reasons: [],
      uses: STACK_USES,
      inside: inside(0, 0, 2),
      children: [
        {
          id: "1:2",
          name: "Stack",
          condition: "fine",
          reasons: [],
          uses: STACK_USES,
          inside: inside(0, 0, 1),
          children: [TITLE_JUDGED],
        },
      ],
    },
  ]);
});

test("Given two frames read, when the server judges the read, then it gives each, in the order read", () => {
  const read = readOf([
    { id: "1:1", name: "Hero", type: "FRAME" },
    { id: "2:1", name: "Footer", type: "FRAME" },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Hero", "fine"), leaf("2:1", "Footer", "fine")]);
});

test("Given a frame without Auto Layout that holds a text, when the server judges the read, then the frame blocks building, as its layers are placed without Auto Layout", () => {
  const read = readOf([{ id: "1:1", name: "Hero", type: "FRAME", children: [TITLE] }]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Hero",
      condition: "blocks",
      reasons: ["no-auto-layout"],
      inside: inside(0, 0, 1),
      children: [TITLE_JUDGED],
    },
  ]);
});

test("Given a frame whose Auto Layout is NONE, when the server judges the read, then it blocks building", () => {
  const read = readOf([
    { id: "1:1", name: "Hero", type: "FRAME", layoutMode: "NONE", children: [TITLE] },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Hero",
      condition: "blocks",
      reasons: ["no-auto-layout"],
      inside: inside(0, 0, 1),
      children: [TITLE_JUDGED],
    },
  ]);
});

test("Given a group that holds a text, when the server judges the read, then the group blocks building, as a group has no Auto Layout", () => {
  const read = readOf([
    stack("1:1", [{ id: "1:2", name: "Card", type: "GROUP", children: [TITLE] }]),
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Stack",
      condition: "fine",
      reasons: [],
      uses: STACK_USES,
      inside: inside(1, 0, 1),
      children: [
        {
          id: "1:2",
          name: "Card",
          condition: "blocks",
          reasons: ["no-auto-layout"],
          inside: inside(0, 0, 1),
          children: [TITLE_JUDGED],
        },
      ],
    },
  ]);
});

test("Given a component set that holds its variants without Auto Layout, when the server judges the read, then it's fine, as a component set defines its variants and lays nothing out", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Button",
      type: "COMPONENT_SET",
      children: [stack("1:2", [])],
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Button",
      condition: "fine",
      reasons: [],
      inside: inside(0, 0, 1),
      children: [leaf("1:2", "Stack", "fine", [], STACK_USES)],
    },
  ]);
});

test("Given a frame without Auto Layout that holds no layer, when the server judges the read, then it's fine, as it places nothing", () => {
  const read = readOf([{ id: "1:1", name: "Spacer", type: "FRAME" }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Spacer", "fine")]);
});

test("Given a group without Auto Layout that holds vectors alone, at any depth, when the server judges the read, then it's fine with each of them, as Figma draws an illustration as images", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Logo",
      type: "GROUP",
      children: [
        { id: "1:2", name: "Mark", type: "VECTOR", fills: [SOLID] },
        {
          id: "1:3",
          name: "Letters",
          type: "FRAME",
          children: [{ id: "1:4", name: "U", type: "BOOLEAN_OPERATION" }],
        },
      ],
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Logo",
      condition: "fine",
      reasons: [],
      inside: inside(0, 0, 3),
      children: [
        leaf("1:2", "Mark", "fine"),
        {
          id: "1:3",
          name: "Letters",
          condition: "fine",
          reasons: [],
          inside: inside(0, 0, 1),
          children: [leaf("1:4", "U", "fine")],
        },
      ],
    },
  ]);
});

test("Given a group without Auto Layout that holds a vector and a text, when the server judges the read, then it blocks building, as the text is no part of a drawing", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Badge",
      type: "GROUP",
      children: [{ id: "1:2", name: "Mark", type: "VECTOR" }, TITLE],
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Badge",
      condition: "blocks",
      reasons: ["no-auto-layout"],
      inside: inside(0, 0, 2),
      children: [leaf("1:2", "Mark", "fine"), TITLE_JUDGED],
    },
  ]);
});

test("Given a value of a layer that couldn't be read, when the server judges the read, then the layer blocks building", () => {
  const read = readOf(
    [stack("1:1", [{ id: "1:2", name: "Button", type: "INSTANCE" }])],
    [{ layer: "1:2", kind: "component", why: "Figma names no component" }],
  );

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Stack",
      condition: "fine",
      reasons: [],
      uses: STACK_USES,
      inside: inside(1, 0, 0),
      children: [leaf("1:2", "Button", "blocks", ["unread-value"])],
    },
  ]);
});

test("Given a value that couldn't be read of a layer inside a use of a component, when the server judges the read, then the use blocks building, as the tree shows a use without its layers", () => {
  const read = readOf(
    [{ id: "1:2", name: "Button", type: "INSTANCE" }],
    [{ layer: "I1:2;5:6;7:8", kind: "opacity", why: "Figma gives no value of it" }],
  );

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "blocks", ["unread-value"])]);
});

test("Given values that couldn't be read of no layer, or of a layer not read, when the server judges the read, then each layer read is fine", () => {
  const read = readOf(
    [{ id: "1:2", name: "Button", type: "INSTANCE" }],
    [
      { kind: "widths and themes", why: "the file keeps them in another form" },
      { layer: "9:9", kind: "image", why: "Figma drew no image of the layer" },
    ],
  );

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "fine")]);
});

test("Given a frame whose fill is a color tied to no variable or style, when the server judges the read, then it can improve", () => {
  const read = readOf([{ id: "1:1", name: "Hero", type: "FRAME", fills: [SOLID] }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Hero", "improve", ["raw-color"])]);
});

test("Given a rectangle whose stroke is a color tied to no variable or style, when the server judges the read, then it can improve", () => {
  const read = readOf([{ id: "1:1", name: "Rule", type: "RECTANGLE", strokes: [SOLID] }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Rule", "improve", ["raw-color"])]);
});

test("Given a gradient fill tied to no variable or style, when the server judges the read, then the layer can improve", () => {
  const gradient = { type: "GRADIENT_LINEAR", gradientStops: [] };
  const read = readOf([{ id: "1:1", name: "Hero", type: "FRAME", fills: [gradient] }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Hero", "improve", ["raw-color"])]);
});

test("Given a gradient fill from a paint style and a fill whose gradient stop a variable gives, when the server judges the read, then the layer is fine", () => {
  const gradient = { type: "GRADIENT_LINEAR", gradientStops: [] };
  const read = readOf([
    {
      id: "1:1",
      name: "Hero",
      type: "FRAME",
      fills: [gradient],
      names: { fills: { style: "Brand gradient" } },
    },
    {
      id: "2:1",
      name: "Footer",
      type: "FRAME",
      fills: [SOLID, gradient],
      names: {
        "fills/0/color": { token: "surface/page" },
        "fills/1/gradientStops/0/color": { token: "brand/start" },
      },
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    leaf("1:1", "Hero", "fine", [], [{ kind: "style", name: "Brand gradient" }]),
    leaf(
      "2:1",
      "Footer",
      "fine",
      [],
      [
        { kind: "variable", name: "brand/start" },
        { kind: "variable", name: "surface/page" },
      ],
    ),
  ]);
});

test("Given two fills, the first tied to a variable and the second tied to nothing, when the server judges the read, then the layer can improve", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Hero",
      type: "FRAME",
      fills: [SOLID, SOLID],
      names: { "fills/0/color": { token: "surface/page" } },
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    leaf("1:1", "Hero", "improve", ["raw-color"], [{ kind: "variable", name: "surface/page" }]),
  ]);
});

test("Given a hidden fill and a picture's fill, each tied to nothing, when the server judges the read, then the layer is fine, as neither is a color shown", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Photo",
      type: "RECTANGLE",
      fills: [
        { ...SOLID, visible: false },
        { type: "IMAGE", imageRef: "abc" },
      ],
    },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Photo", "fine")]);
});

test("Given a frame in Auto Layout whose padding is tied to no variable, when the server judges the read, then it can improve", () => {
  const read = readOf([
    { id: "1:1", name: "Card", type: "FRAME", layoutMode: "HORIZONTAL", paddingLeft: 12 },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Card", "improve", ["raw-spacing"])]);
});

test("Given a frame in Auto Layout whose gap is tied to no variable, when the server judges the read, then it can improve", () => {
  const read = readOf([
    { id: "1:1", name: "Card", type: "FRAME", layoutMode: "HORIZONTAL", itemSpacing: 8 },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Card", "improve", ["raw-spacing"])]);
});

test("Given a frame in Auto Layout whose gap and padding are 0, and whose items are spread with space between, each tied to nothing, when the server judges the read, then it's fine, as no length is set", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Bar",
      type: "FRAME",
      layoutMode: "HORIZONTAL",
      primaryAxisAlignItems: "SPACE_BETWEEN",
      itemSpacing: 24,
      paddingLeft: 0,
    },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Bar", "fine")]);
});

test("Given a frame without Auto Layout whose padding is tied to nothing, when the server judges the read, then it's fine, as the padding lays nothing out", () => {
  const read = readOf([{ id: "1:1", name: "Card", type: "FRAME", paddingLeft: 12 }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Card", "fine")]);
});

test("Given a rectangle whose corner radius is tied to no variable, when the server judges the read, then it can improve", () => {
  const read = readOf([{ id: "1:1", name: "Tile", type: "RECTANGLE", cornerRadius: 8 }]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Tile", "improve", ["raw-radius"])]);
});

test("Given a rectangle whose corners differ, each tied to nothing, when the server judges the read, then it can improve", () => {
  const read = readOf([
    { id: "1:1", name: "Tab", type: "RECTANGLE", rectangleCornerRadii: [8, 8, 0, 0] },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:1", "Tab", "improve", ["raw-radius"])]);
});

test("Given a rectangle whose corners variables give, and one of no corner radius, when the server judges the read, then each is fine", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Tile",
      type: "RECTANGLE",
      cornerRadius: 8,
      rectangleCornerRadii: [8, 8, 8, 8],
      names: {
        "rectangleCornerRadii/RECTANGLE_TOP_LEFT_CORNER_RADIUS": { token: "radius/card" },
      },
    },
    { id: "1:2", name: "Square", type: "RECTANGLE", cornerRadius: 0 },
  ]);

  expect(conditionsOf(read)).toEqual([
    leaf("1:1", "Tile", "fine", [], [{ kind: "variable", name: "radius/card" }]),
    leaf("1:2", "Square", "fine"),
  ]);
});

test("Given a text with no text style, when the server judges the read, then it can improve", () => {
  const read = readOf([{ ...TITLE, names: { "fills/0/color": { token: "text/heading" } } }]);

  expect(conditionsOf(read)).toEqual([
    leaf(
      "1:3",
      "Title",
      "improve",
      ["no-text-style"],
      [{ kind: "variable", name: "text/heading" }],
    ),
  ]);
});

test("Given a frame without Auto Layout whose fill is tied to nothing, inside a frame in Auto Layout whose padding is tied to nothing, when the server judges the read, then the inner blocks building for both reasons, and the outer can improve, counting it", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Page",
      type: "FRAME",
      layoutMode: "VERTICAL",
      paddingTop: 40,
      children: [{ id: "1:2", name: "Hero", type: "FRAME", fills: [SOLID], children: [TITLE] }],
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Page",
      condition: "improve",
      reasons: ["raw-spacing"],
      inside: inside(1, 0, 1),
      children: [
        {
          id: "1:2",
          name: "Hero",
          condition: "blocks",
          reasons: ["no-auto-layout", "raw-color"],
          inside: inside(0, 0, 1),
          children: [TITLE_JUDGED],
        },
      ],
    },
  ]);
});

test("Given a hidden frame without Auto Layout whose fill is tied to nothing, holding a text with no style, when the server judges the read, then it and its layers are fine, as Claude Code builds no hidden layer", () => {
  const read = readOf(
    [
      {
        id: "1:1",
        name: "Draft",
        type: "FRAME",
        visible: false,
        fills: [SOLID],
        children: [{ id: "1:2", name: "Note", type: "TEXT" }],
      },
    ],
    [{ layer: "1:2", kind: "style/lineHeightPx", why: "Figma gives no line height in pixels" }],
  );

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Draft",
      condition: "fine",
      reasons: [],
      inside: inside(0, 0, 1),
      children: [leaf("1:2", "Note", "fine")],
    },
  ]);
});

test("Given a use of a component that changes nothing, whose fill and padding are tied to nothing, when the server judges the read, then it's fine, as its values are its component's to name", () => {
  const read = readOf([
    {
      id: "1:2",
      name: "Button",
      type: "INSTANCE",
      layoutMode: "HORIZONTAL",
      paddingLeft: 12,
      cornerRadius: 8,
      fills: [SOLID],
    },
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "fine")]);
});

// What a use of button() uses: its component alone, where no change of it names a value.
const BUTTON: LayerCondition["uses"] = [{ kind: "component", name: "Button" }];

// A use of a component, whose values are those of its component but for the changes `changes`.
function button(changes: ReadLayer["changes"]): ReadLayer {
  return {
    id: "1:2",
    name: "Button",
    type: "INSTANCE",
    layoutMode: "HORIZONTAL",
    paddingLeft: 12,
    fills: [SOLID],
    component: { name: "Button" },
    changes,
  };
}

test("Given a use of a component whose change sets its label's color tied to nothing, when the server judges the read, then the use can improve, as its component doesn't give that color", () => {
  const read = readOf([button([{ layer: "I1:2;3:1", name: "Label", values: { fills: [SOLID] } }])]);

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "improve", ["raw-color"], BUTTON)]);
});

test("Given a use of a component whose change sets its label's color from a variable, when the server judges the read, then the use is fine", () => {
  const read = readOf([
    button([
      {
        layer: "I1:2;3:1",
        name: "Label",
        values: { fills: [SOLID] },
        names: { "fills/0/color": { token: "text/on-accent" } },
      },
    ]),
  ]);

  expect(conditionsOf(read)).toEqual([
    leaf("1:2", "Button", "fine", [], [{ kind: "variable", name: "text/on-accent" }, ...BUTTON]),
  ]);
});

test("Given a use of a component whose change sets its padding tied to nothing, when the server judges the read, then the use can improve", () => {
  const read = readOf([button([{ layer: "1:2", name: "Button", values: { paddingLeft: 20 } }])]);

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "improve", ["raw-spacing"], BUTTON)]);
});

test("Given a use of a component whose change sets its corner radius tied to nothing, when the server judges the read, then the use can improve", () => {
  const read = readOf([button([{ layer: "1:2", name: "Button", values: { cornerRadius: 6 } }])]);

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "improve", ["raw-radius"], BUTTON)]);
});

test("Given a use of a component whose change sets a text and its opacity, when the server judges the read, then the use is fine, as neither is a value that the file names", () => {
  const read = readOf([
    button([{ layer: "I1:2;3:1", name: "Label", values: { characters: "Buy", opacity: 0.5 } }]),
  ]);

  expect(conditionsOf(read)).toEqual([leaf("1:2", "Button", "fine", [], BUTTON)]);
});

test("Given a frame whose fill a token gives, holding a use of a component, when the server judges the read, then each layer gives what it uses beside its condition", () => {
  const read = readOf([
    {
      id: "1:1",
      name: "Hero",
      type: "FRAME",
      layoutMode: "VERTICAL",
      fills: [SOLID],
      names: { "fills/0/color": { token: "surface/page" } },
      children: [
        { id: "1:2", name: "Logo", type: "INSTANCE", component: { name: "Logo" }, changes: [] },
      ],
    },
  ]);

  expect(conditionsOf(read)).toEqual([
    {
      id: "1:1",
      name: "Hero",
      condition: "fine",
      reasons: [],
      inside: inside(0, 0, 1),
      uses: [{ kind: "variable", name: "surface/page" }],
      children: [leaf("1:2", "Logo", "fine", [], [{ kind: "component", name: "Logo" }])],
    },
  ]);
});
