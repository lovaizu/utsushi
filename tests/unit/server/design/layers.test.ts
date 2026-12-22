// The unit tests of how a layer goes in a design read: its values under Figma's names, the name of
// each value that the file names, the uses of components, the layers that go as images, the
// pictures, and the values that couldn't be read.
import { expect, test } from "bun:test";
import type { Export, Json } from "../../../../plugins/utsushi/server/design/capture";
import { layerOf, type Reading } from "../../../../plugins/utsushi/server/design/layers";
import type { Name } from "../../../../plugins/utsushi/server/design/tokens";

const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });

// How the layers of an export with the maps of `from` are read, the variable "V:1" named as the token
// "space/md", and the text style of the key "s1" as the token "Heading/1".
function reading(from: Partial<Export> = {}): Reading {
  const variables: Record<string, Name> = { "V:1": { token: "space/md" } };
  const styles: Record<string, Name> = { s1: { token: "Heading/1" } };
  return {
    from: { document: {}, components: {}, componentSets: {}, styles: {}, ...from },
    variableName: (id) => variables[id],
    styleName: (key) => styles[key],
    images: [],
    pictures: new Set(),
    unread: [],
  };
}

test("Given a frame with a gap bound to a token and a child, when the design reader reads it, then it keeps the frame's values, names the gap by the token, and reads the child", () => {
  const frame = {
    id: "1:1",
    name: "Card",
    type: "FRAME",
    itemSpacing: 16,
    boundVariables: { itemSpacing: alias("V:1") },
    children: [{ id: "1:2", name: "Box", type: "RECTANGLE", cornerRadius: 4 }],
  };

  expect(layerOf(frame, reading())).toEqual({
    id: "1:1",
    name: "Card",
    type: "FRAME",
    itemSpacing: 16,
    names: { itemSpacing: { token: "space/md" } },
    children: [{ id: "1:2", name: "Box", type: "RECTANGLE", cornerRadius: 4 }],
  });
});

test.each([
  ["fill", "fills"],
  ["fills", "fills"],
  ["stroke", "strokes"],
  ["strokes", "strokes"],
  ["effect", "effects"],
  ["effects", "effects"],
  ["grid", "layoutGrids"],
])(
  "Given a layer with a style of the kind %s, when the design reader reads it, then it names its field %s by the style",
  (kind, field) => {
    const box = { id: "1:2", name: "Box", type: "FRAME", styles: { [kind]: "5:2" } };
    const from = { styles: { "5:2": { key: "p1", name: "Brand/Primary", styleType: "FILL" } } };

    expect(layerOf(box, reading(from)).names).toEqual({ [field]: { style: "Brand/Primary" } });
  },
);

test("Given a text with a text style that the capture holds, when the design reader reads it, then it names its style by the style's token", () => {
  const title = {
    id: "1:3",
    name: "Title",
    type: "TEXT",
    style: { lineHeightPx: 58 },
    styles: { text: "5:1" },
  };
  const from = { styles: { "5:1": { key: "s1", name: "Heading/1", styleType: "TEXT" } } };

  expect(layerOf(title, reading(from)).names).toEqual({ style: { token: "Heading/1" } });
});

test("Given a layer with an effect style of a library, when the design reader reads it, then it names its effects by the style, and names why its values are the layer's own", () => {
  const given = reading({
    styles: { "5:3": { key: "lib", name: "Shadow/lg", styleType: "EFFECT" } },
  });
  const card = { id: "1:4", name: "Card", type: "FRAME", effects: [], styles: { effect: "5:3" } };

  const layer = layerOf(card, given);

  expect(layer.names).toEqual({ effects: { style: "Shadow/lg" } });
  expect(given.unread).toEqual([
    {
      layer: "1:4",
      kind: "style",
      why: "the style \"Shadow/lg\" comes from a library, whose values Utsushi can't read, so it goes with the layer's own values",
    },
  ]);
});

test("Given a layer with a style that the export doesn't describe, when the design reader reads it, then it names no style, and names why", () => {
  const given = reading();
  const box = { id: "1:2", name: "Box", type: "RECTANGLE", styles: { fill: "5:9" } };

  const layer = layerOf(box, given);

  expect(layer.names).toBeUndefined();
  expect(given.unread).toEqual([
    {
      layer: "1:2",
      kind: "style",
      why: "Figma names a style of the id 5:9 that it doesn't describe",
    },
  ]);
});

