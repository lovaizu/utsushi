// The unit tests of which messages of the plugin UI the plugin main takes as asks, and what it
// answers to each, on a double of a Figma file.
import { expect, test } from "bun:test";
import { answerOf, askOf, windowOf } from "../../../../figma/src/main/asks";
import { captureOf } from "../../../../figma/src/main/capture";
import { figmaOf } from "../file";

const ADDRESS = "http://localhost:7468";

// Two frames at the top of a page.
const HERO = { id: "1:23", name: "Hero", type: "FRAME" };
const FOOTER = { id: "1:24", name: "Footer", type: "FRAME" };

test("Given an ask of the key, the file, and the version from the server's page, when the plugin main reads it, then it takes it", () => {
  expect(askOf({ id: 1, ask: "hello" }, ADDRESS)).toEqual({ id: 1, ask: "hello" });
});

test("Given an ask of the selection from the server's page, when the plugin main reads it, then it takes it", () => {
  expect(askOf({ id: 2, ask: "selection" }, ADDRESS)).toEqual({ id: 2, ask: "selection" });
});

test("Given an ask to keep a key from the server's page, when the plugin main reads it, then it takes it with the key", () => {
  expect(askOf({ id: 3, ask: "keep-key", key: "AAAAAAAAAAAAAAAAAAAAAA" }, ADDRESS)).toEqual({
    id: 3,
    ask: "keep-key",
    key: "AAAAAAAAAAAAAAAAAAAAAA",
  });
});

test("Given an ask from a page at another origin, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 1, ask: "hello" }, "https://evil.example")).toBeUndefined();
});

test("Given a message that isn't an object, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf("hello", ADDRESS)).toBeUndefined();
});

test("Given an ask without a number as its id, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: "1", ask: "hello" }, ADDRESS)).toBeUndefined();
});

test("Given an ask to keep a key that isn't a string, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 3, ask: "keep-key", key: 5 }, ADDRESS)).toBeUndefined();
});

test("Given an ask of a kind that the protocol doesn't name, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 4, ask: "draw" }, ADDRESS)).toBeUndefined();
});

test("Given an ask of a capture of layers from the server's page, when the plugin main reads it, then it takes it with the layers' ids", () => {
  expect(askOf({ id: 5, ask: "capture", layers: ["1:1"] }, ADDRESS)).toEqual({
    id: 5,
    ask: "capture",
    layers: ["1:1"],
  });
});

test("Given an ask of a capture whose layers hold a number, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 5, ask: "capture", layers: [1] }, ADDRESS)).toBeUndefined();
});

test("Given an ask of images of layers and pictures from the server's page, when the plugin main reads it, then it takes it with both", () => {
  expect(askOf({ id: 6, ask: "images", layers: ["1:4"], pictures: ["abc"] }, ADDRESS)).toEqual({
    id: 6,
    ask: "images",
    layers: ["1:4"],
    pictures: ["abc"],
  });
});

test("Given an ask of images without pictures, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 6, ask: "images", layers: ["1:4"] }, ADDRESS)).toBeUndefined();
});

test("Given a plugin that keeps a key, when the plugin UI asks hello, then the plugin main answers its version, the key, and the file's name", async () => {
  const figma = figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 4, key: "AAAAAAAAAAAAAAAAAAAAAA", file: "Landing page" },
  });
});

test("Given a plugin that keeps no key, when the plugin UI asks hello, then the plugin main answers null as the key", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 4, key: null, file: "Landing page" },
  });
});

test("Given two layers selected, when the plugin UI asks the selection, then the plugin main answers the file's name and each layer's id and name, in Figma's order", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [
      { id: "4:56", name: "Button" },
      { id: "1:23", name: "Hero" },
    ],
  });

  expect(await answerOf(figma, { id: 2, ask: "selection" })).toEqual({
    id: 2,
    answer: {
      file: "Landing page",
      layers: [
        { id: "4:56", name: "Button" },
        { id: "1:23", name: "Hero" },
      ],
      frames: [],
    },
  });
});

test("Given no layer selected, when the plugin UI asks the selection, then the plugin main answers no layer", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 2, ask: "selection" })).toEqual({
    id: 2,
    answer: { file: "Landing page", layers: [], frames: [] },
  });
});

test("Given a page of two frames, when the plugin UI asks the selection, then the plugin main answers each frame's id and name, in Figma's order", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });

  expect(await answerOf(figma, { id: 2, ask: "selection" })).toEqual({
    id: 2,
    answer: {
      file: "Landing page",
      layers: [],
      frames: [
        { id: "1:23", name: "Hero" },
        { id: "1:24", name: "Footer" },
      ],
    },
  });
});

test("Given an ask to select layers from the server's page, when the plugin main reads it, then it takes it with the layers' ids", () => {
  expect(askOf({ id: 2, ask: "select", layers: ["1:24"] }, ADDRESS)).toEqual({
    id: 2,
    ask: "select",
    layers: ["1:24"],
  });
});

