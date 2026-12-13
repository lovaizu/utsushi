// The unit tests of how the plugin's window is laid out: the three lanes, the tabs of the middle
// lane, the chat folding away, and the size of the window that the lanes take.
import "./browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
import { restorePreferences } from "../../../../figma/src/ui/state/preferences";
import { openIn, settle, startServer } from "./browser";

const FILE = { name: "Landing page", selection: [{ id: "1:23", name: "Hero" }] };

// The size of happy-dom's window, which a test that sets its own gives back as it ends.
const WINDOW = { width: innerWidth, height: innerHeight };

afterEach(() => {
  (
    window as unknown as Window & { happyDOM: { setWindowSize: (size: object) => void } }
  ).happyDOM.setWindowSize(WINDOW);
  restorePreferences({ language: undefined });
  flush();
});

// Makes happy-dom's window `width` wide and `height` high, as Figma opens the plugin's window.
function sized(width: number, height: number): void {
  (
    window as unknown as Window & { happyDOM: { setWindowSize: (size: object) => void } }
  ).happyDOM.setWindowSize({ width, height });
}

// The plugin UI shown in a new part of the page.
function shown(): HTMLElement {
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  render(() => createComponent(App, {}), root);
  flush();
  return root;
}

async function settled(): Promise<void> {
  await settle();
  flush();
}

// What the window shows from left to right, as a screen reader names it: each lane, each tab with
// whether it's selected, and the button of the chat with whether the chat is open.
function outline(root: HTMLElement): string[] {
  return [...root.querySelectorAll("section[aria-labelledby], [role=tablist], [role=tab]")].map(
    (each) => {
      const role = each.getAttribute("role");
      if (role === "tab") return `tab ${each.textContent} ${each.getAttribute("aria-selected")}`;
      if (role === "tablist") return `tabs ${each.getAttribute("aria-label")}`;
      const name = document.getElementById(each.getAttribute("aria-labelledby")!)!.textContent;
      return `lane ${name}`;
    },
  );
}

// The tab named `name`.
function tab(root: HTMLElement, name: string): HTMLElement {
  return [...root.querySelectorAll<HTMLElement>("[role=tab]")].find(
    (each) => each.textContent === name,
  )!;
}

// The name of the tab selected, and the panel that shows, by the tab that it's labelled by.
function selected(root: HTMLElement): string[] {
  const shownPanels = [...root.querySelectorAll<HTMLElement>("[role=tabpanel]")].filter(
    (panel) => !panel.hidden,
  );
  return [
    root.querySelector("[role=tab][aria-selected=true]")!.textContent!,
    ...shownPanels.map(
      (panel) =>
        `panel ${document.getElementById(panel.getAttribute("aria-labelledby")!)!.textContent}`,
    ),
  ];
}

// Presses the key `key` on the element that has the focus.
function press(key: string): void {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  flush();
}

// The button that folds and unfolds the chat.
function fold(root: HTMLElement): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>("button[aria-controls=chat-body]")!;
}

test("Given the plugin UI open, when it shows, then the tree, the middle lane's tabs with Details selected, and the chat lie side by side, each by its name", () => {
  openIn(FILE);

  const root = shown();

  expect(outline(root)).toEqual([
    "lane Layers",
    "tabs The selected layer, and the file's variables, styles, and components",
    "tab Details true",
    "tab Variables false",
    "tab Styles false",
    "tab Components false",
    "lane Chat",
  ]);
});

test("Given the plugin UI in Japanese, when it shows, then each lane and tab has its Japanese name", () => {
  openIn(FILE);
  restorePreferences({ language: "ja" });

  const root = shown();

  expect(outline(root)).toEqual([
    "lane レイヤー",
    "tabs 選択したレイヤーと ファイルの変数・スタイル・コンポーネント",
    "tab 詳細 true",
    "tab 変数 false",
    "tab スタイル false",
    "tab コンポーネント false",
    "lane チャット",
  ]);
});

test("Given Details selected, when the designer clicks Styles, then Styles is selected and its panel alone shows", () => {
  openIn(FILE);
  const root = shown();

  tab(root, "Styles").click();
  flush();

  expect(selected(root)).toEqual(["Styles", "panel Styles"]);
});

test("Given the focus on Details, when the designer presses the right arrow, then Variables takes the focus and its panel alone shows", () => {
  openIn(FILE);
  const root = shown();
  tab(root, "Details").focus();

  press("ArrowRight");

  expect(document.activeElement).toBe(tab(root, "Variables"));
  expect(selected(root)).toEqual(["Variables", "panel Variables"]);
});

test("Given the focus on Components, the last tab, when the designer presses the right arrow, then the focus goes round to Details", () => {
  openIn(FILE);
  const root = shown();
  tab(root, "Components").click();
  tab(root, "Components").focus();
  flush();

  press("ArrowRight");

  expect(document.activeElement).toBe(tab(root, "Details"));
  expect(selected(root)).toEqual(["Details", "panel Details"]);
});

test("Given the chat open, when the designer presses its button, then the chat folds away under the button, which says the chat is folded", () => {
  openIn(FILE);
  const root = shown();

  fold(root).click();
  flush();

  expect(root.querySelector<HTMLElement>("#chat-body")!.hidden).toBe(true);
  expect([fold(root).textContent, fold(root).getAttribute("aria-expanded")]).toEqual([
    "Chat",
    "false",
  ]);
});

test("Given the chat open in a window 1000px wide, when the designer folds it, then the window narrows by the width that the chat gave up", async () => {
  sized(1000, 640);
  const figma = openIn(FILE);
  const root = shown();

  fold(root).click();
  await settled();

  expect(figma.sizes).toEqual([[676, 640]]);
});

test("Given the chat folded with words left in its field, when the designer presses its button again, then the chat shows with the words still in the field", async () => {
  const root = shown();
  startServer();
  openIn({ ...FILE, key: "AAAAAAAAAAAAAAAAAAAAAA" });
  void connect();
  await settled();
  const field = root.querySelector<HTMLTextAreaElement>("textarea")!;
  field.value = "Is the padding even?";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  fold(root).click();
  flush();

  fold(root).click();
  flush();

  expect(root.querySelector<HTMLElement>("#chat-body")!.hidden).toBe(false);
  expect(fold(root).getAttribute("aria-expanded")).toBe("true");
  expect(root.querySelector<HTMLTextAreaElement>("textarea")!.value).toBe("Is the padding even?");
});

test("Given the chat folded in a window 676px wide, when the designer unfolds it, then the window widens by the chat's width", async () => {
  sized(1000, 640);
  const figma = openIn(FILE);
  const root = shown();
  fold(root).click();
  await settled();
  sized(676, 640);

  fold(root).click();
  await settled();

  expect(figma.sizes).toEqual([
    [676, 640],
    [1000, 640],
  ]);
});

test("Given Figma's window 999px wide, when the plugin UI opens, then it asks for a window 1000px wide at the same height", async () => {
  sized(999, 640);
  const figma = openIn(FILE);

  shown();
  await settled();

  expect(figma.sizes).toEqual([[1000, 640]]);
});

test("Given Figma's window 1000px wide, when the plugin UI opens, then it leaves the window's size as it is", async () => {
  sized(1000, 640);
  const figma = openIn(FILE);

  shown();
  await settled();

  expect(figma.sizes).toEqual([]);
});