test("Given a layer with a style of a kind that Figma's REST API doesn't name, when the design reader reads it, then it names the value of that kind's own name", () => {
  const box = { id: "1:2", name: "Box", type: "RECTANGLE", styles: { outline: "5:2" } };
  const from = { styles: { "5:2": { key: "p1", name: "Outline", styleType: "FILL" } } };

  expect(layerOf(box, reading(from)).names).toEqual({ outline: { style: "Outline" } });
});

test("Given a layer with a value bound to a variable that the capture doesn't hold, when the design reader reads it, then it keeps the raw value, and names why by the value's path", () => {
  const given = reading();
  const box = {
    id: "1:2",
    name: "Box",
    type: "RECTANGLE",
    opacity: 0.5,
    boundVariables: { opacity: alias("V:9") },
  };

  const layer = layerOf(box, given);

  expect(layer).toEqual({ id: "1:2", name: "Box", type: "RECTANGLE", opacity: 0.5 });
  expect(given.unread).toEqual([
    {
      layer: "1:2",
      kind: "opacity",
      why: "the value comes from a variable that the file doesn't hold, such as one of a library, so it goes as its raw value",
    },
  ]);
});

test.each(["VECTOR", "BOOLEAN_OPERATION", "STAR", "REGULAR_POLYGON"])(
  "Given a layer of the type %s with a child, when the design reader reads it, then it goes as an image, without its children",
  (type) => {
    const given = reading();
    const drawing = { id: "1:6", name: "Logo", type, children: [{ id: "1:7", type: "VECTOR" }] };

    const layer = layerOf(drawing, given);

    expect(layer).toEqual({ id: "1:6", name: "Logo", type });
    expect(given.images).toEqual(["1:6"]);
  },
);

test("Given a layer whose fill is a picture, when the design reader reads it, then it adds the picture's image hash", () => {
  const given = reading();
  const photo = {
    id: "1:5",
    name: "Photo",
    type: "RECTANGLE",
    fills: [{ type: "IMAGE", scaleMode: "FILL", imageRef: "abc123" }],
  };

  layerOf(photo, given);

  expect([...given.pictures]).toEqual(["abc123"]);
});

test("Given a use of a variant of a component set that changes a text, when the design reader reads it, then it names the set and the variant, and the change, in place of its layers", () => {
  const button = {
    id: "1:3",
    name: "Button",
    type: "INSTANCE",
    componentId: "4:2",
    overrides: [{ id: "I1:3;4:3", overriddenFields: ["characters"] }],
    children: [
      {
        id: "I1:3;4:3",
        name: "Label",
        type: "TEXT",
        characters: "Start",
        style: { lineHeightPx: 24 },
      },
    ],
  };
  const from = {
    components: { "4:2": { name: "State=Default", componentSetId: "4:1" } },
    componentSets: { "4:1": { name: "Button" } },
  };

  expect(layerOf(button, reading(from))).toEqual({
    id: "1:3",
    name: "Button",
    type: "INSTANCE",
    componentId: "4:2",
    overrides: [{ id: "I1:3;4:3", overriddenFields: ["characters"] }],
    component: { name: "Button", variant: "State=Default" },
    changes: [{ layer: "I1:3;4:3", name: "Label", values: { characters: "Start" } }],
  });
});

test("Given a use of a component of no set, when the design reader reads it, then it names the component alone", () => {
  const icon = { id: "1:8", name: "Icon", type: "INSTANCE", componentId: "6:1" };
  const from = { components: { "6:1": { name: "Icon/Arrow" } } };

  expect(layerOf(icon, reading(from)).component).toEqual({ name: "Icon/Arrow" });
});

test("Given a use of a component that the export doesn't describe, when the design reader reads it, then it names no component, and names why", () => {
  const given = reading();
  const icon = { id: "1:8", name: "Icon", type: "INSTANCE", componentId: "6:9" };

  const layer = layerOf(icon, given);

  expect(layer.component).toBeUndefined();
  expect(given.unread).toEqual([
    {
      layer: "1:8",
      kind: "component",
      why: "Figma names no component that the use of a component uses",
    },
  ]);
});

