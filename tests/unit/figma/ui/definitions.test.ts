// The unit tests of the Variables, Styles, and Components tabs: each thing that the file defines
// with its value or its look, its count of layers, and its condition, in English and Japanese; the
// layers that the tree marks as the designer picks one; and what the tabs mark as the designer
// selects a layer; on a server of the test's own and a double of the Figma file.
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

function aliasOf(id: string): object {
  return { type: "VARIABLE_ALIAS", id };
}

// A frame that holds a card, which holds a photo whose radius the variable radius/card gives; a
// use of the component Button, with a label inside it; and another frame of no layer.
const PHOTO: Shape = {
  id: "1:3",
  name: "Photo",
  type: "RECTANGLE",
  values: { boundVariables: { topLeftRadius: aliasOf("V:card") } },
};
const CARD: Shape = { id: "1:2", name: "Card", type: "FRAME", children: [PHOTO] };
const LABEL: Shape = { id: "I1:4;4:3", name: "Label", type: "TEXT" };
const BUY: Shape = {
  id: "1:4",
  name: "Buy",
  type: "INSTANCE",
  main: "4:1",
  values: { componentId: "4:1" },
  children: [LABEL],
};
const HERO: Shape = {
  id: "1:1",
  name: "Hero",
  type: "FRAME",
  values: { layoutMode: "VERTICAL" },
  children: [CARD, BUY],
};
const FOOTER: Shape = { id: "2:1", name: "Footer", type: "FRAME" };
const BUTTON: Shape = {
  id: "4:1",
  name: "Button",
  type: "COMPONENT",
  png: new Uint8Array([1, 2, 3]),
};

// The file that holds HERO, FOOTER, and `components` on its page, with the layers `selected`
// selected, and `parts` besides.
function fileWith(selected: Shape[], parts: Partial<File> = {}, components = [BUTTON]): File {
  return {
    key: KEY,
    name: "Landing page",
    selection: selected.map(({ id, name }) => ({ id, name })),
    pages: [{ id: "0:1", name: "Home", children: [HERO, FOOTER, ...components] }],
    ...parts,
  };
}

// A variable of the id `V:<id>` in the collection of the id `collection`.
function variable(
  id: string,
  name: string,
  collection: string,
  resolvedType: string,
  valuesByMode: Record<string, unknown>,
): object {
  const variableCollectionId = collection;
  return { id: `V:${id}`, name, resolvedType, variableCollectionId, scopes: [], valuesByMode };
}

const VARIABLES: Partial<File> = {
  collections: [
    { id: "C:1", name: "Primitives", modes: [{ modeId: "m", name: "Value" }] },
    {
      id: "C:2",
      name: "Roles",
      modes: [
        { modeId: "l", name: "Light" },
        { modeId: "d", name: "Dark" },
      ],
    },
  ],
  variables: [
    variable("blue", "blue", "C:1", "COLOR", { m: { r: 0, g: 0.5, b: 1, a: 1 } }),
    variable("shade", "shade", "C:1", "COLOR", { m: { r: 0, g: 0, b: 0, a: 0.25 } }),
    variable("8", "size/8", "C:1", "FLOAT", { m: 8 }),
    variable("ratio", "ratio", "C:1", "FLOAT", { m: 1.2000000476837158 }),
    variable("small", "small", "C:1", "FLOAT", { m: 8 }),
    variable("font", "font", "C:1", "STRING", { m: "Inter" }),
    variable("card", "radius/card", "C:2", "FLOAT", { l: aliasOf("V:8"), d: aliasOf("L:9") }),
  ],
};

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

// The plugin UI connected to a new server in the file `file`, in `language` where given, with the
// tab at `place`, from 0, shown; gives the double of the file's Plugin API with the page's part.
async function openedAt(place: number, file: File, language?: "ja") {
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
  root.querySelectorAll<HTMLElement>("[role=tab]")[place]!.click();
  await settled();
  return { figma, root };
}

const VARIABLES_TAB = 1;
const STYLES_TAB = 2;
const COMPONENTS_TAB = 3;

