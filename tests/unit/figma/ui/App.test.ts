// The unit tests of what the designer sees and does in the plugin's window: what to do where the
// plugin can't connect, the key, and the conversation, on a server of the test's own.
import "./browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { flush } from "solid-js";
import type { Entry } from "../../../../plugins/utsushi/protocol";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
import { restorePreferences, scheme } from "../../../../figma/src/ui/state/preferences";
import { newFolder } from "../../folders";
import { openIn, settle, startServer, type Server } from "./browser";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const FILE = { name: "Landing page", selection: [{ id: "1:23", name: "Hero" }] };

let dispose = () => {};

// The plugin UI of the test stops following Figma.
afterEach(() => dispose());

// The plugin UI shown in a new part of the page, which goes once the test ends.
function shown(): HTMLElement {
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => createComponent(App, {}), root);
  return root;
}

// Lets the plugin UI hear the server and Figma's window, and show what it heard.
async function settled(): Promise<void> {
  await settle();
  flush();
}

// Types `words` in the field named `label`, and gives the field.
function typed(root: HTMLElement, label: string, words: string): HTMLTextAreaElement {
  const field = root.querySelector<HTMLTextAreaElement>(`textarea[aria-label="${label}"]`)!;
  field.value = words;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  // A browser lets the input settle before the next event, as the designer's key or click.
  flush();
  return field;
}

// Types `words` in the field named `label`, and presses its button.
async function submit(root: HTMLElement, label: string, words: string): Promise<void> {
  typed(root, label, words).form!.querySelector("button")!.click();
  await settled();
}

// Presses the key `key`, with `more` of a KeyboardEvent such as its modifiers, in `field`, and
// gives whether the plugin UI took the press as its own.
function press(field: HTMLTextAreaElement, key: string, more: KeyboardEventInit = {}): boolean {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more });
  field.dispatchEvent(event);
  flush();
  return event.defaultPrevented;
}

// Types `words` in the field for a message, and sends them by Enter, as Claude Code's prompt does.
async function send(root: HTMLElement, words: string): Promise<void> {
  press(typed(root, "Message to Claude Code", words), "Enter");
  await settled();
}

// What the plugin UI shows, line by line: the notice, each field by its name, and each exchange.
function seen(root: HTMLElement): string[] {
  return [...root.querySelectorAll("[role=status], textarea, li .message, li .reply")].map((each) =>
    each.tagName === "TEXTAREA"
      ? `field ${each.getAttribute("aria-label")}: ${(each as HTMLTextAreaElement).value}`
      : `${each.getAttribute("class") ?? "notice"}: ${each.textContent}`,
  );
}

// The names of the layers of each message that the server holds for the mod, which it holds no
// longer once given.
async function layersSent(server: Server): Promise<string[][]> {
  const held = (await (await server.tell("/messages")).json()) as Entry[];
  return held.map((message) => message.layers.map((layer) => layer.name));
}

// Connects the plugin open in FILE, with `key` kept, to a new server, and gives the server.
async function connectedWith(key?: string): Promise<Server> {
  const server = startServer();
  openIn({ ...FILE, key });
  void connect();
  await settled();
  return server;
}

test("Given messages shown, when the plugin UI connects again, then it shows that it's connecting, with no message and no field, until the server tells its messages", async () => {
  const root = shown();
  await connectedWith(KEY);
  await send(root, "Hello");

  void connect();
  flush();
  const connecting = seen(root);
  await settled();

  expect(connecting).toEqual(["notice: Connecting to Claude Code…"]);
  expect(seen(root)).toEqual(["message: Hello", "field Message to Claude Code: "]);
});

test("Given a plugin that keeps no key, when the plugin UI connects, then it asks for the key in a field of its own", async () => {
  const root = shown();

  await connectedWith(undefined);

  expect(seen(root)).toEqual([
    "notice: Paste the key that /utsushi:up gave in Claude Code.",
    "field Key: ",
  ]);
});

