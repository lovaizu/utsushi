// The unit tests of what Figma draws for a read: the SVG of each layer asked, and the bytes of each
// picture, on a double of a Figma file.
import { expect, test } from "bun:test";
import { drawnOf } from "../../../../figma/src/main/draw";
import { figmaOf } from "../file";

const LOGO = { id: "1:4", name: "Logo", type: "VECTOR", svg: "<svg>logo</svg>" };

test("Given a vector and a picture of the file, when the server asks their images, then the plugin main gives the vector's SVG and the picture's bytes in Base64", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [LOGO] }],
    pictures: { abc: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) },
  });

  expect(await drawnOf(figma, ["1:4"], ["abc"])).toEqual({
    layers: [{ id: "1:4", svg: "<svg>logo</svg>" }],
    pictures: [{ hash: "abc", data: "iVBORw==" }],
  });
});

test("Given a layer and a picture that the file no longer holds, and the file's document, when the server asks their images, then the plugin main gives null for each", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [] }],
  });

  expect(await drawnOf(figma, ["1:9", "0:0"], ["gone"])).toEqual({
    layers: [
      { id: "1:9", svg: null },
      { id: "0:0", svg: null },
    ],
    pictures: [{ hash: "gone", data: null }],
  });
});
