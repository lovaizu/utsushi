// The unit tests of the layer lane: the tree of the frames selected in Figma with each layer's
// condition for building and the counts inside each, the filter of the layers with a problem, the
// layer that a click or a key selects in Figma, and what the lane says where it shows no tree; on a
// server of the test's own and a double of the Figma file.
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

// A frame in Auto Layout that holds a card without Auto Layout, which holds a photo, and a tile
// whose corner radius is tied to no variable; and a frame in Auto Layout that holds a logo alone.
const PHOTO: Shape = { id: "1:3", name: "Photo", type: "RECTANGLE" };
const CARD: Shape = { id: "1:2", name: "Card", type: "FRAME", children: [PHOTO] };
const TILE: Shape = { id: "1:4", name: "Tile", type: "RECTANGLE", values: { cornerRadius: 4 } };
const HERO: Shape = {
  id: "1:1",
  name: "Hero",
  type: "FRAME",
  values: { layoutMode: "VERTICAL" },
  children: [CARD, TILE],
};
const FOOTER: Shape = {
  id: "2:1",
  name: "Footer",
  type: "FRAME",
  values: { layoutMode: "HORIZONTAL" },
  children: [{ id: "2:2", name: "Logo", type: "RECTANGLE" }],
};

// The file that holds HERO and FOOTER on its page, with the layers of the ids `selected` selected,
// and the server's key kept.
function fileWith(...selected: Shape[]): File {
  return {
    key: KEY,
    name: "Landing page",
    selection: selected.map(({ id, name }) => ({ id, name })),
    pages: [{ id: "0:1", name: "Home", children: [HERO, FOOTER] }],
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

// The plugin UI shown in a new part of the page, which goes once the test ends.
async function shown(): Promise<HTMLElement> {
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => createComponent(App, {}), root);
  await settled();
  return root;
}

// The plugin UI connected to a server of its own in the file `file`, which gives the double of the
// file's Plugin API, with the lane shown.
async function connectedIn(file: File) {
  startServer();
  const figma = openIn(file);
  void connect();
  await settled();
  const root = await shown();
  await settled();
  return { root, figma };
}

// What the lane says, where it says something in place of the tree or under its filter.
function said(root: HTMLElement): string | undefined {
  return root.querySelector(".layers .notice")?.textContent ?? undefined;
}

// Each row that the tree shows, as a screen reader names it, with its depth, from 1, whether it's
// open where it holds layers, and whether it's selected.
function rows(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>("[role=treeitem]")].map((row) => {
    const label = row.querySelector(":scope > .line > .label")!;
    const mark = label.querySelector(".mark")!.getAttribute("aria-label");
    const name = label.querySelector(".layer-name")!.textContent;
    const counts = label.querySelector(".counts")?.getAttribute("aria-label");
    const open = { true: " open", false: " closed" }[String(row.getAttribute("aria-expanded"))];
    const selected = row.getAttribute("aria-selected") === "true" ? " selected" : "";
    return `${row.getAttribute("aria-level")} ${mark} ${name}${counts ? ` (${counts})` : ""}${open ?? ""}${selected}`;
  });
}

// The row of the layer named `name`.
function row(root: HTMLElement, name: string): HTMLElement {
  return [...root.querySelectorAll<HTMLElement>("[role=treeitem]")].find(
    (each) => each.querySelector(":scope > .line .layer-name")!.textContent === name,
  )!;
}

// Clicks the row of the layer named `name`, as the designer does.
async function click(root: HTMLElement, name: string): Promise<void> {
  row(root, name).querySelector<HTMLElement>(":scope > .line > .label")!.click();
  await settled();
}

// Opens or closes the row of the layer named `name` by its arrow.
function turn(root: HTMLElement, name: string): void {
  row(root, name).querySelector<HTMLElement>(":scope > .line > .twisty")!.click();
  flush();
}

// Turns the filter of the layers with a problem.
function filter(root: HTMLElement): void {
  root.querySelector<HTMLInputElement>(".filter input")!.click();
  flush();
}

// Presses the key `key` on the element that has the focus.
async function press(key: string): Promise<void> {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  await settled();
}

function selectedInFigma(figma: ReturnType<typeof openIn>): string[] {
  return figma.currentPage.selection.map(({ name }) => name);
}

const HERO_ROWS = [
  "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open selected",
  "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine) closed",
  "2 Can improve Tile",
];

test("Given a plugin that keeps no key, when the lane shows, then it says to connect to Claude Code in the chat", async () => {
  startServer();
  openIn({ name: "Landing page", selection: [] });
  void connect();
  await settled();

  const root = await shown();

  expect(said(root)).toBe(
    "Connect to Claude Code in the chat to see the layers of the frame selected.",
  );
  expect(rows(root)).toEqual([]);
});

