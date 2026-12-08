// What the plugin main answers to each ask of the plugin UI: the key it keeps, the file it's open in,
// the layers selected, its version of the protocol, and the captures and drawings that capture.ts
// and draw.ts make, or what Figma said where it failed at one; and which asks it takes at all.
import {
  ADDRESS,
  VERSION,
  type Answer,
  type Answers,
  type Ask,
} from "../../../plugins/utsushi/protocol";
import { captureOf, type CaptureFigma } from "./capture";
import { drawnOf, type DrawFigma } from "./draw";

// Where the plugin keeps the key, and the size of its window, in Figma's storage for the plugin, on
// the designer's computer.
const KEY_STORAGE = "key";
const SIZE_STORAGE = "size";

/** The size of the plugin's window until the designer changes it: wide enough for a talk. */
export const WINDOW = { width: 420, height: 640 };

// The least and the most that the designer can make the window, so that it can't vanish or outgrow
// the screen.
const LEAST = { width: 300, height: 400 };
const MOST = { width: 1200, height: 1600 };

/** The part of Figma's Plugin API that the answers read and write. */
export type Figma = Pick<PluginAPI, "clientStorage"> & {
  ui: Pick<UIAPI, "resize">;
} & CaptureFigma &
  DrawFigma;

// The size `width` by `height`, each rounded and kept between LEAST and MOST.
function sizeOf(width: number, height: number): { width: number; height: number } {
  const within = (value: number, least: number, most: number) =>
    Math.min(most, Math.max(least, Math.round(value)));
  return {
    width: within(width, LEAST.width, MOST.width),
    height: within(height, LEAST.height, MOST.height),
  };
}

/**
 * Gives the size of the plugin's window: the one that the designer last made it, as the plugin's
 * storage keeps it, or WINDOW where it keeps none.
 */
export async function windowOf(figma: Pick<PluginAPI, "clientStorage">): Promise<{
  width: number;
  height: number;
}> {
  const kept: unknown = await figma.clientStorage.getAsync(SIZE_STORAGE);
  const { width, height } = (kept ?? {}) as Record<string, unknown>;
  return isLength(width) && isLength(height) ? sizeOf(width, height) : WINDOW;
}

function isLength(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isIds(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((each) => typeof each === "string");
}

/**
 * Gives the ask of the plugin UI's message `message`, or undefined where it came from a page at an
 * origin other than ADDRESS, where the server serves the plugin UI, or isn't an ask of the
 * protocol's form, as no other page may ask the plugin main.
 */
export function askOf(message: unknown, origin: string): Ask | undefined {
  if (origin !== ADDRESS || typeof message !== "object" || message === null) return undefined;
  const { id, ask, key, layers, pictures, width, height } = message as Record<string, unknown>;
  if (typeof id !== "number") return undefined;
  if (ask === "hello" || ask === "selection") return { id, ask };
  if (ask === "keep-key" && typeof key === "string") return { id, ask, key };
  if (ask === "resize" && isLength(width) && isLength(height)) return { id, ask, width, height };
  if (ask === "select" && isIds(layers)) return { id, ask, layers };
  if (ask === "capture" && isIds(layers)) return { id, ask, layers };
  if (ask === "images" && isIds(layers) && isIds(pictures)) return { id, ask, layers, pictures };
  return undefined;
}

// The capture or the drawing that the ask `ask` asks for.
function madeOf(
  figma: Figma,
  ask: Extract<Ask, { ask: "capture" | "images" }>,
): Promise<Answers["capture"] | Answers["images"]> {
  return ask.ask === "capture"
    ? captureOf(figma, ask.layers)
    : drawnOf(figma, ask.layers, ask.pictures);
}

/**
 * Answers the ask: to `hello`, this plugin main's version of the protocol, the key kept in the
 * plugin's storage, or null where none is, and the file's name; to `selection`, the file's name,
 * each layer selected on the page shown, and each layer at the top of that page, each by its id and
 * name, in the order Figma gives them; to `select`, an empty answer, once Figma selects the layers
 * at the top of the page shown that the ask names; to
 * `keep-key`, an empty answer, once the plugin's storage keeps the key in place of any before; to
 * `resize`, an empty answer, once the window is the size asked, kept between the least and the most
 * size, and the plugin's storage keeps that size for the next time it opens; to
 * `capture`, what capture.ts's captureOf() gives; and to `images`, what draw.ts's drawnOf() gives.
 * Where Figma throws while it captures or draws, answers what it said, as protocol's Failed gives
 * it, in place of the capture or the drawing.
 */
export async function answerOf(figma: Figma, ask: Ask): Promise<Answer> {
  if (ask.ask === "capture" || ask.ask === "images") {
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
    return { id: ask.id, answer: { version: VERSION, key, file: figma.root.name } };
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
    const { width, height } = sizeOf(ask.width, ask.height);
    figma.ui.resize(width, height);
    await figma.clientStorage.setAsync(SIZE_STORAGE, { width, height });
    return { id: ask.id, answer: {} };
  }
  await figma.clientStorage.setAsync(KEY_STORAGE, ask.key);
  return { id: ask.id, answer: {} };
}
