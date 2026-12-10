// The unit test of the plugin's window as it opens where the server answers, which the window's
// script does once as it loads, so this file holds that case alone.
import { expect, test } from "bun:test";

// What the window's script asked, where it went, and what it showed.
const asked: unknown[][] = [];
const went: string[] = [];
const body = { textContent: "" };
Object.assign(globalThis, {
  fetch: async (...args: unknown[]) => {
    asked.push(args);
    return new Response(null, { status: 200 });
  },
  location: { replace: (url: string) => went.push(url) },
  document: { body },
});

test("Given the server answering at its address, when the plugin's window opens, then the window goes to the plugin UI at that address", async () => {
  await import("../../../../figma/src/ui/loader");
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(asked).toEqual([["http://localhost:7468/", { mode: "no-cors" }]]);
  expect(went).toEqual(["http://localhost:7468/"]);
  expect(body.textContent).toBe("");
});
