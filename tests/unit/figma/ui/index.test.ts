// The unit test of the plugin UI's page as it opens, which its script does once as it loads, so this
// file holds that case alone.
import "./browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { openIn, settle, startServer } from "./browser";

test("Given a plugin that keeps the server's key, when the server's page opens in the plugin's window, then it shows the plugin UI connected, with the field for a message", async () => {
  startServer();
  openIn({ key: "AAAAAAAAAAAAAAAAAAAAAA", name: "Landing page", selection: [] });

  await import("../../../../figma/src/ui/index");
  await settle();
  flush();

  expect(document.body.querySelector("textarea")?.getAttribute("aria-label")).toBe(
    "Message to Claude Code",
  );
  expect(document.body.querySelector("[role=status]")).toBeNull();
});