function panel(root: HTMLElement): HTMLElement {
  return root.querySelector<HTMLElement>(".inspect [role=tabpanel]")!;
}

// What the tab lists: each heading, and each thing by its name and count, its value or look, and
// its condition, a part each.
function listed(root: HTMLElement): string[] {
  return [...panel(root).querySelectorAll("h4, .definition")].map((each) => {
    if (each.tagName === "H4") return `h4 ${each.textContent}`;
    const parts = each.querySelectorAll(".definition-name, .count, .value, .state");
    return [...parts].map((part) => part.textContent).join(" | ");
  });
}

function said(root: HTMLElement): string[] {
  return [...panel(root).querySelectorAll("p")].map((each) => each.textContent);
}

function item(root: HTMLElement, name: string): HTMLElement {
  return [...panel(root).querySelectorAll<HTMLElement>(".definition")].find(
    (each) => each.querySelector(".definition-name")!.textContent === name,
  )!;
}

function pick(root: HTMLElement, name: string): void {
  item(root, name).click();
  flush();
}

// Each row that the tree shows, by its name, with what its mark of use tells a screen reader.
function rows(root: HTMLElement): string[] {
  return [...root.querySelectorAll("[role=treeitem] > .line")].map((line) => {
    const use = line.querySelector(".mark.use")?.getAttribute("aria-label");
    return [line.querySelector(".layer-name")!.textContent, ...(use ? [use] : [])].join(": ");
  });
}

// The things that the tab marks as used by the layer selected, each with what its mark tells a
// screen reader.
function marked(root: HTMLElement): string[] {
  return [...panel(root).querySelectorAll(".definition .mark.use")].map(
    (each) =>
      `${each.parentElement!.querySelector(".definition-name")!.textContent}: ${each.getAttribute("aria-label")}`,
  );
}

test("Given a file of variables, when the Variables tab shows, then it gives each under its collection with its value, in each mode where there are several, its count of layers, and whether it's used by none or the same as another", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));

  expect(listed(root)).toEqual([
    "h4 Primitives",
    "blue | 0 layers | #0080FF | Used by no layer in the frames shown",
    "font | 0 layers | Inter | Used by no layer in the frames shown",
    "ratio | 0 layers | 1.2 | Used by no layer in the frames shown",
    "shade | 0 layers | #000000 25% | Used by no layer in the frames shown",
    "size/8 | 1 layer | 8 | Same value as small",
    "small | 0 layers | 8 | Used by no layer in the frames shown | Same value as size/8",
    "h4 Roles",
    "radius/card | 1 layer | Light: 8, from size/8 | Dark: a value of a library, which Utsushi can't read",
  ]);
});

test("Given two frames selected, when the Variables tab shows, then it says that its counts cover those frames alone, and names no mark, as the layer selected uses no variable", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([HERO, FOOTER], VARIABLES));

  expect(said(root)).toEqual([
    "Every variable of the file.",
    "The counts cover only the frames shown in the tree: Hero · Footer. A layer counts where a change would reach it, even through another variable, a style, or a component. Select one to mark its layers in the tree.",
  ]);
});

const LENGTHS = { fontSize: 48, letterSpacing: { unit: "PERCENT", value: -2 } };
const STYLES: Partial<File> = {
  textStyles: [
    {
      id: "S:1",
      key: "s1",
      name: "Heading",
      fontName: { family: "Inter", style: "Bold" },
      lineHeight: { unit: "PIXELS", value: 56 },
      ...LENGTHS,
    },
    {
      id: "S:2",
      key: "s2",
      name: "Lead",
      fontName: { family: "Inter", style: "Regular" },
      lineHeight: { unit: "AUTO" },
      ...LENGTHS,
    },
  ],
  effectStyles: [
    {
      id: "S:3",
      key: "s3",
      name: "Card",
      effects: [
        {
          type: "DROP_SHADOW",
          visible: true,
          color: { r: 0, g: 0, b: 0, a: 0.25 },
          offset: { x: 0, y: 4 },
          radius: 12,
        },
        { type: "BACKGROUND_BLUR", visible: true, radius: 8 },
        { type: "GLASS", visible: true },
      ],
    },
    {
      id: "S:4",
      key: "s4",
      name: "Off",
      effects: [{ type: "LAYER_BLUR", visible: false, radius: 8 }],
    },
  ],
};

