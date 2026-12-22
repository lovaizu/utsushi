// The unit tests of the Details tab: why the layer selected has its mark, in the designer's words,
// in English and Japanese, what it uses of the file, and the buttons that ask Claude Code to fix it
// or start a question about it; on a server of the test's own and a double of the Figma file.
import "./browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import type { Entry, Judgment, LayerCondition } from "../../../../plugins/utsushi/protocol";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
import { restorePreferences } from "../../../../figma/src/ui/state/preferences";
import type { File, Shape } from "../file";
import { KEY, openIn, settle, startServer, type Server } from "./browser";

const COLOR = { r: 1, g: 1, b: 1, a: 1 };

// A frame in Auto Layout whose fill the variable surface/page gives, which holds a card without
// Auto Layout, which holds a photo, and a tile whose corner radius is tied to no variable.
const PHOTO: Shape = { id: "1:3", name: "Photo", type: "RECTANGLE" };
const CARD: Shape = { id: "1:2", name: "Card", type: "FRAME", children: [PHOTO] };
const TILE: Shape = { id: "1:4", name: "Tile", type: "RECTANGLE", values: { cornerRadius: 4 } };
const HERO: Shape = {
  id: "1:1",
  name: "Hero",
  type: "FRAME",
  values: {
    layoutMode: "VERTICAL",
    fills: [
      {
        type: "SOLID",
        color: COLOR,
        boundVariables: { color: { type: "VARIABLE_ALIAS", id: "V:1" } },
      },
    ],
  },
  children: [CARD, TILE],
};

// A use of a component, whose layer Label lies inside it, with a use of another component inside
// it, whose layer Glyph lies inside that.
const LABEL: Shape = { id: "I2:2;3:1", name: "Label", type: "TEXT" };
const GLYPH: Shape = { id: "I2:2;4:1;5:1", name: "Glyph", type: "VECTOR" };
const ICON: Shape = { id: "I2:2;4:1", name: "Icon", type: "INSTANCE", children: [GLYPH] };
const BUTTON: Shape = { id: "2:2", name: "Button", type: "INSTANCE", children: [LABEL, ICON] };
const FOOTER: Shape = {
  id: "2:1",
  name: "Footer",
  type: "FRAME",
  values: { layoutMode: "HORIZONTAL" },
  children: [BUTTON],
};

// A frame without Auto Layout whose corner radius is tied to no variable, which holds a divider.
const DIVIDER: Shape = { id: "3:2", name: "Divider", type: "RECTANGLE" };
const PANEL: Shape = {
  id: "3:1",
  name: "Panel",
  type: "FRAME",
  values: { cornerRadius: 8 },
  children: [DIVIDER],
};

