// The unit tests of the layers that the chat carries: the line above the field for a message, which
// names the layers that go with the next message as Figma's selection or the tree gives them, and
// the layers under each message sent; on a server of the test's own and a double of the Figma file.
import "./browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
import { FOLLOW_MS } from "../../../../figma/src/ui/state/layers";
import { restorePreferences } from "../../../../figma/src/ui/state/preferences";
import type { File, Shape } from "../file";
import { KEY, openIn, settle, startServer } from "./browser";

const TITLE: Shape = { id: "1:2", name: "Title", type: "TEXT" };
const PHOTO: Shape = { id: "1:3", name: "Photo", type: "RECTANGLE" };
const HERO: Shape = {
  id: "1:1",
  name: "Hero",
  type: "FRAME",
  values: { layoutMode: "VERTICAL" },
  children: [TITLE, PHOTO],
};

// The file that holds HERO on its page, with the layers `selected` selected, and the server's key
// kept.
function fileWith(...selected: Shape[]): File {
  return {
    key: KEY,
    name: "Landing page",
    selection: selected.map(({ id, name }) => ({ id, name })),
    pages: [{ id: "0:1", name: "Home", children: [HERO] }],
  };
}

let dispose = () => {};

afterEach(() => {
  dispose();
  restorePreferences({ language: undefined });
  flush();
});

async function settled(): Promise<void> {
  await settle();
  flush();
}

// The plugin UI connected to a new server in the file `file`, with the lanes shown; gives the double
// of the file's Plugin API and the part of the page that shows the plugin UI.
async function connectedIn(file: File, language?: "ja") {
  startServer();
  const figma = openIn(file);
  if (language !== undefined) figma.storage.set("preferences", { language });
  void connect();
  await settled();
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => createComponent(App, {}), root);
  await settled();
  return { figma, root };
}

// The line above the field for a message.
function above(root: HTMLElement): string | null | undefined {
  return root.querySelector(".chat-body > .with")?.textContent;
}

// Each message of the talk, with the line under it, where it has one.
function talk(root: HTMLElement): string[] {
  return [...root.querySelectorAll(".talk li .mine")].map((mine) =>
    [...mine.querySelectorAll(".message, .with")].map((each) => each.textContent).join(" | "),
  );
}

// Types `words` in the field for a message and sends them by Enter, as Claude Code's prompt does.
async function send(root: HTMLElement, words: string): Promise<void> {
  const field = root.querySelector<HTMLTextAreaElement>(
    'textarea[aria-label="Message to Claude Code"]',
  )!;
  field.value = words;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  flush();
  field.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
  );
  await settled();
}

test("Given two layers selected in Figma, when the chat shows, then the line above the field names each, in the order selected", async () => {
  const { root } = await connectedIn(fileWith(PHOTO, TITLE));

  expect(above(root)).toBe("With Photo · Title");
});

test("Given no layer selected in Figma, when the chat shows, then the line above the field says that no layer goes with the message, and how to pick one", async () => {
  const { root } = await connectedIn(fileWith());

  expect(above(root)).toBe(
    "With no layer: select one in Figma or in the layer tree to ask about it.",
  );
});

test("Given a frame selected, when the designer clicks a layer of the tree, then the line above the field names that layer", async () => {
  const { root } = await connectedIn(fileWith(HERO));
  const rows = [...root.querySelectorAll<HTMLElement>("[role=treeitem]")];
  const row = rows.find((each) => each.querySelector(".layer-name")!.textContent === "Photo")!;

  row.querySelector<HTMLElement>(".label")!.click();
  flush();

  expect(above(root)).toBe("With Photo");
});

test("Given a layer selected, when the designer selects another in Figma, then the line above the field names that one", async () => {
  const { root, figma } = await connectedIn(fileWith(TITLE));

  figma.currentPage.selection = [(await figma.getNodeByIdAsync("1:3")) as SceneNode];
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();

  expect(above(root)).toBe("With Photo");
});

test("Given a message sent with a layer selected and one with none, when the talk shows them, then the first names its layer under it, and the second names none", async () => {
  const { root, figma } = await connectedIn(fileWith(TITLE));
  await send(root, "Why is this red?");
  figma.currentPage.selection = [];

  await send(root, "And in general?");

  expect(talk(root)).toEqual(["Why is this red? | With Title", "And in general?"]);
});

test("Given the plugin UI in Japanese, when the chat shows a layer selected, then the line above the field is in Japanese", async () => {
  const { root } = await connectedIn(fileWith(TITLE), "ja");

  expect(above(root)).toBe("対象: Title");
});

test("Given the plugin UI in Japanese, when the chat shows no layer selected, then the line above the field says so in Japanese", async () => {
  const { root } = await connectedIn(fileWith(), "ja");

  expect(above(root)).toBe(
    "対象のレイヤーなし: Figma かレイヤーツリーで選択すると そのレイヤーについて聞けます",
  );
});
