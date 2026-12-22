// The unit tests of what a layer uses of the file's variables, styles, and components, as the server
// gives it beside the layer's condition: each kind, each once, and none.
import { expect, test } from "bun:test";
import type { ReadLayer } from "../../../plugins/utsushi/server/design/layers";
import { usesOf } from "../../../plugins/utsushi/server/uses";

test("Given a layer of no named value and no component, when the server finds what it uses, then it uses nothing", () => {
  const layer: ReadLayer = { id: "1:1", name: "Card", type: "FRAME", itemSpacing: 8 };

  expect(usesOf(layer)).toEqual([]);
});

test("Given a frame whose fill, gap, and padding variables give, two of them one token and one a variable that's no token, when the server finds what it uses, then it uses each variable once, by name", () => {
  const layer: ReadLayer = {
    id: "1:1",
    name: "Stack",
    type: "FRAME",
    names: {
      "fills/0/color": { token: "surface/page" },
      paddingTop: { token: "space/24" },
      paddingBottom: { token: "space/24" },
      itemSpacing: { variable: "Legacy gap" },
    },
  };

  expect(usesOf(layer)).toEqual([
    { kind: "variable", name: "Legacy gap" },
    { kind: "variable", name: "space/24" },
    { kind: "variable", name: "surface/page" },
  ]);
});

test("Given a text of a text style and a paint style, and a frame of an effect style and a stroke style, when the server finds what each uses, then each uses its styles, by name", () => {
  const text: ReadLayer = {
    id: "1:2",
    name: "Title",
    type: "TEXT",
    names: { style: { token: "Heading" }, fills: { style: "Ink" } },
  };
  const frame: ReadLayer = {
    id: "1:3",
    name: "Card",
    type: "FRAME",
    names: { effects: { token: "Shadow/Low" }, strokes: { style: "Rule" } },
  };

  expect([usesOf(text), usesOf(frame)]).toEqual([
    [
      { kind: "style", name: "Heading" },
      { kind: "style", name: "Ink" },
    ],
    [
      { kind: "style", name: "Rule" },
      { kind: "style", name: "Shadow/Low" },
    ],
  ]);
});

test("Given a frame of a layout grid style, when the server finds what it uses, then it uses the style", () => {
  const layer: ReadLayer = {
    id: "1:1",
    name: "Page",
    type: "FRAME",
    names: { layoutGrids: { style: "Columns/12" } },
  };

  expect(usesOf(layer)).toEqual([{ kind: "style", name: "Columns/12" }]);
});

test("Given a text whose text style and whose color a token of the same name give, when the server finds what it uses, then it uses the style and the variable, each under its kind", () => {
  const layer: ReadLayer = {
    id: "1:2",
    name: "Title",
    type: "TEXT",
    names: { style: { token: "Heading" }, "fills/0/color": { token: "Heading" } },
  };

  expect(usesOf(layer)).toEqual([
    { kind: "variable", name: "Heading" },
    { kind: "style", name: "Heading" },
  ]);
});

test("Given a use of a variant of a component set, whose own fill and whose changes of its label's color and font name values, when the server finds what it uses, then it uses the variables, the style, and the component with its variant", () => {
  const layer: ReadLayer = {
    id: "1:4",
    name: "Buy",
    type: "INSTANCE",
    names: { "fills/0/color": { token: "action/primary" } },
    component: { name: "Button", variant: "State=Hover" },
    changes: [
      {
        layer: "I1:4;2:1",
        name: "Label",
        values: { fills: [], style: {} },
        names: { "fills/0/color": { token: "text/on-action" }, style: { token: "Label" } },
      },
      { layer: "I1:4;2:2", name: "Icon", values: { visible: false } },
    ],
  };

  expect(usesOf(layer)).toEqual([
    { kind: "variable", name: "action/primary" },
    { kind: "variable", name: "text/on-action" },
    { kind: "style", name: "Label" },
    { kind: "component", name: "Button", variant: "State=Hover" },
  ]);
});

test("Given a use of a component of no set, when the server finds what it uses, then it uses the component with no variant", () => {
  const layer: ReadLayer = {
    id: "1:4",
    name: "Logo",
    type: "INSTANCE",
    component: { name: "Logo" },
    changes: [],
  };

  expect(usesOf(layer)).toEqual([{ kind: "component", name: "Logo" }]);
});

test("Given a use of a component that Figma doesn't name, when the server finds what it uses, then it uses no component", () => {
  const layer: ReadLayer = { id: "1:4", name: "Logo", type: "INSTANCE", changes: [] };

  expect(usesOf(layer)).toEqual([]);
});