test("Given a file of text styles and effect styles, when the Styles tab shows, then it gives each under its type with the look that its values give, leaving out a hidden effect", async () => {
  const { root } = await openedAt(STYLES_TAB, fileWith([HERO], STYLES));

  expect(listed(root)).toEqual([
    "h4 Effect styles",
    "Card | 0 layers | Drop shadow, x 0, y 4, blur 12, spread 0, #000000 25% | Background blur 8 | Glass | Used by no layer in the frames shown",
    "Off | 0 layers | No effect shown | Used by no layer in the frames shown",
    "h4 Text styles",
    "Heading | 0 layers | Inter Bold, 48 px, line height 56 px, letter spacing -2% | Used by no layer in the frames shown",
    "Lead | 0 layers | Inter Regular, 48 px, line height auto, letter spacing -2% | Used by no layer in the frames shown",
  ]);
});

test("Given a frame that uses a component, when the Components tab shows, then it gives the component with its count of layers and the picture that Figma draws of it", async () => {
  const { root } = await openedAt(COMPONENTS_TAB, fileWith([HERO]));

  expect(listed(root)).toEqual(["Button | 1 layer"]);
  expect(item(root, "Button").querySelector("img")!.getAttribute("src")).toBe(
    "data:image/png;base64,AQID",
  );
});

// A component set of two variants, which the double fails to draw, as it holds no PNG of it.
const BUTTON_SET: Shape = {
  id: "4:9",
  name: "Button",
  type: "COMPONENT_SET",
  children: [
    { id: "4:1", name: "State=Default", type: "COMPONENT" },
    { id: "4:2", name: "State=Hover", type: "COMPONENT" },
  ],
};

// The look of the component named `name` in the Components tab, part by part.
function lookOf(root: HTMLElement, name: string): string[] {
  return [...item(root, name).querySelectorAll(".value")].map((each) => each.textContent);
}

test("Given a component set that Figma fails to draw, when the Components tab shows, then it says so in place of the picture, and names the variants", async () => {
  const { root } = await openedAt(COMPONENTS_TAB, fileWith([HERO], {}, [BUTTON_SET]));

  expect(lookOf(root, "Button")).toEqual([
    "Figma couldn't draw it.",
    "Variants: State=Default · State=Hover",
  ]);
});

test("Given the plugin UI in Japanese and a component set that Figma fails to draw, when the Components tab shows, then its look is in Japanese", async () => {
  const { root } = await openedAt(COMPONENTS_TAB, fileWith([HERO], {}, [BUTTON_SET]), "ja");

  expect(lookOf(root, "Button")).toEqual([
    "Figma が描けませんでした",
    "バリアント: State=Default · State=Hover",
  ]);
});

test("Given a variable that a layer in a closed card uses and Problems only checked, when the designer picks the variable, then the tree shows every layer, opened on the layer, which it marks, and names the mark", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));
  root.querySelector<HTMLInputElement>(".filter input")!.click();
  flush();

  pick(root, "size/8");

  expect(rows(root)).toEqual(["Hero", "Card", "Photo: Uses size/8", "Buy"]);
  expect(root.querySelector(".legend")!.lastElementChild!.textContent).toBe("◆Uses size/8");
  expect(item(root, "size/8").getAttribute("aria-pressed")).toBe("true");
});

test("Given a variable picked, when the designer picks it again, then the tree marks no layer", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));
  pick(root, "size/8");

  pick(root, "size/8");

  expect(rows(root)).toEqual(["Hero", "Card", "Photo", "Buy"]);
  expect(item(root, "size/8").getAttribute("aria-pressed")).toBe("false");
});

test("Given a variable picked, when the designer ties another layer to it in Figma, then the tree marks that layer too once the edit settles", async () => {
  const { root, figma } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));
  pick(root, "size/8");

  figma.edit("1:2", { boundVariables: { itemSpacing: aliasOf("V:card") } });
  await new Promise((resolve) => setTimeout(resolve, 3 * FOLLOW_MS));
  await settled();

  expect(rows(root)).toEqual(["Hero", "Card: Uses size/8", "Photo: Uses size/8", "Buy"]);
});

