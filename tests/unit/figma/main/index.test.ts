// The unit tests of the plugin main as Figma runs it: the window it shows, and which messages of the
// plugin UI get an answer, on a double of Figma's Plugin API.
import { expect, test } from "bun:test";
import { figmaOf } from "../file";

// What the plugin main did with Figma's window: what it showed, and each answer it posted.
const shown: unknown[][] = [];
const posted: unknown[][] = [];
const ui: { onmessage?: (message: unknown, props: { origin: string }) => Promise<void> } = {};
Object.assign(globalThis, {
  __html__: "<p>the page of ui.html</p>",
  figma: {
    ...figmaOf({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] }),
    showUI: (...args: unknown[]) => shown.push(args),
    ui: Object.assign(ui, { postMessage: (...args: unknown[]) => posted.push(args) }),
  },
});
await import("../../../../figma/src/main/index");
// The plugin main shows its window once it has read the size it keeps.
await Bun.sleep(0);

test("Given a plugin that keeps no size of its window, when Figma runs the plugin main, then it shows ui.html in a window named Utsushi, 420 by 640", () => {
  expect(shown).toEqual([
    ["<p>the page of ui.html</p>", { width: 420, height: 640, title: "Utsushi" }],
  ]);
});

test("Given the plugin UI at the server's address, when it asks hello, then the plugin main posts the answer to that origin", async () => {
  posted.length = 0;

  await ui.onmessage!({ id: 1, ask: "hello" }, { origin: "http://localhost:7468" });

  expect(posted).toEqual([
    [
      { id: 1, answer: { version: 3, key: "AAAAAAAAAAAAAAAAAAAAAA", file: "Landing page" } },
      { origin: "http://localhost:7468" },
    ],
  ]);
});

test("Given a page at another origin, when it asks hello, then the plugin main posts nothing", async () => {
  posted.length = 0;

  await ui.onmessage!({ id: 1, ask: "hello" }, { origin: "https://evil.example" });

  expect(posted).toEqual([]);
});
