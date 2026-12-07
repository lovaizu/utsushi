// The unit tests of what the designer sees and does in the plugin's window: what to do where the
// plugin can't connect, the key, and the conversation, on a server of the test's own.
import "./browser";
import { expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import App from "../../../../figma/src/ui/App";
import { connect } from "../../../../figma/src/ui/state/conversation";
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

// Types `words` in the field named `label`, and presses its button.
async function submit(root: HTMLElement, label: string, words: string): Promise<void> {
  const field = root.querySelector<HTMLTextAreaElement>(`textarea[aria-label="${label}"]`)!;
  field.value = words;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  // A browser lets the input settle before the next event, as the designer's click.
  flush();
  field.form!.querySelector("button")!.click();
  await settled();
}

// What the plugin UI shows, line by line: the notice, each field by its name, and each exchange.
function seen(root: HTMLElement): string[] {
  return [...root.querySelectorAll("[role=status], textarea, li p")].map((each) =>
    each.tagName === "TEXTAREA"
      ? `field ${each.getAttribute("aria-label")}: ${(each as HTMLTextAreaElement).value}`
      : `${each.getAttribute("class") ?? "notice"}: ${each.textContent}`,
  );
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
  await submit(root, "Message to Claude Code", "Hello");

  void connect();
  flush();
  const connecting = seen(root);
  await settled();

  expect(connecting).toEqual(["notice: Connecting to Claude Code…"]);
  expect(seen(root)).toEqual([
    "message: Hello",
    "layers: Hero",
    "reply: Claude Code is working on it…",
    "field Message to Claude Code: ",
  ]);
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

test("Given the plugin UI connected, when the designer sends words, then the field empties and the words show with the layers selected and that Claude Code works on them", async () => {
  const root = shown();
  await connectedWith(KEY);

  await submit(root, "Message to Claude Code", "Is the padding even?");

  expect(seen(root)).toEqual([
    "message: Is the padding even?",
    "layers: Hero",
    "reply: Claude Code is working on it…",
    "field Message to Claude Code: ",
  ]);
});

test("Given words sent, when Claude Code's reply comes, then the reply shows under the words", async () => {
  const root = shown();
  const server = await connectedWith(KEY);
  await submit(root, "Message to Claude Code", "Hello");
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "Hi" }),
  });
  await settled();

  expect(seen(root)).toEqual([
    "message: Hello",
    "layers: Hero",
    "reply: Hi",
    "field Message to Claude Code: ",
  ]);
});

test("Given no layer selected, when the designer sends words, then the words show with no line of layers", async () => {
  const root = shown();
  startServer();
  openIn({ name: "Landing page", selection: [], key: KEY });
  void connect();
  await settled();

  await submit(root, "Message to Claude Code", "Hello");

  expect(seen(root)).toEqual([
    "message: Hello",
    "reply: Claude Code is working on it…",
    "field Message to Claude Code: ",
  ]);
});

test("Given the plugin UI connected, when the designer sends spaces alone, then nothing goes to the server and the field keeps them", async () => {
  const root = shown();
  const server = await connectedWith(KEY);

  await submit(root, "Message to Claude Code", "  ");

  expect(await (await server.tell("/messages")).json()).toEqual([]);
  expect(seen(root)).toEqual(["field Message to Claude Code:   "]);
});

test("Given a plugin main of another version, when the plugin UI connects, then it tells the designer to import the plugin again, with no field", async () => {
  const root = shown();
  startServer();
  openIn({ ...FILE, key: KEY }, { version: 2 });
  void connect();
  await settled();

  expect(seen(root)).toEqual([
    "notice: utsushi: the plugin speaks version 2 of Utsushi's protocol, and the server speaks version 1. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.",
  ]);
});
