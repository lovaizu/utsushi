// The unit test of the plugin's window as it opens where no server answers, which the window's
// script does once as it loads, so this file holds that case alone.
import { expect, test } from "bun:test";

// Where the window's script went, and what it showed.
const went: string[] = [];
const body = { textContent: "" };
Object.assign(globalThis, {
  fetch: async () => {
    throw new TypeError("Failed to fetch");
  },
  location: { replace: (url: string) => went.push(url) },
  document: { body },
});

test("Given no server at its address, when the plugin's window opens, then the window tells the designer to run /utsushi:up and open the plugin again", async () => {
  await import("../../../../figma/src/ui/loader");
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(body.textContent).toBe(
    "Utsushi's server doesn't answer. Run /utsushi:up in Claude Code in your project, then open this plugin again.",
  );
  expect(went).toEqual([]);
});
