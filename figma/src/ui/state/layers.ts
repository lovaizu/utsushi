// What the layer lane shows, as it follows Figma: the frames that hold the layers selected in Figma,
// read again each time the selection moves to other frames or the designer's edits of their page
// settle, with the condition of each of their layers as the server judged it; which of their layers
// are open or left out; the layers selected, which the lanes and Figma share; and what of the file the
// designer picked, whose layers the tree marks.
import { createSignal } from "solid-js";
import type {
  Answers,
  Definitions,
  Layer,
  LayerCondition,
} from "../../../../plugins/utsushi/protocol";
import { ask } from "../api/plugin";
import { judgeLayers, status } from "./conversation";

/**
 * What the layer lane shows: that the plugin isn't connected, as the server judges the layers; that
 * no layer is selected in Figma; the frames that hold the layers selected, while they're read; each
 * of them with the condition of each of its layers, and what their file defines; or why they can't be shown.
 */
export type Lane =
  | { is: "offline" }
  | { is: "none" }
  | { is: "reading"; frames: Layer[] }
  | { is: "read"; frames: LayerCondition[]; definitions: Definitions }
  | { is: "failed"; said: string };

type Definition = Definitions[keyof Definitions][number];

const [lane, setLane] = createSignal<Lane>({ is: "offline" });
const [selection, setSelection] = createSignal<Layer[]>([]);
const [selected, setSelected] = createSignal<string | null>(null);
const [expanded, setExpanded] = createSignal<string[]>([]);
const [isFiltered, setFiltered] = createSignal(false);
const [picked, setPicked] = createSignal<Definition | undefined>(undefined);

/** What the layer lane shows now. */
export { lane };

/** The layers selected in Figma, which go with the designer's next message. */
export { selection };

/** The id of the layer selected in Figma, the first where several are, or null where none is. */
export { selected };

/** The frames that the tree shows, with what their file defines, or undefined where it shows none. */
export function framesRead(): Extract<Lane, { is: "read" }> | undefined {
  const shown = lane();
  return shown.is === "read" ? shown : undefined;
}

function layerIn(
  layers: LayerCondition[],
  id: string | null | undefined,
): LayerCondition | undefined {
  for (const layer of layers) {
    const found = layer.id === id ? layer : layerIn(layer.children, id);
    if (found !== undefined) return found;
  }
  return undefined;
}

/**
 * The layer selected in Figma, the first where several are, with its condition, where the tree
 * shows it.
 */
export function selectedLayer(): LayerCondition | undefined {
  return layerIn(framesRead()?.frames ?? [], selected());
}

// The id of the use of a component that holds the layer of the id `id`, the outermost where uses
// nest, as Figma writes the id of a layer inside a use as `I<the use's id>;<...>`, and the tree
// shows a use without its layers. Null, where no layer is selected, reads as "null", which no use
// holds.
function useIdOf(id: string | null): string | undefined {
  return /^I([^;]+);/.exec(String(id))?.[1];
}

/**
 * The use of a component that holds the layer selected in Figma, the first where several are, with
 * its condition, where the layer lies inside one and the tree shows the use.
 */
export function selectedUse(): LayerCondition | undefined {
  return layerIn(framesRead()?.frames ?? [], useIdOf(selected()));
}

/** The ids of the layers that the tree shows open: the frames read, until the designer opens more. */
export { expanded, setExpanded };

/** Whether the tree leaves out each layer with no problem that holds none with one. */
export { isFiltered, setFiltered };

/** The variable, the style, or the component that the designer picked, where the file holds it. */
export { picked };

// The ids of the layers among `layers` that hold one of the ids `ids` at any depth.
function holdersOf(layers: LayerCondition[], ids: string[]): string[] {
  return layers.flatMap((layer) => {
    const inside = holdersOf(layer.children, ids);
    const isHolder = inside.length > 0 || layer.children.some(({ id }) => ids.includes(id));
    return isHolder ? [layer.id, ...inside] : [];
  });
}

/**
 * Has the tree mark each layer that uses `definition`, or none where it's picked already. The tree
 * opens on each and drops its filter, so that the designer sees every place that a change reaches.
 */
