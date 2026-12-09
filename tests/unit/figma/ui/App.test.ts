// The unit tests of what the designer sees and does in the plugin's window: what to do where the
// plugin can't connect, the key, and the conversation, on a server of the test's own.
import "./browser";
import { expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { flush } from "solid-js";
import type { Entry } from "../../../../plugins/utsushi/protocol";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
import { newFolder } from "../../folders";
import { openIn, settle, startServer, type Server } from "./browser";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const FILE = { name: "Landing page", selection: [{ id: "1:23", name: "Hero" }] };

// The plugin UI shown in a new part of the page, which goes once the test ends.
function shown(): HTMLElement {
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  render(() => createComponent(App, {}), root);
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
    "message: Check whether the selected layers use this file's variables, styles, and components, and suggest a fix for each place that doesn't.",
    "field Message to Claude Code: Draft",
  ]);
  expect(await layersSent(server)).toEqual([["Hero"]]);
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
    "notice: utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 4. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.",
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

// The header of Claude Code's session: the context used, then each button, or what runs.
function header(root: HTMLElement): string[] {
  return [...root.querySelectorAll(".session > *")].map((each) => each.textContent ?? "");
}

test("Given the plugin UI connected before any turn, when it shows, then the header says no context is used yet, with Compact and Clear", async () => {
  const root = shown();

  await connectedWith(KEY);

  expect(header(root)).toEqual(["Context: none used yet", "Compact", "Clear"]);
});

test("Given the plugin UI connected, when the designer presses Compact, then the mod gets the command and the header says it's compacting in place of the buttons", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  [...root.querySelectorAll<HTMLButtonElement>(".session button")][0]!.click();
  await settled();

  expect(await (await server.tell("/commands")).json()).toEqual(["compact"]);
  expect(header(root)).toEqual(["Context: none used yet", "Compacting…"]);
});

test("Given the compaction running, when the mod tells that it ended with the context used, then the header shows the context used, with the buttons", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  [...root.querySelectorAll<HTMLButtonElement>(".session button")][0]!.click();
  await settled();

  await server.tell("/session", {
    method: "POST",
    body: JSON.stringify({
      context: { tokens: 44515, window: 1000000, percent: 4 },
      ended: "compact",
    }),
  });
  await settled();

  expect(header(root)).toEqual(["Context: 4% · 45K / 1M", "Compact", "Clear"]);
});

test("Given a message in the talk, when the designer presses Clear and the mod tells that it ended, then the talk shows no message", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await send(root, "Hello");
  [...root.querySelectorAll<HTMLButtonElement>(".session button")][1]!.click();
  await settled();

  await server.tell("/session", { method: "POST", body: JSON.stringify({ ended: "clear" }) });
  await settled();

  expect(seen(root)).toEqual(["field Message to Claude Code: "]);
});
