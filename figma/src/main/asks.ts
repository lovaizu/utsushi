// What the plugin main answers to each ask of the plugin UI: the key and the preferences it keeps, the file it's open in,
// the layers selected, its version of the protocol, the captures and drawings that capture.ts
// and draw.ts make, and the changes that change.ts makes, or what Figma said where it failed at
// one; and which asks it takes at all.
import {
  ADDRESS,
  VERSION,
  type Answer,
  type Ask,
  type Preferences,
} from "../../../plugins/utsushi/protocol";
import { captureOf, type CaptureFigma } from "./capture";
import { changedOf, type ChangeFigma } from "./change";
import { drawnOf, looksOf, type DrawFigma } from "./draw";

// Where the plugin keeps the key in Figma's storage for the plugin, on the designer's computer.
const KEY_STORAGE = "key";

// Where the plugin keeps the designer's preferences in Figma's storage for the plugin.
const PREFERENCES_STORAGE = "preferences";

/** The size of the plugin's window as it opens: wide enough for a talk. */
export const WINDOW = { width: 420, height: 640 };

/** The part of Figma's Plugin API that the answers read and write. */
export type Figma = Pick<PluginAPI, "clientStorage"> & {
  ui: Pick<UIAPI, "resize">;
} & CaptureFigma &
  DrawFigma &
  ChangeFigma;

/**
 * Gives the ask of the plugin UI's message `message`, or undefined where it came from a page at an
 * origin other than ADDRESS, where the server serves the plugin UI, as no other page may ask the
 * plugin main.
 */
export function askOf(message: unknown, origin: string): Ask | undefined {
  return origin === ADDRESS ? (message as Ask) : undefined;
}

// The asks that reach into the file, at which Figma may fail.
type FileAsk = Extract<Ask, { ask: "capture" | "images" | "look" | "change" }>;

function isFileAsk(ask: Ask): ask is FileAsk {
  return ["capture", "images", "look", "change"].includes(ask.ask);
}

// The capture, the drawing, or the changes that the ask `ask` asks for.
function madeOf(figma: Figma, ask: FileAsk): Promise<Answer["answer"]> {
  if (ask.ask === "capture") return captureOf(figma, ask.layers);
  if (ask.ask === "images") return drawnOf(figma, ask.layers, ask.pictures);
  if (ask.ask === "look") return looksOf(figma, ask.layers);
  return changedOf(figma, ask.changes, ask.undo);
}

/**
 * Answers the ask: to `hello`, this plugin main's version of the protocol, the key kept in the
 * plugin's storage, or null where none is, the file's name, and the preferences kept, or none where
 * none are; to `selection`, the file's name,
 * each layer selected on the page shown, and each layer at the top of that page, each by its id and
 * name, in the order Figma gives them; to `select`, an empty answer, once Figma selects the layers
 * at the top of the page shown that the ask names; to
 * `keep-key`, an empty answer, once the plugin's storage keeps the key in place of any before; to
 * `keep-preferences`, the same of the preferences; to
 * `resize`, an empty answer, once the window is the size asked; to
 * `capture`, what capture.ts's captureOf() gives; to `images`, what draw.ts's drawnOf() gives; to
 * `look`, what draw.ts's looksOf() gives; and to `change`, what change.ts's changedOf() gives, once
 * it made every change. Where Figma throws while it captures, draws, or changes, answers what it
 * said, as protocol's Failed gives it, in place of the capture, the drawing, or what was made, a
 * step's changes taken back.
 */
export async function answerOf(figma: Figma, ask: Ask): Promise<Answer> {
  if (isFileAsk(ask)) {
    // Each failure of Figma, whatever its kind, reaches the server at once, as the plugin main has
    // no other way to tell the designer, who would otherwise wait out the server's time of an ask.
    try {
      return { id: ask.id, answer: await madeOf(figma, ask) };
    } catch (error) {
      return { id: ask.id, answer: { failed: String(error) } };
    }
  }
  if (ask.ask === "hello") {
    const kept: unknown = await figma.clientStorage.getAsync(KEY_STORAGE);
    const key = typeof kept === "string" ? kept : null;
    const preferences = ((await figma.clientStorage.getAsync(PREFERENCES_STORAGE)) ??
      {}) as Preferences;
    return { id: ask.id, answer: { version: VERSION, key, file: figma.root.name, preferences } };
  }
  if (ask.ask === "selection") {
    const layerOf = ({ id, name }: BaseNode) => ({ id, name });
    const layers = figma.currentPage.selection.map(layerOf);
    const frames = figma.currentPage.children.map(layerOf);
    return { id: ask.id, answer: { file: figma.root.name, layers, frames } };
  }
  if (ask.ask === "select") {
    const page = figma.currentPage;
    page.selection = page.children.filter((layer) => ask.layers.includes(layer.id));
    return { id: ask.id, answer: {} };
  }
  if (ask.ask === "resize") {
    figma.ui.resize(ask.width, ask.height);
    return { id: ask.id, answer: {} };
  }
  if (ask.ask === "keep-preferences") {
    await figma.clientStorage.setAsync(PREFERENCES_STORAGE, ask.preferences);
    return { id: ask.id, answer: {} };
  }
  await figma.clientStorage.setAsync(KEY_STORAGE, ask.key);
  return { id: ask.id, answer: {} };
}