test("Given the plugin UI asking for the key, when the designer pastes the server's key and connects, then the field for a message shows in its place", async () => {
  const root = shown();
  await connectedWith(undefined);

  await submit(root, "Key", KEY);

  expect(seen(root)).toEqual(["field Message to Claude Code: "]);
});

test("Given the plugin UI connected, when the designer sends words, then the field empties and the words show, and go to the server with the layers selected", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await send(root, "Is the padding even?");

  expect(seen(root)).toEqual(["message: Is the padding even?", "field Message to Claude Code: "]);
  expect(await layersSent(server)).toEqual([["Hero"]]);
});

test("Given words sent, when Claude Code's reply comes, then the reply shows under the words", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "Hi" }),
  });
  await settled();

  expect(seen(root)).toEqual(["message: Hello", "reply: Hi", "field Message to Claude Code: "]);
});

test("Given words sent, when Claude Code's reply comes in Markdown, then the reply shows it as Markdown reads", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "**Variables**" }),
  });
  await settled();

  expect(root.querySelector(".reply")!.innerHTML).toBe("<p><strong>Variables</strong></p>");
});

test("Given words sent, when Claude Code's first word comes, then it shows until the reply comes in its place", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/interims", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, interim: "I'll look at Hero." }),
  });
  await settled();
  const meanwhile = seen(root);
  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "Hi" }),
  });
  await settled();

  expect(meanwhile).toEqual([
    "message: Hello",
    "reply interim: I'll look at Hero.",
    "field Message to Claude Code: ",
  ]);
  expect(seen(root)).toEqual(["message: Hello", "reply: Hi", "field Message to Claude Code: "]);
});

// What shows under each message of the talk while its reply hasn't come: the spinner by what it
// tells screen readers, and Claude Code's first words beside it, or "replied" once the reply came.
function pending(root: HTMLElement): string[] {
  return [...root.querySelectorAll("li")].map((each) => {
    const spinner = each.querySelector(".pending > .spinner[role=img]");
    if (spinner === null) return "replied";
    const interim = each.querySelector(".pending > .interim");
    return [spinner.getAttribute("aria-label"), interim?.textContent].filter(Boolean).join(": ");
  });
}

test("Given the plugin UI connected, when the designer sends words, then a spinner shows under them at once, named for screen readers, until the reply comes in its place", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await send(root, "Hello");
  const meanwhile = pending(root);
  await replied(server, "Hi");

  expect(meanwhile).toEqual(["Claude Code got the message and works on it"]);
  expect(pending(root)).toEqual(["replied"]);
});

test("Given words sent, when Claude Code's first word comes, then it shows beside the spinner", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/interims", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, interim: "I'll look at Hero." }),
  });
  await settled();

  expect(pending(root)).toEqual([
    "Claude Code got the message and works on it: I'll look at Hero.",
  ]);
});

test("Given a message under way, when the designer sends another, which waits for the turn to end, then each shows the spinner", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  await told(server, { isBusy: true });

  await send(root, "And this?");

  expect(pending(root)).toEqual([
    "Claude Code got the message and works on it",
    "Claude Code got the message and works on it",
  ]);
});

test("Given no layer selected, when the designer sends words, then the words go to the server with no layer", async () => {
  const root = shown();
  const server = startServer();
  openIn({ name: "Landing page", selection: [], key: KEY });
  void connect();
  await settled();

  await send(root, "Hello");

  expect(await layersSent(server)).toEqual([[]]);
});

test("Given the plugin UI connected, when the designer presses Refactor above the field, then its words go to Claude Code with the layers selected, and the field keeps what it holds", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  typed(root, "Message to Claude Code", "Draft");
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("nav > button")];

  buttons[0]!.click();
  await settled();

  expect(buttons.map((button) => button.textContent)).toEqual(["Refactor", "Implement"]);
  expect(seen(root)).toEqual([
    "message: Organize the selected frames into this file's variables, styles, and components with their look kept, as the skill utsushi:organize leads.",
    "field Message to Claude Code: Draft",
  ]);
  expect(await layersSent(server)).toEqual([["Hero"]]);
});

