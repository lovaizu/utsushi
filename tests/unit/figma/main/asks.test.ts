// The unit tests of which messages of the plugin UI the plugin main takes as asks, and what it
// answers to each, on a double of a Figma file.
import { expect, test } from "bun:test";
import { answerOf, askOf } from "../../../../figma/src/main/asks";
import { captureOf } from "../../../../figma/src/main/capture";
import { figmaOf } from "../file";

const ADDRESS = "http://localhost:7468";

// Two frames at the top of a page, the first holding a title.
const TITLE = { id: "1:30", name: "Title", type: "TEXT" };
const HERO = { id: "1:23", name: "Hero", type: "FRAME", children: [TITLE] };
const FOOTER = { id: "1:24", name: "Footer", type: "FRAME" };

test("Given an ask of the key, the file, and the version from the server's page, when the plugin main reads it, then it takes it", () => {
  expect(askOf({ id: 1, ask: "hello" }, ADDRESS)).toEqual({ id: 1, ask: "hello" });
});

test("Given an ask from a page at another origin, when the plugin main reads it, then it takes nothing", () => {
  expect(askOf({ id: 1, ask: "hello" }, "https://evil.example")).toBeUndefined();
});

test("Given a plugin that keeps a key, when the plugin UI asks hello, then the plugin main answers its version, the key, and the file's name", async () => {
  const figma = figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 10, key: "AAAAAAAAAAAAAAAAAAAAAA", file: "Landing page", preferences: {} },
  });
});

test("Given a plugin that keeps no key, when the plugin UI asks hello, then the plugin main answers null as the key", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 10, key: null, file: "Landing page", preferences: {} },
  });
});

test("Given two frames selected, when the plugin UI asks the selection, then the plugin main answers the file's name, each layer's id and name, in Figma's order, and each as a frame that holds a layer selected", async () => {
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
      tops: [
        { id: "4:56", name: "Button" },
        { id: "1:23", name: "Hero" },
      ],
      edits: 0,
    },
  });
});

test("Given a title selected with the frame that holds it, and another frame, when the plugin UI asks the selection, then the plugin main answers each frame that holds a layer selected once, in the order of the selection", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [
      { id: "1:30", name: "Title" },
      { id: "1:24", name: "Footer" },
      { id: "1:23", name: "Hero" },
    ],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });

  const { answer } = await answerOf(figma, { id: 2, ask: "selection" });

  expect(answer).toEqual({
    file: "Landing page",
    layers: [
      { id: "1:30", name: "Title" },
      { id: "1:24", name: "Footer" },
      { id: "1:23", name: "Hero" },
    ],
    frames: [
      { id: "1:23", name: "Hero" },
      { id: "1:24", name: "Footer" },
    ],
    tops: [
      { id: "1:23", name: "Hero" },
      { id: "1:24", name: "Footer" },
    ],
    edits: 0,
  });
});

test("Given no layer selected, when the plugin UI asks the selection, then the plugin main answers no layer", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 2, ask: "selection" })).toEqual({
    id: 2,
    answer: { file: "Landing page", layers: [], frames: [], tops: [], edits: 0 },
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
      tops: [],
      edits: 0,
    },
  });
});

test("Given the plugin UI that asked the selection twice, when the designer edits layers of the page twice and the plugin UI asks again, then the plugin main answers two edits", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [{ id: "1:23", name: "Hero" }],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });
  await answerOf(figma, { id: 2, ask: "selection" });
  await answerOf(figma, { id: 3, ask: "selection" });

  figma.edit("1:30", { fills: [] });
  figma.edit("1:24", { layoutMode: "VERTICAL" });
  const { answer } = await answerOf(figma, { id: 4, ask: "selection" });

  expect(answer).toEqual({
    file: "Landing page",
    layers: [{ id: "1:23", name: "Hero" }],
    frames: [
      { id: "1:23", name: "Hero" },
      { id: "1:24", name: "Footer" },
    ],
    tops: [{ id: "1:23", name: "Hero" }],
    edits: 2,
  });
});

