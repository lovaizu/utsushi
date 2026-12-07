// The unit tests of which messages of the plugin UI the plugin main takes as asks, and what it
// answers to each, on a double of a Figma file.
import { expect, test } from "bun:test";
import { answerOf, askOf } from "../../../../figma/src/main/asks";
import { captureOf } from "../../../../figma/src/main/capture";
import { figmaOf } from "../file";

const ADDRESS = "http://localhost:7468";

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
    answer: { version: 2, key: "AAAAAAAAAAAAAAAAAAAAAA", file: "Landing page" },
  });
});

test("Given a plugin that keeps no key, when the plugin UI asks hello, then the plugin main answers null as the key", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 2, key: null, file: "Landing page" },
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
    },
  });
});

test("Given no layer selected, when the plugin UI asks the selection, then the plugin main answers no layer", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 2, ask: "selection" })).toEqual({
    id: 2,
    answer: { file: "Landing page", layers: [] },
  });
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
