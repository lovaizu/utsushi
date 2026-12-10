// Which key press in the field for a message sends it and which breaks its line: those of the
// designer's Claude Code, as the server tells them as the plugin UI connects.
import { formatShortcut, isComposing, matchesShortcut } from "@ui-sdk/core";
import { createSignal } from "solid-js";
import type { ServerEvents } from "../../../../plugins/utsushi/protocol";

/** What a key press in the field for a message does, as it does in Claude Code's prompt. */
export type KeyAction = "send" | "newline";

// No key sends or breaks a line until the server tells the keys, or where it can't read them, as
// where it says why in `unread`.
const [keys, setKeys] = createSignal<ServerEvents["ready"]["keys"]>({ submit: [], newline: [] });

/**
 * Takes `told`, the keys of the designer's Claude Code, or why the server can't read them, as the
 * server tells them as the plugin UI connects, for `actionOf()`, `keysShown()`, and `keysUnread()`.
 */
export function takeKeys(told: ServerEvents["ready"]["keys"]): void {
  setKeys(told);
}

// The keys that the server told, or none where it couldn't read them.
function known(): { submit: string[]; newline: string[] } {
  const told = keys();
  return "unread" in told ? { submit: [], newline: [] } : told;
}

/**
 * Gives what the key press does in the field for a message: `send` for a key with which the
 * designer's Claude Code submits a prompt, `newline` for one with which it inserts a newline, or
 * undefined for any other key and for each press while an input method composes, such as the Enter
 * that confirms a conversion.
 */
export function actionOf(event: KeyboardEvent): KeyAction | undefined {
  if (isComposing(event)) return undefined;
  if (known().submit.some((keystroke) => matchesShortcut(event, keystroke))) return "send";
  if (known().newline.some((keystroke) => matchesShortcut(event, keystroke))) return "newline";
  return undefined;
}

/**
 * Gives the keys with which the designer's Claude Code submits a prompt, as `send`, and inserts a
 * newline, as `newline`, each named as the designer's platform names it, such as "⇧↩" on a Mac and
 * "Shift+Enter" elsewhere, in the order that `actionOf()` tries them. Each list is empty until the
 * server tells the keys, where it can't read them, and where Claude Code binds no key to that action.
 */
export function keysShown(): Record<KeyAction, string[]> {
  const { submit, newline } = known();
  return {
    send: submit.map((keystroke) => formatShortcut(keystroke)),
    newline: newline.map((keystroke) => formatShortcut(keystroke)),
  };
}

/** Gives why the server can't read the keys of the designer's Claude Code, or undefined. */
export function keysUnread(): string | undefined {
  const told = keys();
  return "unread" in told ? told.unread : undefined;
}