// The file that holds HERO, FOOTER, and PANEL on its page, with the variable surface/page, with the layers
// `selected` selected, and the server's key kept.
function fileWith(...selected: Shape[]): File {
  return {
    key: KEY,
    name: "Landing page",
    selection: selected.map(({ id, name }) => ({ id, name })),
    pages: [{ id: "0:1", name: "Home", children: [HERO, FOOTER, PANEL] }],
    variables: [
      {
        id: "V:1",
        name: "surface/page",
        resolvedType: "COLOR",
        variableCollectionId: "C:1",
        scopes: ["FRAME_FILL"],
        valuesByMode: { "m:1": COLOR },
      },
    ],
    collections: [{ id: "C:1", name: "Colors", modes: [{ modeId: "m:1", name: "Mode 1" }] }],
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

// The plugin UI connected to a new server in the file `file`, with the lanes shown; gives the
// server, the double of the file's Plugin API, and the part of the page that shows the plugin UI.
async function connectedIn(file: File, language?: "ja") {
  const server = startServer();
  const figma = openIn(file);
  if (language !== undefined) figma.storage.set("preferences", { language });
  void connect();
  await settled();
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => createComponent(App, {}), root);
  await settled();
  return { server, figma, root };
}

// What the Details tab shows, line by line: each heading, paragraph, problem, kind, and name of
// what the layer uses, and each button, by its words; the mark by what it tells screen readers.
function details(root: HTMLElement): string[] {
  const panel = root.querySelector<HTMLElement>(".inspect [role=tabpanel]:not([hidden])")!;
  return [...panel.querySelectorAll("h3, h4, p, li strong, dt, dd, button")].map((each) => {
    if (each.tagName !== "H3") return `${each.tagName.toLowerCase()} ${each.textContent}`;
    const mark = each.querySelector(".mark")!.getAttribute("aria-label");
    return `h3 ${mark} ${each.querySelector(".layer-name")!.textContent}`;
  });
}

// The button of the Details tab whose words are `words`.
function button(root: HTMLElement, words: string): HTMLButtonElement {
  return [...root.querySelectorAll<HTMLButtonElement>(".details button")].find(
    (each) => each.textContent === words,
  )!;
}

// Clicks the row of the layer named `name` in the tree, as the designer does.
async function click(root: HTMLElement, name: string): Promise<void> {
  const rows = [...root.querySelectorAll<HTMLElement>("[role=treeitem]")];
  const row = rows.find((each) => each.querySelector(".layer-name")!.textContent === name)!;
  row.querySelector<HTMLElement>(".label")!.click();
  await settled();
}

// Folds the chat away by the button of its lane.
function foldChat(root: HTMLElement): void {
  root.querySelector<HTMLButtonElement>(".fold")!.click();
  flush();
}

function isChatFolded(root: HTMLElement): boolean {
  return root.querySelector<HTMLElement>("#chat-body")!.hidden === true;
}

// The messages that the server holds for the mod, each by its words and the names of its layers.
async function sent(server: Server): Promise<Array<{ text: string; layers: string[] }>> {
  const held = (await (await server.tell("/messages")).json()) as Entry[];
  return held.map(({ text, layers }) => ({ text, layers: layers.map(({ name }) => name) }));
}

const CARD_DETAILS = [
  "h3 Blocks building Card",
  "p Claude Code can't build this layer as you drew it until it's mended.",
  "p Inside: 0 blocking building, 0 that can improve, 1 fine",
  "h4 Problems",
  "strong Its layers are placed without Auto Layout",
  "p Without Auto Layout, Claude Code can't tell how its layers should move as the page gets wider or narrower. Select it in Figma and add Auto Layout with Shift+A.",
  "h4 Uses",
  "p It uses no variable, style, or component.",
  "button Ask Claude Code to fix it",
  "button Ask about it",
];

test("Given the plugin UI connected with no layer selected, when the Details tab shows, then it says to select a layer", async () => {
  const { root } = await connectedIn(fileWith());

  expect(details(root)).toEqual([
    "p Select a layer in the tree or in Figma to see why it has its mark and what it uses.",
  ]);
});

test("Given a layer without Auto Layout selected, when the Details tab shows, then it gives the layer's mark, what the mark means, the count inside it, the problem with what it means and how to mend it, that it uses nothing, and the buttons to fix it and to ask about it", async () => {
  const { root } = await connectedIn(fileWith(CARD));

  expect(details(root)).toEqual(CARD_DETAILS);
});

test("Given a frame that's fine, whose fill a variable gives, selected, when the Details tab shows, then it gives what its mark means, the count inside it, and the variable under Variables, with no problem and no button to fix it", async () => {
  const { root } = await connectedIn(fileWith(HERO));

  expect(details(root)).toEqual([
    "h3 Fine Hero",
    "p Claude Code can build this layer as you drew it.",
    "p Inside: 1 blocking building, 1 that can improve, 1 fine",
    "h4 Uses",
    "dt Variables",
    "dd surface/page",
    "button Ask about it",
  ]);
});

test("Given a layer that can improve selected, when the Details tab shows, then it gives what its mark means and its problem in the designer's words, with no count inside it", async () => {
  const { root } = await connectedIn(fileWith(TILE));

  expect(details(root)).toEqual([
    "h3 Can improve Tile",
    "p Claude Code can build this layer, but the code would repeat values that your file doesn't name.",
    "h4 Problems",
    "strong A corner radius is tied to no variable",
    "p The code would write the radius itself in each place. Tie it to a number variable for radii.",
    "h4 Uses",
    "p It uses no variable, style, or component.",
    "button Ask Claude Code to fix it",
    "button Ask about it",
  ]);
});

test("Given the Details tab of a frame, when the designer clicks a layer of the tree, then the tab shows that layer", async () => {
  const { root } = await connectedIn(fileWith(HERO));

  await click(root, "Card");

  expect(details(root)).toEqual(CARD_DETAILS);
});

test("Given a layer inside a use of a component selected in Figma, which the tree doesn't show, when the Details tab shows, then it says that the layer lies inside the use, and that the use's mark or the component shows its condition", async () => {
  const { root } = await connectedIn(fileWith(LABEL));

  expect(details(root)).toEqual([
    "p Label lies inside Button, a use of a component, whose layers the tree doesn't open. The mark of Button judges what the use changes in them. To see the mark of Label itself, select the component that Button uses.",
  ]);
});

test("Given a layer inside a use of a component that lies inside another use selected in Figma, when the Details tab shows, then it names the outer use, which the tree shows", async () => {
  const { root } = await connectedIn(fileWith(GLYPH));

  expect(details(root)).toEqual([
    "p Glyph lies inside Button, a use of a component, whose layers the tree doesn't open. The mark of Button judges what the use changes in them. To see the mark of Glyph itself, select the component that Button uses.",
  ]);
});

test("Given the plugin UI in Japanese with a layer inside a use of a component selected in Figma, when the Details tab shows, then it says in Japanese where the layer lies and where its condition shows", async () => {
  const { root } = await connectedIn(fileWith(LABEL), "ja");

  expect(details(root)).toEqual([
    "p Label はコンポーネントを使った Button の内側にあり ツリーはその内側を開きません。Button の印は この使い方で変えた値を判定します。Label 自体の印は Button が使うコンポーネントを選択すると見えます",
  ]);
});

test("Given a layer with two problems selected, when the Details tab shows, then it gives each problem with what it means and how to mend it", async () => {
  const { root } = await connectedIn(fileWith(PANEL));

  expect(details(root)).toEqual([
    "h3 Blocks building Panel",
    "p Claude Code can't build this layer as you drew it until it's mended.",
    "p Inside: 0 blocking building, 0 that can improve, 1 fine",
    "h4 Problems",
    "strong Its layers are placed without Auto Layout",
    "p Without Auto Layout, Claude Code can't tell how its layers should move as the page gets wider or narrower. Select it in Figma and add Auto Layout with Shift+A.",
    "strong A corner radius is tied to no variable",
    "p The code would write the radius itself in each place. Tie it to a number variable for radii.",
    "h4 Uses",
    "p It uses no variable, style, or component.",
    "button Ask Claude Code to fix it",
    "button Ask about it",
  ]);
});

test("Given a layer with two problems selected, when the designer presses Ask Claude Code to fix it, then the words that go to Claude Code name each problem", async () => {
  const { root, server } = await connectedIn(fileWith(PANEL));

  button(root, "Ask Claude Code to fix it").click();
  await settled();

  expect(await sent(server)).toEqual([
    {
      text: 'Fix the layer "Panel" so that you can build it as I drew it, keeping its look:\n- Its layers are placed without Auto Layout\n- A corner radius is tied to no variable\nWhere a value needs a name, organize it as the skill utsushi:organize leads. Where I must mend something in Figma myself, such as Auto Layout, tell me how.',
      layers: ["Panel"],
    },
  ]);
});

test("Given a layer without Auto Layout selected, when the designer presses Ask Claude Code to fix it, then words that name the layer, its problem, and the skill utsushi:organize go to Claude Code with the layer", async () => {
  const { root, server } = await connectedIn(fileWith(CARD));

  button(root, "Ask Claude Code to fix it").click();
  await settled();

  expect(await sent(server)).toEqual([
    {
      text: 'Fix the layer "Card" so that you can build it as I drew it, keeping its look:\n- Its layers are placed without Auto Layout\nWhere a value needs a name, organize it as the skill utsushi:organize leads. Where I must mend something in Figma myself, such as Auto Layout, tell me how.',
      layers: ["Card"],
    },
  ]);
});

test("Given two layers selected in Figma, when the designer presses Ask Claude Code to fix it, then the words go to Claude Code with the layer that the tab shows alone", async () => {
  const { root, server } = await connectedIn(fileWith(TILE, CARD));

  button(root, "Ask Claude Code to fix it").click();
  await settled();

  expect(await sent(server)).toEqual([
    {
      text: 'Fix the layer "Tile" so that you can build it as I drew it, keeping its look:\n- A corner radius is tied to no variable\nWhere a value needs a name, organize it as the skill utsushi:organize leads. Where I must mend something in Figma myself, such as Auto Layout, tell me how.',
      layers: ["Tile"],
    },
  ]);
});

test("Given the chat folded away, when the designer presses Ask Claude Code to fix it, then the chat unfolds, showing the message", async () => {
  const { root } = await connectedIn(fileWith(CARD));
  foldChat(root);

  button(root, "Ask Claude Code to fix it").click();
  await settled();

  expect(isChatFolded(root)).toBe(false);
  expect([...root.querySelectorAll(".talk .message")].map((each) => each.textContent)).toEqual([
    'Fix the layer "Card" so that you can build it as I drew it, keeping its look:\n- Its layers are placed without Auto Layout\nWhere a value needs a name, organize it as the skill utsushi:organize leads. Where I must mend something in Figma myself, such as Auto Layout, tell me how.',
  ]);
});

test("Given the chat folded away, when the designer presses Ask about it, then the chat unfolds with the caret in the field for a message, and nothing goes to Claude Code", async () => {
  const { root, server } = await connectedIn(fileWith(CARD));
  foldChat(root);

  button(root, "Ask about it").click();
  await settled();

  expect(isChatFolded(root)).toBe(false);
  expect(document.activeElement).toBe(
    root.querySelector('textarea[aria-label="Message to Claude Code"]'),
  );
  expect(await sent(server)).toEqual([]);
});

test("Given the chat open, when the designer presses Ask about it, then the chat stays open with the caret in the field for a message", async () => {
  const { root } = await connectedIn(fileWith(CARD));

  button(root, "Ask about it").click();
  await settled();

  expect(isChatFolded(root)).toBe(false);
  expect(document.activeElement).toBe(
    root.querySelector('textarea[aria-label="Message to Claude Code"]'),
  );
});

test("Given the plugin UI in Japanese with a layer without Auto Layout selected, when the Details tab shows, then each of its words is in Japanese", async () => {
  const { root } = await connectedIn(fileWith(CARD), "ja");

  expect(details(root)).toEqual([
    "h3 実装を妨げる Card",
    "p 直すまで Claude Code はこのレイヤーを描いたとおりに実装できません。",
    "p 内側: 実装を妨げる 0・改善できる 0・問題なし 1",
    "h4 問題",
    "strong Auto Layout なしでレイヤーを並べている",
    "p Auto Layout がないと ページの幅が変わるときにレイヤーをどう動かすか Claude Code にはわかりません。Figma で選択し Shift+A で Auto Layout を追加してください。",
    "h4 使っているもの",
    "p 変数・スタイル・コンポーネントを使っていません",
    "button Claude Code に直してもらう",
    "button このレイヤーについて質問",
  ]);
});

test("Given the plugin UI in Japanese with a layer without Auto Layout selected, when the designer presses Claude Code に直してもらう, then the words go to Claude Code in Japanese, naming the skill utsushi:organize", async () => {
  const { root, server } = await connectedIn(fileWith(CARD), "ja");

  button(root, "Claude Code に直してもらう").click();
  await settled();

  expect(await sent(server)).toEqual([
    {
      text: "レイヤー「Card」を 見た目を保ったまま描いたとおりに実装できるよう直してください:\n- Auto Layout なしでレイヤーを並べている\n値に名前が必要なら スキル utsushi:organize に沿って整理してください。Auto Layout のように 私が Figma で直すものは 直し方を教えてください。",
      layers: ["Card"],
    },
  ]);
});

// The condition of FOOTER as a server judges it whose read names a style and a component that
// the button uses, the variant of a set, beside the variable of its fill.
const FOOTER_JUDGED: LayerCondition[] = [
  {
    id: "2:1",
    name: "Footer",
    condition: "fine",
    reasons: [],
    inside: { blocks: 0, improve: 0, fine: 1 },
    children: [
      {
        id: "2:2",
        name: "Button",
        condition: "fine",
        reasons: [],
        inside: { blocks: 0, improve: 0, fine: 0 },
        uses: [
          { kind: "variable", name: "action/primary" },
          { kind: "style", name: "Label" },
          { kind: "style", name: "Shadow/Low" },
          { kind: "component", name: "Button", variant: "State=Hover" },
          { kind: "component", name: "Icon" },
        ],
        children: [],
      },
    ],
  },
];

// The plugin UI connected in a file with BUTTON selected, in `language` where given, whose server
// judges the frames as FOOTER_JUDGED gives them; gives the part of the page that shows it.
async function judgedAsFooterIn(language?: "ja"): Promise<HTMLElement> {
  startServer();
  const figma = openIn(fileWith(BUTTON));
  if (language !== undefined) figma.storage.set("preferences", { language });
  void connect();
  await settled();
  const reach = window.fetch;
  window.fetch = ((path: string, init?: RequestInit) =>
    path === "/api/conditions"
      ? Promise.resolve(
          Response.json({
            layers: FOOTER_JUDGED,
            definitions: { variables: [], styles: [], components: [] },
          } satisfies Judgment),
        )
      : reach(path, init)) as typeof fetch;
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => createComponent(App, {}), root);
  await settled();
  return root;
}

test("Given a use of a component selected, which uses a variable, two styles, a variant of a component set, and a component of no set, when the Details tab shows, then it gives each under its kind, the variant beside its set's name", async () => {
  const root = await judgedAsFooterIn();

  expect(details(root)).toEqual([
    "h3 Fine Button",
    "p Claude Code can build this layer as you drew it.",
    "h4 Uses",
    "dt Variables",
    "dd action/primary",
    "dt Styles",
    "dd Label",
    "dd Shadow/Low",
    "dt Components",
    "dd Button (State=Hover)",
    "dd Icon",
    "button Ask about it",
  ]);
});

test("Given the plugin UI in Japanese with a use of a variant of a component set selected, when the Details tab shows, then the kinds and the variant are written in Japanese", async () => {
  const root = await judgedAsFooterIn("ja");

  expect(details(root)).toEqual([
    "h3 問題なし Button",
    "p Claude Code はこのレイヤーを描いたとおりに実装できます。",
    "h4 使っているもの",
    "dt 変数",
    "dd action/primary",
    "dt スタイル",
    "dd Label",
    "dd Shadow/Low",
    "dt コンポーネント",
    "dd Button（State=Hover）",
    "dd Icon",
    "button このレイヤーについて質問",
  ]);
});