export function pick(definition: Definition): void {
  if (picked()?.id === definition.id) {
    setPicked(undefined);
    return;
  }
  const { frames } = lane() as Extract<Lane, { is: "read" }>;
  setPicked(definition);
  setFiltered(false);
  setExpanded((open) => [...new Set([...open, ...holdersOf(frames, definition.layers)])]);
}

/**
 * How often the lane asks Figma which layers are selected and how many edits their page had, in
 * milliseconds, as Figma tells a plugin UI of no change of either, and the plugin main stays a small
 * executor of asks.
 */
export const FOLLOW_MS = 500;

// The frames that the lane shows or reads, as the ids of Figma's as one key, with the count of the
// edits of their page that the read reflects, or undefined where it shows none of Figma's.
let shown: { key: string; edits: number } | undefined;

// The count of the edits of the page at the last look, so that the lane reads the frames again once
// the designer's edits settle, not at each step of an edit, such as a drag.
let editsLooked: number | undefined;

// What the lane shows of the frames of the plugin main's answer `capture`, or nothing where the
// server refused the key or can't be reached, which the chat says.
async function judgedOf(capture: Answers["capture"]): Promise<Lane | undefined> {
  try {
    const judged = await judgeLayers(capture);
    if (judged === undefined) return undefined;
    return { is: "read", frames: judged.layers, definitions: judged.definitions };
  } catch (error) {
    return { is: "failed", said: (error as Error).message };
  }
}

// Whether the lane shows the tree of the frames of the key `key`, as it followed Figma.
function isTreeOf(key: string): boolean {
  const now = lane();
  return (
    key === shown?.key && now.is === "read" && now.frames.map(({ id }) => id).join(" ") === key
  );
}

// Reads the frames `frames` for the lane, which keeps their tree as it stands where it reads them
// again, `isAgain`, so that the designer's open layers stay open.
async function read(
  frames: Layer[],
  reading: { key: string; edits: number },
  isAgain: boolean,
): Promise<void> {
  if (!isAgain) {
    setPicked(undefined);
    setFiltered(false);
    setLane({ is: "reading", frames });
  }
  const judged = await judgedOf(await ask("capture", { layers: frames.map(({ id }) => id) }));
  // A read that the designer's next selection or edit overtook shows nothing.
  if (judged === undefined || shown !== reading) return;
  if (judged.is === "read") {
    const defined: Definition[] = Object.values(judged.definitions).flat();
    // An edit may have changed which layers use the one picked.
    setPicked((was) => defined.find(({ id }) => id === was?.id));
    if (!isAgain) setExpanded(judged.frames.map(({ id }) => id));
  }
  setLane(judged);
}

async function look(): Promise<void> {
  if (status().is !== "connected") {
    shown = undefined;
    if (lane().is !== "offline") setLane({ is: "offline" });
    return;
  }
  const { layers, tops, edits } = await ask("selection", {});
  setSelection(layers);
  setSelected(layers[0]?.id ?? null);
  const key = tops.map(({ id }) => id).join(" ");
  const isSettled = edits === editsLooked;
  editsLooked = edits;
  if (key === shown?.key && (edits === shown.edits || !isSettled)) return;
  const isAgain = isTreeOf(key);
  const reading = { key, edits };
  shown = reading;
  if (tops.length === 0) setLane({ is: "none" });
  else await read(tops, reading, isAgain);
}

/**
 * Has the lane follow the frames that hold the layers selected in Figma, reading them anew, from
 * now until the function that it gives is called.
 */
export function follow(): () => void {
  shown = undefined;
  void look();
  const timer = setInterval(() => void look(), FOLLOW_MS);
  return () => clearInterval(timer);
}

/**
 * Has Figma select the layer of the id `id`, one of the tree's, which the lanes show selected
 * before Figma tells them, so that a click shows at once.
 */
export async function selectLayer(id: string): Promise<void> {
  const { frames } = lane() as Extract<Lane, { is: "read" }>;
  setSelection([{ id, name: layerIn(frames, id)!.name }]);
  setSelected(id);
  await ask("select", { layers: [id] });
}