test("Given the plugin UI in Japanese, when the designer presses 整理, then its words go to Claude Code in Japanese, naming the skill utsushi:organize", async () => {
  const root = shown();
  const server = startServer();
  const figma = openIn({ ...FILE, key: KEY });
  figma.storage.set("preferences", { language: "ja" });
  void connect();
  await settled();
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("nav > button")];

  buttons[0]!.click();
  await settled();

  expect(buttons.map((button) => button.textContent)).toEqual(["整理", "実装"]);
  expect(seen(root)).toEqual([
    "message: 選択したフレームを見た目を保ったままこのファイルの変数・スタイル・コンポーネントに整理してください。スキル utsushi:organize に沿って進めてください。",
    "field Claude Code へのメッセージ: ",
  ]);
  expect(await layersSent(server)).toEqual([["Hero"]]);
  forgetLooks();
});

// The file FILE with no layer selected, whose page holds the frames Hero and Footer.
const UNSELECTED = {
  name: "Landing page",
  selection: [],
  pages: [
    {
      id: "0:1",
      name: "Page 1",
      children: [
        { id: "1:23", name: "Hero", type: "FRAME" },
        { id: "1:24", name: "Footer", type: "FRAME" },
      ],
    },
  ],
};

test("Given no layer selected, when the designer presses Implement, then nothing goes to Claude Code and the plugin UI asks in the talk which layers, with a button for each frame of the page", async () => {
  const root = shown();
  const server = startServer();
  openIn({ ...UNSELECTED, key: KEY });
  void connect();
  await settled();

  [...root.querySelectorAll<HTMLButtonElement>("nav > button")][1]!.click();
  await settled();

  expect(await (await server.tell("/messages")).json()).toEqual([]);
  expect(root.querySelector(".asking .reply")!.textContent).toBe(
    "Which layers to implement? Pick one, or select them in Figma.",
  );
  expect([...root.querySelectorAll(".asking button")].map((each) => each.textContent)).toEqual([
    "Hero",
    "Footer",
    "Cancel",
  ]);
});

test("Given the plugin UI asking which layers to implement, when the designer presses Cancel, then the question goes and nothing goes to Claude Code", async () => {
  const root = shown();
  const server = startServer();
  openIn({ ...UNSELECTED, key: KEY });
  void connect();
  await settled();
  [...root.querySelectorAll<HTMLButtonElement>("nav > button")][1]!.click();
  await settled();

  root.querySelector<HTMLButtonElement>(".asking .cancel")!.click();
  flush();

  expect(root.querySelector(".asking")).toBeNull();
  expect(await (await server.tell("/messages")).json()).toEqual([]);
});

test("Given the plugin UI asking which layers to implement, when the designer picks Footer, then Figma selects Footer and the action's words go to Claude Code with it, and the question goes", async () => {
  const root = shown();
  const server = startServer();
  const figma = openIn({ ...UNSELECTED, key: KEY });
  void connect();
  await settled();
  [...root.querySelectorAll<HTMLButtonElement>("nav > button")][1]!.click();
  await settled();

  [...root.querySelectorAll<HTMLButtonElement>(".asking button")][1]!.click();
  await settled();

  expect(figma.currentPage.selection.map((layer) => layer.name)).toEqual(["Footer"]);
  expect(await layersSent(server)).toEqual([["Footer"]]);
  expect(root.querySelector(".asking")).toBeNull();
  expect(seen(root)).toEqual([
    "message: Write the selected layers as HTML and CSS.",
    "field Message to Claude Code: ",
  ]);
});

