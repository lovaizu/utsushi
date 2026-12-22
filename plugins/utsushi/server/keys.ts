// Which keys of the designer's Claude Code submit a prompt and insert a newline, which the plugin
// UI's field for a message takes as its own: Claude Code's defaults, Enter to submit and
// Shift+Enter or Ctrl+J for a newline, as the Chat context of its keybindings.json changes them.
import { readFileSync } from "node:fs";
import type { Keys, ServerEvents } from "../protocol";

const SUBMIT = "chat:submit";
const NEWLINE = "chat:newline";
// Claude Code's own bindings of the two actions in the Chat context. Shift+Enter, which its
// keybindings documentation leaves out, inserts a newline in each terminal it supports.
const DEFAULTS: ReadonlyArray<[string, string]> = [
  ["enter", SUBMIT],
  ["shift+enter", NEWLINE],
  ["ctrl+j", NEWLINE],
];
// Each name that Claude Code's keystroke syntax takes for a modifier, by the one written out.
const MODIFIERS: Readonly<Record<string, string>> = {
  ctrl: "ctrl",
  control: "ctrl",
  shift: "shift",
  alt: "alt",
  opt: "alt",
  option: "alt",
  meta: "alt",
  cmd: "cmd",
  command: "cmd",
  super: "cmd",
  win: "cmd",
};
const ORDER = ["ctrl", "shift", "alt", "cmd"];
const NAMES: Readonly<Record<string, string>> = { return: "enter", esc: "escape" };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The keystroke as written out, so that two spellings of one keystroke bind it once. Claude Code
// ignores a binding whose modifier it doesn't know, and a chord, of keystrokes apart by spaces,
// takes more than one key press, so neither gives a keystroke.
function keystrokeOf(written: string): string | undefined {
  if (/\s/.test(written)) return undefined;
  const parts = written.toLowerCase().split("+");
  const key = parts.pop()!;
  if (key === "") return undefined;
  const modifiers = new Set<string>();
  for (const part of parts) {
    const modifier = Object.hasOwn(MODIFIERS, part) ? MODIFIERS[part] : undefined;
    if (modifier === undefined) return undefined;
    modifiers.add(modifier);
  }
  const named = Object.hasOwn(NAMES, key) ? NAMES[key]! : key;
  return [...ORDER.filter((modifier) => modifiers.has(modifier)), named].join("+");
}

// Each binding of the Chat context in the file `path` of the text `text`, by its keystroke as
// written out and its action, or null where the file unbinds it, in the order of the file.
function chatBindingsOf(path: string, text: string): Array<[string, string | null]> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} isn't JSON: ${(error as Error).message}`);
  }
  // A file with no "bindings", as the "{}" that stands for no file, changes no key.
  const blocks = isObject(file) ? (file.bindings ?? []) : undefined;
  if (!Array.isArray(blocks)) {
    throw new Error(`${path} must be a JSON object whose "bindings" is an array of blocks`);
  }
  const found: Array<[string, string | null]> = [];
  blocks.forEach((block: unknown, index) => {
    const where = `${path}: bindings[${index}]`;
    if (!isObject(block) || !isObject(block.bindings)) {
      throw new Error(`${where} must be an object whose "bindings" maps keystrokes to actions`);
    }
    if (block.context !== "Chat") return;
    for (const [written, action] of Object.entries(block.bindings)) {
      if (action !== null && typeof action !== "string") {
        throw new Error(`${where}.bindings["${written}"] must be an action's name or null`);
      }
      const keystroke = keystrokeOf(written);
      if (keystroke !== undefined) found.push([keystroke, action]);
    }
  });
  return found;
}

function textOf(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    // Claude Code takes its defaults where the designer has made no keybindings file.
    if ((error as { code?: string }).code === "ENOENT") return "{}";
    throw new Error(`${path} can't be read: ${(error as Error).message}`);
  }
}

// The keys of the keybindings file at `path`, or a throw of an Error that names the file and why
// Claude Code doesn't read it, as every throw of this module does.
function boundOf(path: string): Keys {
  // A key bound to any other action, or to null, no longer submits or inserts a newline; a later
  // binding of a keystroke takes the place of an earlier one.
  const actions = new Map<string, string | null>([
    ...DEFAULTS,
    ...chatBindingsOf(path, textOf(path)),
  ]);
  const boundTo = (wanted: string) =>
    [...actions].filter(([, action]) => action === wanted).map(([keystroke]) => keystroke);
  return { submit: boundTo(SUBMIT), newline: boundTo(NEWLINE) };
}

/**
 * Gives the keys with which Claude Code submits a prompt and inserts a newline, as its
 * keybindings file at `path` sets them now, as protocol's Keys gives them; or, in `unread`, why
 * Claude Code doesn't read the file, naming it.
 */
export function keysOf(path: string): ServerEvents["ready"]["keys"] {
  try {
    return boundOf(path);
  } catch (error) {
    return { unread: (error as Error).message };
  }
}
