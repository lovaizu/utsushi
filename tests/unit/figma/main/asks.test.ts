// The unit tests of which messages of the plugin UI the plugin main takes as asks, and what it
// answers to each, on a double of a Figma file.
import { expect, test } from "bun:test";
import { answerOf, askOf } from "../../../../figma/src/main/asks";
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
  expect(askOf({ id: 4, ask: "capture" }, ADDRESS)).toBeUndefined();
});

test("Given a plugin that keeps a key, when the plugin UI asks hello, then the plugin main answers its version, the key, and the file's name", async () => {
  const figma = figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 1, key: "AAAAAAAAAAAAAAAAAAAAAA", file: "Landing page" },
  });
});

test("Given a plugin that keeps no key, when the plugin UI asks hello, then the plugin main answers null as the key", async () => {
  const figma = figmaOf({ name: "Landing page", selection: [] });

  expect(await answerOf(figma, { id: 1, ask: "hello" })).toEqual({
    id: 1,
    answer: { version: 1, key: null, file: "Landing page" },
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