test("Given the talk scrolled up, when a message is sent, Claude Code's first word comes, its reply comes, or the plugin asks which layers, then the talk scrolls to its end each time, the room under its last words with it", async () => {
  const root = shown();
  const server = startServer();
  openIn({ ...UNSELECTED, key: KEY });
  void connect();
  await settled();
  const talk = root.querySelector<HTMLElement>(".talk")!;
  Object.defineProperty(talk, "scrollHeight", { get: () => 640 });
  const scrolled: number[] = [];
  // Scrolls the talk up, has `happen` happen, and notes where the talk is scrolled to after it.
  const after = async (happen: () => Promise<unknown>) => {
    talk.scrollTop = 0;
    await happen();
    await settled();
    scrolled.push(talk.scrollTop);
  };

  await after(() => send(root, "Hello"));
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;
  await after(() =>
    server.tell("/interims", {
      method: "POST",
      body: JSON.stringify({ id: message!.id, interim: "I'll look at Hero." }),
    }),
  );
  await after(() =>
    server.tell("/replies", {
      method: "POST",
      body: JSON.stringify({ id: message!.id, reply: "Hi" }),
    }),
  );
  await after(async () =>
    [...root.querySelectorAll<HTMLButtonElement>("nav > button")][1]!.click(),
  );

  expect(scrolled).toEqual([640, 640, 640, 640]);
});

test("Given the plugin UI connected, when the designer sends spaces alone, then nothing goes to the server and the field keeps them", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await send(root, "  ");

  expect(await (await server.tell("/messages")).json()).toEqual([]);
  expect(seen(root)).toEqual(["field Message to Claude Code:   "]);
});

test("Given a plugin main of another version, when the plugin UI connects, then it tells the designer to import the plugin again, with no field", async () => {
  const root = shown();
  startServer();
  openIn({ ...FILE, key: KEY }, { version: 1 });
  void connect();
  await settled();

  expect(seen(root)).toEqual([
    "notice: utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 10. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.",
  ]);
});

// The line under the field for a message, which names the keys or why they can't be read, without
// the marks that keep each key's name left to right.
function hint(root: HTMLElement): string | undefined {
  return root.querySelector(".keys")?.textContent?.replaceAll(/[\u2066\u2069]/g, "");
}

test("Given the plugin UI connected with Claude Code's default keys, when it shows the field for a message, then a line under it names the keys, and no button sends", async () => {
  const root = shown();

  await connectedWith(KEY);

  expect(hint(root)).toBe("Enter to send · Shift+Enter or Ctrl+J for a new line");
  expect(root.querySelector("form > button")).toBeNull();
});

test("Given words in the field for a message, when the designer presses Shift+Enter, then the line breaks where the caret is and nothing goes to the server", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  const field = typed(root, "Message to Claude Code", "ab");
  field.setSelectionRange(1, 1);

  const taken = press(field, "Enter", { shiftKey: true });
  await settled();

  expect(taken).toBe(true);
  expect(field.value).toBe("a\nb");
  expect(await (await server.tell("/messages")).json()).toEqual([]);
});

test("Given the focus in the field for a message, when the designer presses Shift+Enter, then the field keeps the focus", async () => {
  const root = shown();
  await connectedWith(KEY);
  const field = typed(root, "Message to Claude Code", "ab");
  field.focus();

  press(field, "Enter", { shiftKey: true });

  expect(document.activeElement).toBe(field);
});

test("Given words in the field for a message, when the designer presses Ctrl+J, then the line breaks", async () => {
  const root = shown();
  await connectedWith(KEY);
  const field = typed(root, "Message to Claude Code", "a");

  press(field, "j", { ctrlKey: true });

  expect(field.value).toBe("a\n");
});

test("Given words that an input method composes, when the designer presses Enter to confirm the conversion, then the plugin UI leaves the press to the input method and sends nothing", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  const field = typed(root, "Message to Claude Code", "かな");

  const taken = press(field, "Enter", { isComposing: true });
  await settled();

  expect(taken).toBe(false);
  expect(await (await server.tell("/messages")).json()).toEqual([]);
});

