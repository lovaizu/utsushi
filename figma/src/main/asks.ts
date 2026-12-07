// What the plugin main answers to each ask of the plugin UI: the key it keeps, the file it's open in,
// the layers selected, and its version of the protocol; and which asks it takes at all.
import { ADDRESS, VERSION, type Answer, type Ask } from "../../../plugins/utsushi/protocol";

// Where the plugin keeps the key in Figma's storage for the plugin, on the designer's computer.
const KEY_STORAGE = "key";

/** The part of Figma's Plugin API that the answers read and write. */
export type Figma = Pick<PluginAPI, "clientStorage" | "root" | "currentPage">;

/**
 * Gives the ask of the plugin UI's message `message`, or undefined where it came from a page at an
 * origin other than ADDRESS, where the server serves the plugin UI, or isn't an ask of the
 * protocol's form, as no other page may ask the plugin main.
 */
export function askOf(message: unknown, origin: string): Ask | undefined {
  if (origin !== ADDRESS || typeof message !== "object" || message === null) return undefined;
  const { id, ask, key } = message as Record<string, unknown>;
  if (typeof id !== "number") return undefined;
  if (ask === "hello" || ask === "selection") return { id, ask };
  if (ask === "keep-key" && typeof key === "string") return { id, ask, key };
  return undefined;
}

/**
 * Answers the ask: to `hello`, this plugin main's version of the protocol, the key kept in the
 * plugin's storage, or null where none is, and the file's name; to `selection`, the file's name and
 * each layer selected on the page shown, by its id and name, in the order Figma gives them; to
 * `keep-key`, an empty answer, once the plugin's storage keeps the key in place of any before.
 */
export async function answerOf(figma: Figma, ask: Ask): Promise<Answer> {
  if (ask.ask === "hello") {
    const kept: unknown = await figma.clientStorage.getAsync(KEY_STORAGE);
    const key = typeof kept === "string" ? kept : null;
    return { id: ask.id, answer: { version: VERSION, key, file: figma.root.name } };
  }
  if (ask.ask === "selection") {
    const layers = figma.currentPage.selection.map(({ id, name }) => ({ id, name }));
    return { id: ask.id, answer: { file: figma.root.name, layers } };
  }
  await figma.clientStorage.setAsync(KEY_STORAGE, ask.key);
  return { id: ask.id, answer: {} };
}
