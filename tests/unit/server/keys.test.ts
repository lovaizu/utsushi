// The unit tests of which keys of the designer's Claude Code submit a prompt and insert a newline,
// as its keybindings file sets them.
import { expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { keysOf } from "../../../plugins/utsushi/server/keys";
import { newFolder } from "../folders";
import { escaped } from "../patterns";

// The path of a keybindings file that holds `text`, or of none where it's undefined.
function fileOf(text: string | undefined): string {
  const path = join(newFolder(), "keybindings.json");
  if (text !== undefined) writeFileSync(path, text);
  return path;
}

// The keys of a keybindings file that holds the blocks `blocks`.
function keysWith(...blocks: unknown[]) {
  return keysOf(fileOf(JSON.stringify({ bindings: blocks })));
}

const DEFAULTS = { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] };

test("Given no keybindings file, when the server reads the keys, then it gives Claude Code's defaults", () => {
  expect(keysOf(fileOf(undefined))).toEqual(DEFAULTS);
});

test("Given a keybindings file with no bindings, when the server reads the keys, then it gives Claude Code's defaults", () => {
  expect(keysOf(fileOf("{}"))).toEqual(DEFAULTS);
});

test("Given a Chat block that binds Ctrl+Enter to submit and Enter to a newline, when the server reads the keys, then Ctrl+Enter submits and Enter breaks a line after the defaults", () => {
  expect(
    keysWith({ context: "Chat", bindings: { "ctrl+enter": "chat:submit", enter: "chat:newline" } }),
  ).toEqual({ submit: ["ctrl+enter"], newline: ["enter", "shift+enter", "ctrl+j"] });
});

test("Given a Chat block that unbinds Ctrl+J and binds Shift+Enter to another action, when the server reads the keys, then neither breaks a line", () => {
  expect(
    keysWith({ context: "Chat", bindings: { "ctrl+j": null, "shift+enter": "chat:cancel" } }),
  ).toEqual({ submit: ["enter"], newline: [] });
});

test("Given keystrokes spelled with other names, modifiers out of order, and capitals, when the server reads the keys, then each is written out once in Claude Code's order", () => {
  expect(
    keysWith({
      context: "Chat",
      bindings: {
        "Command+Option+Return": "chat:submit",
        "shift+control+esc": "chat:newline",
        "meta+super+win+opt+k": "chat:newline",
      },
    }),
  ).toEqual({
    submit: ["enter", "alt+cmd+enter"],
    newline: ["shift+enter", "ctrl+j", "ctrl+shift+escape", "alt+cmd+k"],
  });
});

test("Given a chord, an unknown modifier, and a keystroke with no key, when the server reads the keys, then none of them binds", () => {
  expect(
    keysWith({
      context: "Chat",
      bindings: {
        "ctrl+k ctrl+s": "chat:submit",
        "hyper+a": "chat:submit",
        "ctrl+": "chat:submit",
      },
    }),
  ).toEqual(DEFAULTS);
});

test("Given a block of another context, when the server reads the keys, then it changes no key", () => {
  expect(keysWith({ context: "Global", bindings: { enter: "chat:newline" } })).toEqual(DEFAULTS);
});

test("Given a keybindings file that isn't JSON, when the server reads the keys, then it gives why it can't read them, naming the file and the parser's words", () => {
  const path = fileOf("{");

  expect(keysOf(path)).toEqual({
    unread: expect.stringMatching(new RegExp(`^${escaped(path)} isn't JSON: `)),
  });
});

test("Given a keybindings file that is a list, when the server reads the keys, then it gives why it can't read them, naming the file's form", () => {
  const path = fileOf("[]");

  expect(keysOf(path)).toEqual({
    unread: `${path} must be a JSON object whose "bindings" is an array of blocks`,
  });
});

test("Given bindings that aren't an array, when the server reads the keys, then it gives why it can't read them, naming the file's form", () => {
  const path = fileOf(JSON.stringify({ bindings: {} }));

  expect(keysOf(path)).toEqual({
    unread: `${path} must be a JSON object whose "bindings" is an array of blocks`,
  });
});

test("Given a block with no bindings, when the server reads the keys, then it gives why it can't read them, naming the block", () => {
  const path = fileOf(JSON.stringify({ bindings: [{ context: "Chat" }] }));

  expect(keysOf(path)).toEqual({
    unread: `${path}: bindings[0] must be an object whose "bindings" maps keystrokes to actions`,
  });
});

test("Given a block that isn't an object, when the server reads the keys, then it gives why it can't read them, naming the block", () => {
  const path = fileOf(JSON.stringify({ bindings: [{ context: "Chat", bindings: {} }, "Chat"] }));

  expect(keysOf(path)).toEqual({
    unread: `${path}: bindings[1] must be an object whose "bindings" maps keystrokes to actions`,
  });
});

test("Given a binding to a number, when the server reads the keys, then it gives why it can't read them, naming the binding", () => {
  const path = fileOf(JSON.stringify({ bindings: [{ context: "Chat", bindings: { enter: 1 } }] }));

  expect(keysOf(path)).toEqual({
    unread: `${path}: bindings[0].bindings["enter"] must be an action's name or null`,
  });
});

test("Given a keybindings file that is a folder, when the server reads the keys, then it gives why it can't read them, naming the file and the read's error", () => {
  const path = join(newFolder(), "keybindings.json");
  mkdirSync(path);

  expect(keysOf(path)).toEqual({
    unread: expect.stringMatching(new RegExp(`^${escaped(path)} can't be read: `)),
  });
});