test("Given words in the field for a message, when the designer presses a key that Claude Code binds to nothing, then the plugin UI leaves the press to the field", async () => {
  const root = shown();
  await connectedWith(KEY);

  expect(press(typed(root, "Message to Claude Code", "a"), "b")).toBe(false);
});

test("Given a keybindings file that sends by Ctrl+Enter alone, when the designer presses Enter and then Ctrl+Enter, then Enter breaks the line and Ctrl+Enter sends", async () => {
  const keybindings = join(newFolder(), "keybindings.json");
  writeFileSync(
    keybindings,
    JSON.stringify({
      bindings: [
        { context: "Chat", bindings: { enter: "chat:newline", "ctrl+enter": "chat:submit" } },
      ],
    }),
  );
  const root = shown();
  startServer(KEY, keybindings);
  openIn({ ...FILE, key: KEY });
  void connect();
  await settled();
  const field = typed(root, "Message to Claude Code", "a");

  press(field, "Enter");
  field.dispatchEvent(new Event("input", { bubbles: true }));
  flush();
  press(field, "Enter", { ctrlKey: true });
  await settled();

  expect(hint(root)).toBe("Ctrl+Enter to send · Enter or Shift+Enter or Ctrl+J for a new line");
  expect(seen(root)).toEqual(["message: a\n", "field Message to Claude Code: "]);
});

test("Given a keybindings file that isn't JSON, when the plugin UI connects, then the line under the field says why the keys can't be read, and the button sends", async () => {
  const keybindings = join(newFolder(), "keybindings.json");
  writeFileSync(keybindings, "{");
  const root = shown();
  startServer(KEY, keybindings);
  openIn({ ...FILE, key: KEY });
  void connect();
  await settled();

  const taken = press(typed(root, "Message to Claude Code", "Hello"), "Enter");
  await submit(root, "Message to Claude Code", "Hello");

  expect(taken).toBe(false);
  expect(hint(root)).toStartWith(
    `Claude Code's keys can't be read, so the button sends: ${keybindings} isn't JSON: `,
  );
  expect(seen(root)).toEqual(["message: Hello", "field Message to Claude Code: "]);
});

test("Given the plugin UI asking for the key, when the designer presses Enter in the field for the key, then the plugin UI leaves the press to the field", async () => {
  const root = shown();
  await connectedWith(undefined);

  expect(press(typed(root, "Key", KEY), "Enter")).toBe(false);
});

test("Given the plugin UI open, when the designer drags the grip at the bottom right corner, then the window follows the drag until the designer lets go", async () => {
  const root = shown();
  const figma = openIn({ ...FILE, key: KEY });
  startServer();
  void connect();
  await settled();
  const grip = root.querySelector<HTMLElement>(".grip")!;
  grip.setPointerCapture = () => {};
  const from = { width: innerWidth, height: innerHeight };

  grip.dispatchEvent(
    new PointerEvent("pointerdown", { screenX: 100, screenY: 100, bubbles: true }),
  );
  grip.dispatchEvent(new PointerEvent("pointermove", { screenX: 150, screenY: 130 }));
  grip.dispatchEvent(new PointerEvent("pointerup", { screenX: 150, screenY: 130 }));
  grip.dispatchEvent(new PointerEvent("pointermove", { screenX: 400, screenY: 400 }));
  await settled();

  expect(figma.sizes).toEqual([[from.width + 50, from.height + 30]]);
});