test("Given the plugin UI connected with no layer selected, when the lane shows, then it says to select a frame in Figma", async () => {
  const { root } = await connectedIn(fileWith());

  expect(said(root)).toBe("Select a frame in Figma to see its layers.");
  expect(rows(root)).toEqual([]);
});

test("Given a frame selected, when the lane shows, then the tree shows the frame open and selected, each layer in it marked with its condition, and each that holds layers closed with the count of each condition inside it", async () => {
  const { root } = await connectedIn(fileWith(HERO));

  expect(rows(root)).toEqual(HERO_ROWS);
  expect(said(root)).toBeUndefined();
});

test("Given a frame selected, when the lane shows, then each row gives its condition and each reason for it as its tooltip, and the legend names each mark", async () => {
  const { root } = await connectedIn(fileWith(HERO));

  const tooltips = ["Hero", "Card", "Tile"].map((name) =>
    row(root, name).querySelector(":scope > .line > .label")!.getAttribute("title"),
  );
  const legend = [...root.querySelectorAll(".legend li")].map((item) => item.textContent);

  expect(tooltips).toEqual([
    "Fine",
    "Blocks building\nIts layers are placed without Auto Layout",
    "Can improve\nA corner radius is tied to no variable",
  ]);
  expect(legend).toEqual(["✕Blocks building", "▲Can improve", "✓Fine"]);
});

test("Given a layer inside a frame selected, when the lane shows, then the tree shows that frame, with the layer selected", async () => {
  const { root } = await connectedIn(fileWith(TILE));

  expect(rows(root)).toEqual([
    "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open",
    "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine) closed",
    "2 Can improve Tile selected",
  ]);
});

test("Given two frames selected, when the lane shows, then the tree shows each, in the order of the selection", async () => {
  const { root } = await connectedIn(fileWith(FOOTER, HERO));

  expect(rows(root)).toEqual([
    "1 Fine Footer (Inside: 0 blocking building, 0 that can improve, 1 fine) open selected",
    "2 Fine Logo",
    "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open",
    "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine) closed",
    "2 Can improve Tile",
  ]);
});

test("Given the tree of a frame, when the designer clicks a layer in it, then Figma selects the layer, and the tree shows it selected", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));

  await click(root, "Tile");

  expect(selectedInFigma(figma)).toEqual(["Tile"]);
  expect(rows(root)).toEqual([
    "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open",
    "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine) closed",
    "2 Can improve Tile selected",
  ]);
});

test("Given the frame's row selected with the focus on it, when the designer presses Space, which takes a row out of the tree's selection, then Figma keeps the frame selected, and the tree shows it selected", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));
  row(root, "Hero").focus();

  await press(" ");

  expect(selectedInFigma(figma)).toEqual(["Hero"]);
  expect(rows(root)).toEqual(HERO_ROWS);
});

test("Given the tree of a frame, when the designer opens a layer by its arrow and clicks a layer inside it, then Figma selects that layer", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));

  turn(root, "Card");
  await click(root, "Photo");

  expect(selectedInFigma(figma)).toEqual(["Photo"]);
  expect(rows(root)).toEqual([
    "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open",
    "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine) open",
    "3 Fine Photo selected",
    "2 Can improve Tile",
  ]);
});

test("Given the focus on the frame's row, when the designer presses the down arrow and then Enter, then Figma selects the next layer", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));
  row(root, "Hero").focus();

  await press("ArrowDown");
  await press("Enter");

  expect(document.activeElement).toBe(row(root, "Card"));
  expect(selectedInFigma(figma)).toEqual(["Card"]);
});

test("Given the tree with a layer open, when the designer checks Problems only, then the tree leaves out each layer that's fine and holds no problem", async () => {
  const { root } = await connectedIn(fileWith(HERO));
  turn(root, "Card");

  filter(root);

  expect(rows(root)).toEqual([
    "1 Fine Hero (Inside: 1 blocking building, 1 that can improve, 1 fine) open selected",
    "2 Blocks building Card (Inside: 0 blocking building, 0 that can improve, 1 fine)",
    "2 Can improve Tile",
  ]);
});

test("Given Problems only checked, when the designer unchecks it, then the tree shows every layer again", async () => {
  const { root } = await connectedIn(fileWith(HERO));
  filter(root);

  filter(root);

  expect(rows(root)).toEqual(HERO_ROWS);
});

