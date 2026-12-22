// The unit tests of where a layer or a style binds a variable, by the path of the value it binds,
// and of a value without Figma's boundVariables.
import { expect, test } from "bun:test";
import { boundIn, withoutBound } from "../../../../plugins/utsushi/server/design/bound";

const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });

test("Given a layer that binds a variable to a field, when the design reader finds what it binds, then it gives the field's path, the field, and the variable", () => {
  expect(boundIn({ id: "1:1", boundVariables: { itemSpacing: alias("V:1") } })).toEqual([
    { path: "itemSpacing", field: "itemSpacing", id: "V:1" },
  ]);
});

test("Given a layer that binds a variable to the color of its second fill, when the design reader finds what it binds, then it gives the path through the fill", () => {
  const fills = [{ type: "SOLID" }, { type: "SOLID", boundVariables: { color: alias("V:2") } }];

  expect(boundIn({ id: "1:1", fills })).toEqual([
    { path: "fills/1/color", field: "color", id: "V:2" },
  ]);
});

test("Given a layer that binds a list of variables to its fills, when the design reader finds what it binds, then it gives one for each item", () => {
  expect(boundIn({ boundVariables: { fills: [alias("V:1"), alias("V:2")] } })).toEqual([
    { path: "fills/0", field: "fills", id: "V:1" },
    { path: "fills/1", field: "fills", id: "V:2" },
  ]);
});

test("Given a layer that binds a variable to a property of its component, when the design reader finds what it binds, then it gives the path through the property's name", () => {
  expect(boundIn({ boundVariables: { componentProperties: { Label: alias("V:3") } } })).toEqual([
    { path: "componentProperties/Label", field: "componentProperties", id: "V:3" },
  ]);
});

test("Given a layer whose child binds a variable, when the design reader finds what the layer binds, then it gives nothing of the child's", () => {
  const child = { id: "1:2", boundVariables: { opacity: alias("V:4") } };

  expect(boundIn({ id: "1:1", children: [child] })).toEqual([]);
});

test("Given a binding that isn't a variable's alias, when the design reader finds what a layer binds, then it gives nothing of it", () => {
  expect(boundIn({ boundVariables: { opacity: { type: "OTHER", id: "V:5" }, width: 4 } })).toEqual(
    [],
  );
});

test("Given a layer with bindings in its fills and on itself, when the design reader copies it without them, then the copy keeps every other value", () => {
  const layer = {
    id: "1:1",
    fills: [{ type: "SOLID", boundVariables: { color: alias("V:2") } }],
    boundVariables: { itemSpacing: alias("V:1") },
    itemSpacing: 8,
  };

  expect(withoutBound(layer)).toEqual({ id: "1:1", fills: [{ type: "SOLID" }], itemSpacing: 8 });
});