// Figma takes the window's size only in whole pixels, while a pointer can move by a fraction of one.
test("Given the plugin UI open, when the designer drags the grip by a fraction of a pixel, then the window takes the nearest whole pixels", async () => {
  const root = shown();
  const figma = openIn({ ...FILE, key: KEY });
  startServer();
  void connect();
  await settled();
  const grip = root.querySelector<HTMLElement>(".grip")!;
  grip.setPointerCapture = () => {};
  const from = { width: innerWidth, height: innerHeight };

  grip.dispatchEvent(
    new PointerEvent("pointerdown", { screenX: 100.3, screenY: 100.2, bubbles: true }),
  );
  grip.dispatchEvent(new PointerEvent("pointermove", { screenX: 150.7, screenY: 129.8 }));
  await settled();

  expect(figma.sizes).toEqual([[from.width + 50, from.height + 30]]);
});

// The header of Claude Code's session as it reads: the bar's figure, or that the context isn't
// known, then what runs or failed.
function header(root: HTMLElement): string[] {
  return [...root.querySelectorAll(".session .figure, .session .unknown, .session > span")].map(
    (each) => each.textContent ?? "",
  );
}

// Opens the menu of the bar of the context used, and chooses the action `name`.
async function choose(root: HTMLElement, name: string): Promise<void> {
  root.querySelector<HTMLButtonElement>(".session .opener")!.click();
  await settled();
  const item = [...document.querySelectorAll<HTMLElement>(".menu .item")].find(
    (each) => each.querySelector(".item-name")!.textContent === name,
  );
  item!.click();
  await settled();
}

// Has the mod take the messages held and post `reply` as the reply of the first, as Claude Code's
// turn ends.
async function replied(server: Server, reply: string): Promise<void> {
  const [message] = (await (await server.tell("/messages")).json()) as Entry[];
  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply }),
  });
  await settled();
}

// Has the mod post the session `news` to the server, as it does once a turn or a command ends.
async function told(server: Server, news: object): Promise<void> {
  await server.tell("/session", { method: "POST", body: JSON.stringify(news) });
  await settled();
}

const USED = { tokens: 44515, window: 1000000, percent: 4 };

test("Given the plugin UI connected before any turn, when it shows, then the header says the context isn't known yet", async () => {
  const root = shown();

  await connectedWith(KEY);

  expect(header(root)).toEqual(["Context not yet known"]);
});

test("Given a turn that ended, when the mod tells the context used, then the header shows it as a bar with its tokens, named for screen readers", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await told(server, { context: USED, isBusy: false });

  expect(header(root)).toEqual(["45K / 1M"]);
  expect(root.querySelector(".gauge")!.getAttribute("aria-valuetext")).toBe(
    "45K / 1M tokens, 4% of the context window",
  );
});

test("Given the context past 85% used, when the header shows it, then the bar warns that it's time to compact", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await told(server, { context: { tokens: 900000, window: 1000000, percent: 90 }, isBusy: false });

  expect(root.querySelector(".gauge")!.classList.contains("full")).toBe(true);
  expect(root.querySelector(".gauge")!.getAttribute("aria-valuetext")).toBe(
    "900K / 1M tokens, 90% of the context window, time to compact",
  );
});

test("Given Claude Code idle, when the designer chooses Compact conversation in the bar's menu, then the mod gets the command and the header says it's compacting", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await choose(root, "Compact conversation");

  expect(await (await server.tell("/commands")).json()).toEqual(["compact"]);
  expect(header(root)).toEqual(["Compacting…", "Context not yet known"]);
});

test("Given a turn running, when the designer chooses Clear conversation, then the header says it clears once Claude Code is idle", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await told(server, { isBusy: true });

  await choose(root, "Clear conversation");

  expect(header(root)).toEqual(["Clears once Claude Code is idle", "Context not yet known"]);
});

test("Given a message with its reply in the talk, when the mod tells that Claude Code's conversation was cleared, then the talk shows no message", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  await replied(server, "Hi");

  await server.tell("/clears", { method: "POST", body: "{}" });
  await settled();

  expect(seen(root)).toEqual(["field Message to Claude Code: "]);
});