test("Given a use of a component that changes its own opacity, bound to a token, when the design reader reads it, then the change gives the value and the token's name", () => {
  const button = {
    id: "1:3",
    name: "Button",
    type: "INSTANCE",
    componentId: "6:1",
    opacity: 0.5,
    boundVariables: { opacity: alias("V:1") },
    overrides: [{ id: "1:3", overriddenFields: ["opacity"] }],
  };
  const from = { components: { "6:1": { name: "Button" } } };

  expect(layerOf(button, reading(from)).changes).toEqual([
    {
      layer: "1:3",
      name: "Button",
      values: { opacity: 0.5 },
      names: { opacity: { token: "space/md" } },
    },
  ]);
});

test("Given a use of a component that changes the picture of a layer in it, when the design reader reads it, then it adds the picture's image hash", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "I1:3;6:2", overriddenFields: ["fills"] }],
    children: [
      {
        id: "I1:3;6:2",
        name: "Photo",
        type: "RECTANGLE",
        fills: [{ type: "IMAGE", imageRef: "def456" }],
      },
    ],
  };

  layerOf(card, given);

  expect([...given.pictures]).toEqual(["def456"]);
});

test("Given a use of a component that changes a layer it doesn't hold, when the design reader reads it, then it gives no change of it, and names why", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "I1:3;6:9", overriddenFields: ["fills"] }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([]);
  expect(given.unread).toEqual([
    {
      layer: "1:3",
      kind: "change",
      why: "Figma names a change of the layer I1:3;6:9, which the use of a component doesn't hold",
    },
  ]);
});

test("Given a use of a component that changes a value of which Figma gives none, when the design reader reads it, then the change goes without it, and names why", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "1:3", overriddenFields: ["textStyleId"] }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([{ layer: "1:3", name: "Card", values: {} }]);
  expect(given.unread).toEqual([
    {
      layer: "1:3",
      kind: "textStyleId",
      why: "Figma names the value as changed, and gives no value of it",
    },
  ]);
});

test("Given a text without its line height in pixels, when the design reader reads it, then it names why among what it couldn't read", () => {
  const given = reading();
  const title = { id: "1:2", name: "Title", type: "TEXT", style: { fontSize: 16 } };

  layerOf(title, given);

  expect(given.unread).toEqual([
    {
      layer: "1:2",
      kind: "style/lineHeightPx",
      why: "Figma gives no line height in pixels for the text",
    },
  ]);
});

test("Given a text with its Auto line height in pixels, when the design reader reads it, then it keeps the pixels that Figma laid it out with, and names nothing unread", () => {
  const given = reading();
  const style = { fontSize: 48, lineHeightPx: 58.09, lineHeightUnit: "INTRINSIC_%" };
  const title: Json = { id: "1:2", name: "Title", type: "TEXT", style };

  const layer = layerOf(title, given);

  expect(layer.style).toEqual(style);
  expect(given.unread).toEqual([]);
});

test("Given a use of a component that changes a text inside a frame of it, when the design reader reads it, then the change names the text", () => {
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "I1:3;6:3", overriddenFields: ["characters"] }],
    children: [
      { id: "I1:3;6:4", name: "Media", type: "FRAME" },
      {
        id: "I1:3;6:2",
        name: "Body",
        type: "FRAME",
        children: [{ id: "I1:3;6:3", name: "Text", type: "TEXT", characters: "Hi" }],
      },
    ],
  };

  const layer = layerOf(card, reading({ components: { "6:1": { name: "Card" } } }));

  expect(layer.changes).toEqual([
    { layer: "I1:3;6:3", name: "Text", values: { characters: "Hi" } },
  ]);
});

test("Given a use of a component that changes the fills of a layer bound to a token, and binds its opacity unchanged, when the design reader reads it, then the change names the fill's token alone", () => {
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "I1:3;6:2", overriddenFields: ["fills"] }],
    children: [
      {
        id: "I1:3;6:2",
        name: "Box",
        type: "RECTANGLE",
        opacity: 1,
        fills: [{ type: "SOLID", boundVariables: { color: alias("V:1") } }],
        boundVariables: { opacity: alias("V:1") },
      },
    ],
  };

  const layer = layerOf(card, reading({ components: { "6:1": { name: "Card" } } }));

  expect(layer.changes).toEqual([
    {
      layer: "I1:3;6:2",
      name: "Box",
      values: { fills: [{ type: "SOLID" }] },
      names: { "fills/0/color": { token: "space/md" } },
    },
  ]);
});

