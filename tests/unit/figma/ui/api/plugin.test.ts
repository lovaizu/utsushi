// The unit tests of how the plugin UI asks the plugin main through Figma's window, and hears each
// answer under its ask's id.
import "../browser";
import { expect, test } from "bun:test";
import { ask } from "../../../../../figma/src/ui/api/plugin";
import { settle } from "../browser";

// What the plugin UI posted to Figma's window, with the origin it named.
const posted: unknown[][] = [];
window.postMessage = ((...args: unknown[]) => posted.push(args)) as typeof window.postMessage;

// Has Figma hand the plugin UI `pluginMessage`, from `origin`.
function hand(pluginMessage: unknown, origin = "https://www.figma.com"): void {
  window.dispatchEvent(new MessageEvent("message", { data: { pluginMessage }, origin }));
}

test("Given the plugin UI, when it asks the plugin main to keep a key, then it posts the ask with an id to Figma's window, with the plugin's id, for Figma's origin alone", () => {
  posted.length = 0;

  void ask("keep-key", { key: "AAAAAAAAAAAAAAAAAAAAAA" });

  expect(posted).toEqual([
    [
      {
        pluginMessage: { key: "AAAAAAAAAAAAAAAAAAAAAA", id: expect.any(Number), ask: "keep-key" },
        pluginId: "utsushi",
      },
      "https://www.figma.com",
    ],
  ]);
});

test("Given two asks waiting, when Figma's window hands the answer of the second, then the second gets it and the first still waits", async () => {
  posted.length = 0;
  let first: unknown;
  void ask("hello", {}).then((answer) => (first = answer));
  const second = ask("selection", {});
  const id = (posted[1]![0] as { pluginMessage: { id: number } }).pluginMessage.id;

  hand({ id, answer: { file: "Landing page", layers: [], frames: [], tops: [], edits: 0 } });

  expect(await second).toEqual({
    file: "Landing page",
    layers: [],
    frames: [],
    tops: [],
    edits: 0,
  });
  expect(first).toBeUndefined();
});

test("Given an ask waiting, when an origin other than Figma's hands its answer, then the ask still waits", async () => {
  posted.length = 0;
  let answered: unknown;
  void ask("hello", {}).then((answer) => (answered = answer));
  const id = (posted[0]![0] as { pluginMessage: { id: number } }).pluginMessage.id;

  hand({ id, answer: { version: 6, key: null, file: "Landing page" } }, "http://localhost:7468");
  await settle();

  expect(answered).toBeUndefined();
});

test("Given an ask waiting, when Figma's window hands what isn't an answer of the plugin main, then the ask still waits", async () => {
  posted.length = 0;
  let answered: unknown;
  void ask("hello", {}).then((answer) => (answered = answer));

  hand(undefined);
  await settle();

  expect(answered).toBeUndefined();
});