test("Given a page of two frames, when the plugin UI asks to select one of them and a layer of no frame, then Figma selects that frame alone, and the plugin main answers", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });

  const answer = await answerOf(figma, { id: 2, ask: "select", layers: ["1:24", "9:99"] });

  expect(answer).toEqual({ id: 2, answer: {} });
  expect(figma.currentPage.selection.map(({ id }) => id)).toEqual(["1:24"]);
});

test("Given a plugin that keeps a key, when the plugin UI asks it to keep another, then the plugin main keeps the other in its place and answers", async () => {
  const figma = figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  const answer = await answerOf(figma, { id: 3, ask: "keep-key", key: "BBBBBBBBBBBBBBBBBBBBBB" });

  expect(answer).toEqual({ id: 3, answer: {} });
  expect(figma.storage.get("key")).toBe("BBBBBBBBBBBBBBBBBBBBBB");
});

test("Given a frame of the file, when the plugin UI asks a capture of it, then the plugin main answers the capture under the ask's id", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [{ id: "1:1", name: "Hero", type: "FRAME" }] }],
  });

  const answer = await answerOf(figma, { id: 5, ask: "capture", layers: ["1:1"] });

  expect(answer).toEqual({ id: 5, answer: await captureOf(figma, ["1:1"]) });
});

test("Given a vector of the file, when the plugin UI asks its image, then the plugin main answers the drawing under the ask's id", async () => {
  const logo = { id: "1:4", name: "Logo", type: "VECTOR", svg: "<svg/>" };
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [logo] }],
  });

  const answer = await answerOf(figma, { id: 6, ask: "images", layers: ["1:4"], pictures: [] });

  expect(answer).toEqual({
    id: 6,
    answer: { layers: [{ id: "1:4", svg: "<svg/>" }], pictures: [] },
  });
});

// What Figma says where it fails to export a layer.
const FAILED = "in exportAsync: Failed to export node. This node may not have any visible layers.";

test("Given a frame that Figma fails to export, when the plugin UI asks a capture of it, then the plugin main answers what Figma said under the ask's id", async () => {
  const hero = { id: "1:1", name: "Hero", type: "FRAME", fails: FAILED };
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [hero] }],
  });

  const answer = await answerOf(figma, { id: 5, ask: "capture", layers: ["1:1"] });

  expect(answer).toEqual({ id: 5, answer: { failed: `Error: ${FAILED}` } });
});

test("Given a vector that Figma fails to draw, when the plugin UI asks its image, then the plugin main answers what Figma said under the ask's id", async () => {
  const logo = { id: "1:4", name: "Logo", type: "VECTOR", fails: FAILED };
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [logo] }],
  });

  const answer = await answerOf(figma, { id: 6, ask: "images", layers: ["1:4"], pictures: [] });

  expect(answer).toEqual({ id: 6, answer: { failed: `Error: ${FAILED}` } });
});

test("Given an ask to resize the window from the server's page, when the plugin main reads it, then it takes it with the size", () => {
  expect(askOf({ id: 4, ask: "resize", width: 500, height: 700 }, ADDRESS)).toEqual({
    id: 4,
    ask: "resize",
    width: 500,
    height: 700,
  });
});

test("Given an ask to resize the window with a size that isn't a number, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 4, ask: "resize", width: "500", height: 700 }, ADDRESS)).toBeUndefined();
  expect(askOf({ id: 4, ask: "resize", width: 500, height: Infinity }, ADDRESS)).toBeUndefined();
});

test("Given an ask to resize the window, when the plugin main answers it, then the window takes the size, rounded, and the plugin keeps it", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  const answer = await answerOf(figma, { id: 4, ask: "resize", width: 500.4, height: 700.6 });

  expect(answer).toEqual({ id: 4, answer: {} });
  expect(figma.sizes).toEqual([[500, 701]]);
  expect(figma.storage.get("size")).toEqual({ width: 500, height: 701 });
});

test("Given an ask to resize the window past the least and the most size, when the plugin main answers it, then the window stops at them", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  await answerOf(figma, { id: 4, ask: "resize", width: 100, height: 9000 });
  await answerOf(figma, { id: 5, ask: "resize", width: 9000, height: 100 });

  expect(figma.sizes).toEqual([
    [300, 1600],
    [1200, 400],
  ]);
});

test("Given a plugin that keeps no size, when the plugin main reads the size of its window, then it gives 420 by 640", async () => {
  expect(await windowOf(figmaOf({ name: "Landing page", selection: [] }))).toEqual({
    width: 420,
    height: 640,
  });
});

test("Given a plugin that keeps the size the designer made its window, when the plugin main reads the size of its window, then it gives that size", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });
  figma.storage.set("size", { width: 520, height: 800 });

  expect(await windowOf(figma)).toEqual({ width: 520, height: 800 });
});

test("Given a plugin that keeps a size that isn't one, when the plugin main reads the size of its window, then it gives 420 by 640", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });
  figma.storage.set("size", { width: "wide" });

  expect(await windowOf(figma)).toEqual({ width: 420, height: 640 });
});