test("Given a use of a component that changes its own width and height, which Figma's export gives in the layer's box, when the design reader reads it, then the change gives them from the box", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    absoluteBoundingBox: { x: -40, y: 12, width: 760, height: 696 },
    overrides: [{ id: "1:3", overriddenFields: ["height", "width"] }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([
    { layer: "1:3", name: "Card", values: { height: 696, width: 760 } },
  ]);
  expect(given.unread).toEqual([]);
});

test("Given a use of a component that changes the width of a rotated layer, whose box isn't its width, when the design reader reads it, then the change goes without it, and names why", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    rotation: 0.5,
    absoluteBoundingBox: { x: 0, y: 0, width: 80, height: 60 },
    overrides: [{ id: "1:3", overriddenFields: ["width"] }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([{ layer: "1:3", name: "Card", values: {} }]);
  expect(given.unread).toEqual([
    {
      layer: "1:3",
      kind: "width",
      why: "Figma names the value as changed, and gives no value of it",
    },
  ]);
});

test.each([
  ["visible", true],
  ["opacity", 1],
  ["counterAxisAlignItems", "MIN"],
  ["paddingLeft", 0],
  ["paddingRight", 0],
  ["paddingTop", 0],
  ["paddingBottom", 0],
])(
  "Given a use of a component that changes %s of a layer to its default, which Figma's export leaves out, when the design reader reads it, then the change gives the default %p",
  (field, value) => {
    const given = reading({ components: { "6:1": { name: "Card" } } });
    const card = {
      id: "1:3",
      name: "Card",
      type: "INSTANCE",
      componentId: "6:1",
      overrides: [{ id: "I1:3;6:2", overriddenFields: [field] }],
      children: [{ id: "I1:3;6:2", name: "Body", type: "FRAME" }],
    };

    const layer = layerOf(card, given);

    expect(layer.changes).toEqual([
      { layer: "I1:3;6:2", name: "Body", values: { [field]: value } },
    ]);
    expect(given.unread).toEqual([]);
  },
);

test("Given a use of a component that changes the font of a text, which Figma's export gives in the text's style and leaves italic out, when the design reader reads it, then the change gives each from the style, italic as not italic", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const style = {
    fontFamily: "Noto Sans JP",
    fontPostScriptName: "NotoSansJP-Medium",
    fontWeight: 500,
    lineHeightPx: 24,
  };
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [
      {
        id: "I1:3;6:3",
        overriddenFields: ["fontFamily", "fontPostScriptName", "fontWeight", "italic"],
      },
    ],
    children: [{ id: "I1:3;6:3", name: "Title", type: "TEXT", style }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([
    {
      layer: "I1:3;6:3",
      name: "Title",
      values: {
        fontFamily: "Noto Sans JP",
        fontPostScriptName: "NotoSansJP-Medium",
        fontWeight: 500,
        italic: false,
      },
    },
  ]);
  expect(given.unread).toEqual([]);
});

test("Given a use of a component that changes the fill style that a text inherits, which Figma's export gives as the style of its fills, when the design reader reads it, then the change gives the fills and names them by the style", () => {
  const given = reading({
    components: { "6:1": { name: "Card" } },
    styles: { "5:2": { key: "p1", name: "font-color", styleType: "FILL" } },
  });
  const fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0, a: 1 } }];
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "I1:3;6:3", overriddenFields: ["inheritFillStyleId"] }],
    children: [
      {
        id: "I1:3;6:3",
        name: "Title",
        type: "TEXT",
        fills,
        styles: { fill: "5:2" },
        style: { lineHeightPx: 24 },
      },
    ],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([
    {
      layer: "I1:3;6:3",
      name: "Title",
      values: { fills },
      names: { fills: { style: "font-color" } },
    },
  ]);
  expect(given.unread).toEqual([]);
});

test("Given a use of a component that changes the fill style that a layer without fills inherits, when the design reader reads it, then the change goes without it, and names why", () => {
  const given = reading({ components: { "6:1": { name: "Card" } } });
  const card = {
    id: "1:3",
    name: "Card",
    type: "INSTANCE",
    componentId: "6:1",
    overrides: [{ id: "1:3", overriddenFields: ["inheritFillStyleId"] }],
  };

  const layer = layerOf(card, given);

  expect(layer.changes).toEqual([{ layer: "1:3", name: "Card", values: {} }]);
  expect(given.unread).toEqual([
    {
      layer: "1:3",
      kind: "inheritFillStyleId",
      why: "Figma names the value as changed, and gives no value of it",
    },
  ]);
});