test("Given a variable picked, when the designer selects another frame in Figma, then the variable is picked no longer, as the tree would open on none of its layers there", async () => {
  const { root, figma } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));
  pick(root, "size/8");

  figma.currentPage.selection = [(await figma.getNodeByIdAsync("2:1")) as SceneNode];
  await new Promise((resolve) => setTimeout(resolve, FOLLOW_MS));
  await settled();

  expect(rows(root)).toEqual(["Footer"]);
  expect(item(root, "size/8").getAttribute("aria-pressed")).toBe("false");
});

test("Given the Variables tab, when the designer clicks in the tree a layer that uses a variable that stands for another, then the tab marks both as used by the layer", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([HERO], VARIABLES));
  pick(root, "size/8");

  const photo = [...root.querySelectorAll<HTMLElement>("[role=treeitem] .label")].find(
    (each) => each.querySelector(".layer-name")!.textContent === "Photo",
  )!;
  photo.click();
  await settled();

  expect(marked(root)).toEqual(["size/8: Used by Photo", "radius/card: Used by Photo"]);
});

test("Given a layer inside a use of a component selected in Figma, when the Components tab shows, then it marks the component as used by the use, and names the use", async () => {
  const { root } = await openedAt(COMPONENTS_TAB, fileWith([LABEL]));

  expect(marked(root)).toEqual(["Button: Used by Buy"]);
  expect(said(root)[2]).toBe("◆Used by Buy");
});

test("Given no layer selected, when the Variables tab shows, then it says when it shows what the file defines", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([], VARIABLES));

  expect(said(root)).toEqual(["Shows once the tree shows the layers of a frame."]);
});

test("Given a file that defines nothing, when the Styles tab shows, then it says that the file holds none", async () => {
  const { root } = await openedAt(STYLES_TAB, fileWith([FOOTER]));

  expect(said(root).at(-1)).toBe("The file holds no text style or effect style.");
});

test("Given the plugin UI in Japanese, when the Variables tab shows and the designer picks a variable, then each word of the tab and the tree's mark is in Japanese", async () => {
  const { root } = await openedAt(VARIABLES_TAB, fileWith([PHOTO], VARIABLES), "ja");

  pick(root, "radius/card");

  expect(said(root)).toEqual([
    "ファイルのすべての変数です。",
    "数えるのは ツリーに表示中のフレームだけです: Hero。ほかの変数・スタイル・コンポーネントを通す場合も含め 変更が届くレイヤーを数えます。選択すると そのレイヤーにツリーで印が付きます。",
    "◆Photo が使っている",
  ]);
  expect(listed(root).slice(-3)).toEqual([
    "small | 0 レイヤー | 8 | 表示中のフレームのどのレイヤーも使っていない | size/8 と同じ値",
    "h4 Roles",
    "radius/card | 1 レイヤー | Light: 8（size/8 の値） | Dark: ライブラリの値（Utsushi は読めません）",
  ]);
  expect(rows(root)).toContain("Photo: radius/card を使っている");
});

test("Given the plugin UI in Japanese, when the Styles tab shows, then the look of each style is in Japanese", async () => {
  const { root } = await openedAt(STYLES_TAB, fileWith([HERO], STYLES), "ja");

  expect(listed(root).slice(0, 5)).toEqual([
    "h4 エフェクトスタイル",
    "Card | 0 レイヤー | ドロップシャドウ・x 0・y 4・ぼかし 12・広がり 0・#000000 25% | 背景のブラー 8 | ガラス | 表示中のフレームのどのレイヤーも使っていない",
    "Off | 0 レイヤー | 見えるエフェクトなし | 表示中のフレームのどのレイヤーも使っていない",
    "h4 テキストスタイル",
    "Heading | 0 レイヤー | Inter Bold・48 px・行の高さ 56 px・文字間隔 -2% | 表示中のフレームのどのレイヤーも使っていない",
  ]);
});