test("Given the tree of a frame whose layers are all fine, when the designer checks Problems only, then the lane says that no layer has a problem", async () => {
  const { root } = await connectedIn(fileWith(FOOTER));

  filter(root);

  expect(rows(root)).toEqual([]);
  expect(said(root)).toBe("No layer has a problem.");
});

test("Given the tree of a frame, when the designer selects another frame in Figma, then the tree shows that frame", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));

  figma.currentPage.selection = [(await figma.getNodeByIdAsync("2:1")) as SceneNode];
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();

  expect(rows(root)).toEqual([
    "1 Fine Footer (Inside: 0 blocking building, 0 that can improve, 1 fine) open selected",
    "2 Fine Logo",
  ]);
});

test("Given the tree of a frame with a layer open, when the designer gives that layer Auto Layout in Figma, then the tree shows it fine once the edit settles, still open", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));
  turn(root, "Card");

  figma.edit("1:2", { layoutMode: "VERTICAL" });
  await new Promise((resolve) => setTimeout(resolve, 3 * FOLLOW_MS));
  await settled();

  expect(rows(root)).toEqual([
    "1 Fine Hero (Inside: 0 blocking building, 1 that can improve, 2 fine) open selected",
    "2 Fine Card (Inside: 0 blocking building, 0 that can improve, 1 fine) open",
    "3 Fine Photo",
    "2 Can improve Tile",
  ]);
});

test("Given the tree of a frame, when the designer selects nothing in Figma, then the lane says to select a frame", async () => {
  const { root, figma } = await connectedIn(fileWith(HERO));

  figma.currentPage.selection = [];
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();

  expect(rows(root)).toEqual([]);
  expect(said(root)).toBe("Select a frame in Figma to see its layers.");
});

test("Given the plugin UI in Japanese, when the lane shows a frame, then each mark, count, and word of the lane is in Japanese", async () => {
  startServer();
  const figma = openIn(fileWith(HERO));
  figma.storage.set("preferences", { language: "ja" });
  void connect();
  await settled();

  const root = await shown();
  await settled();

  expect(rows(root)).toEqual([
    "1 問題なし Hero (内側: 実装を妨げる 1・改善できる 1・問題なし 1) open selected",
    "2 実装を妨げる Card (内側: 実装を妨げる 0・改善できる 0・問題なし 1) closed",
    "2 改善できる Tile",
  ]);
  expect(root.querySelector(".filter")!.textContent).toBe("問題のあるレイヤーだけ");
});

test("Given a frame that the server takes long to judge, when the lane shows, then it says that it reads the frame", async () => {
  startServer();
  openIn(fileWith(HERO, FOOTER));
  void connect();
  await settled();
  const reach = window.fetch;
  window.fetch = ((path: string, init?: RequestInit) =>
    path === "/api/conditions" ? new Promise(() => {}) : reach(path, init)) as typeof fetch;

  const root = await shown();

  expect(said(root)).toBe("Reading Hero · Footer…");
});

test("Given a frame that Figma fails to export, when the lane shows, then it says that the layers can't be shown, with the server's words", async () => {
  const { root } = await connectedIn({
    ...fileWith(HERO),
    pages: [{ id: "0:1", name: "Home", children: [{ ...HERO, fails: "export failed" }] }],
  });

  expect(said(root)).toBe(
    "The layers can't be shown: the server answered 422: utsushi: Figma failed to capture the frame, saying: Error: export failed; mend its layers in Figma, and select it again",
  );
});

test("Given a frame read while the designer selects another, when the first read ends after the second, then the tree shows the second frame", async () => {
  startServer();
  const figma = openIn(fileWith(HERO));
  void connect();
  await settled();
  const reach = window.fetch;
  let first = true;
  let release = () => {};
  window.fetch = ((path: string, init?: RequestInit) => {
    if (path !== "/api/conditions" || !first) return reach(path, init);
    first = false;
    return new Promise<void>((resolve) => (release = resolve)).then(() => reach(path, init));
  }) as typeof fetch;
  const root = await shown();

  figma.currentPage.selection = [(await figma.getNodeByIdAsync("2:1")) as SceneNode];
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();
  release();
  await settled();

  expect(rows(root)).toEqual([
    "1 Fine Footer (Inside: 0 blocking building, 0 that can improve, 1 fine) open selected",
    "2 Fine Logo",
  ]);
});

test("Given the plugin UI connected, when a server of another key takes the frame to judge, then the lane says to connect to Claude Code in the chat", async () => {
  startServer();
  openIn(fileWith(HERO));
  void connect();
  await settled();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  const root = await shown();
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();

  expect(said(root)).toBe(
    "Connect to Claude Code in the chat to see the layers of the frame selected.",
  );
});
