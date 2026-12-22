// The unit tests of what the server takes from the plugin's answer to an ask of a capture.
import { expect, test } from "bun:test";
import { capturedOf } from "../../../../plugins/utsushi/server/design/capture";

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
  expect(capturedOf({ capture: capture() })).toEqual({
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
  const style = {
    id: "S:s1,",
    key: "s1",
    name: "Heading/1",
    type: "TEXT",
    values: {},
    boundVariables: {},
  };

  const read = capturedOf({ capture: capture({ components: [component], styles: [style] }) });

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

  const read = capturedOf({ capture: capture({ variables, collections }) });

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
  expect(capturedOf({ missing: ["1:9"] })).toEqual({ missing: ["1:9"] });
});

test("Given what Figma said where it failed to capture, when the server reads the answer, then it gives what Figma said", () => {
  expect(capturedOf({ failed: "Error: in exportAsync: Failed to export node." })).toEqual({
    failed: "Error: in exportAsync: Failed to export node.",
  });
});