test("Given a page of two frames, when the plugin UI asks to select one of them and a layer that the file doesn't hold, then Figma selects that frame alone, and the plugin main answers", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });

  const answer = await answerOf(figma, { id: 2, ask: "select", layers: ["1:24", "9:99"] });

  expect(answer).toEqual({ id: 2, answer: {} });
  expect(figma.currentPage.selection.map(({ id }) => id)).toEqual(["1:24"]);
});

test("Given a frame that holds a title, when the plugin UI asks to select the title, then Figma selects the title", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Page 1", children: [HERO, FOOTER] }],
  });

  await answerOf(figma, { id: 2, ask: "select", layers: ["1:30"] });

  expect(figma.currentPage.selection.map(({ id }) => id)).toEqual(["1:30"]);
});

test("Given a frame on a page not shown, when the plugin UI asks to select it with a frame of the page shown, then Figma selects the frame of the page shown alone", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [
      { id: "0:1", name: "Page 1", children: [HERO] },
      { id: "0:2", name: "Page 2", children: [FOOTER] },
    ],
  });

  await answerOf(figma, { id: 2, ask: "select", layers: ["1:24", "1:23"] });

  expect(figma.currentPage.selection.map(({ id }) => id)).toEqual(["1:23"]);
});

test("Given a file, when the plugin UI asks to select the page shown itself, then Figma selects nothing", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  await answerOf(figma, { id: 2, ask: "select", layers: ["0:1"] });

  expect(figma.currentPage.selection).toEqual([]);
});

test("Given a plugin that keeps a key, when the plugin UI asks it to keep another, then the plugin main keeps the other in its place and answers", async () => {
  const figma = figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  const answer = await answerOf(figma, { id: 3, ask: "keep-key", key: "BBBBBBBBBBBBBBBBBBBBBB" });

  expect(answer).toEqual({ id: 3, answer: {} });
  expect(figma.storage.get("key")).toBe("BBBBBBBBBBBBBBBBBBBBBB");
});

test("Given a plugin that keeps preferences, when the plugin UI asks hello, then the plugin main answers them", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });
  figma.storage.set("preferences", { scheme: "dark", language: "ja" });

  const { answer } = await answerOf(figma, { id: 1, ask: "hello" });

  expect(answer).toMatchObject({ preferences: { scheme: "dark", language: "ja" } });
});

test("Given a plugin, when the plugin UI asks it to keep preferences, then the plugin main keeps them and answers", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  const answer = await answerOf(figma, {
    id: 4,
    ask: "keep-preferences",
    preferences: { scheme: "light" },
  });

  expect(answer).toEqual({ id: 4, answer: {} });
  expect(figma.storage.get("preferences")).toEqual({ scheme: "light" });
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

test("Given an ask to resize the window, when the plugin main answers it, then the window takes the size", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  const answer = await answerOf(figma, { id: 4, ask: "resize", width: 500, height: 700 });

  expect(answer).toEqual({ id: 4, answer: {} });
  expect(figma.sizes).toEqual([[500, 700]]);
});

test("Given a frame of the file, when the server asks its image for a step, then the plugin main answers its PNG", async () => {
  const figma = figmaOf({
    name: "Landing page",
    selection: [],
    pages: [{ id: "0:1", name: "Home", children: [{ ...HERO, png: new Uint8Array([1, 2, 3]) }] }],
  });

  expect(await answerOf(figma, { id: 7, ask: "look", layers: ["1:23"] })).toEqual({
    id: 7,
    answer: { layers: [{ id: "1:23", png: "AQID" }] },
  });
});

test("Given a file, when the server asks a step of no change, then the plugin main answers that it made nothing", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 8, ask: "change", changes: [] })).toEqual({
    id: 8,
    answer: { made: {} },
  });
});

test("Given a step that removes what the file doesn't hold, when the server asks it, then the plugin main answers what failed in place of what it made", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(
    await answerOf(figma, {
      id: 9,
      ask: "change",
      changes: [{ change: "remove", id: "VariableID:8:8" }],
    }),
  ).toEqual({
    id: 9,
    answer: {
      failed:
        "Error: the file holds no variable, collection, style, or layer of the id VariableID:8:8",
    },
  });
});