test("Given a message with its reply and one under way in the talk, when the designer presses the button that empties the talk, then the message under way alone shows, and Claude Code gets no command", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  await replied(server, "Hi");
  await send(root, "And this?");

  root.querySelector<HTMLButtonElement>('.session button[aria-label^="Empty the talk"]')!.click();
  await settled();

  expect(seen(root)).toEqual(["message: And this?", "field Message to Claude Code: "]);
  expect(await (await server.tell("/commands")).json()).toEqual([]);
});

test("Given the compaction running, when Claude Code refused it, then the header says why", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await choose(root, "Compact conversation");

  await told(server, {
    isBusy: false,
    ended: "compact",
    failed: "utsushi: the session was stopped",
  });

  expect(header(root)).toEqual(["utsushi: the session was stopped", "Context not yet known"]);
});

// Presses the header's button whose name starts with `name`, such as "Language".
async function pressLook(root: HTMLElement, name: string): Promise<void> {
  [...root.querySelectorAll<HTMLButtonElement>(".looks button")]
    .find((button) => button.getAttribute("aria-label")!.startsWith(name))!
    .click();
  await settled();
}

// Shows the plugin UI as before the designer picked anything, for the next test.
function forgetLooks(): void {
  restorePreferences({ language: undefined });
  scheme.set("system");
  flush();
}

test("Given the plugin UI in English, when the designer presses the language's button, then its words turn to Japanese, and the plugin keeps the pick", async () => {
  const root = shown();
  startServer();
  const figma = openIn({ ...FILE, key: KEY });
  void connect();
  await settled();

  await pressLook(root, "Language: English (click for 日本語)");

  expect(seen(root)).toEqual(["field Claude Code へのメッセージ: "]);
  expect(root.querySelector(".looks button")!.textContent).toBe("JP");
  expect(document.documentElement.lang).toBe("ja");
  expect(figma.storage.get("preferences")).toEqual({ language: "ja" });
  forgetLooks();
});

test("Given the plugin UI in the system's scheme, when the designer presses the scheme's button three times, then it turns to Light, Dark, and System, and the plugin keeps each", async () => {
  const root = shown();
  const figma = openIn({ ...FILE });
  void connect();
  await settled();
  const turns: unknown[] = [];

  for (let press = 0; press < 3; press++) {
    await pressLook(root, "Scheme");
    turns.push([document.documentElement.dataset.colorScheme, figma.storage.get("preferences")]);
  }

  expect(turns).toEqual([
    ["light", { scheme: "light" }],
    ["dark", { scheme: "dark" }],
    ["system", { scheme: "system" }],
  ]);
  forgetLooks();
});

test("Given a plugin that keeps Dark and Japanese, when the plugin UI opens, then it shows them", async () => {
  const root = shown();
  const figma = openIn({ ...FILE });
  figma.storage.set("preferences", { scheme: "dark", language: "ja" });

  void connect();
  await settled();

  expect(document.documentElement.dataset.colorScheme).toBe("dark");
  expect(seen(root)).toEqual([
    "notice: Claude Code で /utsushi:up が出したキーを貼り付けてください。",
    "field キー: ",
  ]);
  forgetLooks();
});

test("Given a plugin main of version 4, which keeps no preferences, when the plugin UI opens, then it shows the system's scheme and the browser's language", async () => {
  const root = shown();
  startServer();
  openIn({ ...FILE, key: KEY }, { version: 4, preferences: undefined });

  void connect();
  await settled();

  expect(document.documentElement.dataset.colorScheme).toBe("system");
  expect(seen(root)[0]).toStartWith("notice: utsushi: the plugin speaks version 4");
});

test("Given the plugin UI in Japanese, when the designer sends words, then the spinner tells screen readers in Japanese", async () => {
  const root = shown();
  await connectedWith(KEY);
  await pressLook(root, "Language");

  press(typed(root, "Claude Code へのメッセージ", "こんにちは"), "Enter");
  await settled();

  expect(pending(root)).toEqual(["Claude Code がメッセージを受け取り 取り組んでいます"]);
  forgetLooks();
});
