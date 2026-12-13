// What the layer lane shows, as it follows Figma: the frames that hold the layers selected in Figma,
// read again each time the selection moves to other frames or the designer's edits of their page
// settle, with the condition of each of their layers as the server judged it; which of their layers
// are open; and the layer selected, which the lane and Figma share.
import { createSignal } from "solid-js";
import type { Answers, Layer, LayerCondition } from "../../../../plugins/utsushi/protocol";
import { ask } from "../api/plugin";
import { judgeLayers, status } from "./conversation";

/**
 * What the layer lane shows: that the plugin isn't connected, as the server judges the layers; that
 * no layer is selected in Figma; the frames that hold the layers selected, while they're read; each
 * of them with the condition of each of its layers; or why they can't be shown.
 */
export type Lane =
  | { is: "offline" }
  | { is: "none" }
  | { is: "reading"; frames: Layer[] }
  | { is: "read"; frames: LayerCondition[] }
  | { is: "failed"; said: string };

const [lane, setLane] = createSignal<Lane>({ is: "offline" });
const [selected, setSelected] = createSignal<string | null>(null);
const [expanded, setExpanded] = createSignal<string[]>([]);

/** What the layer lane shows now. */
export { lane };

/** The id of the layer selected in Figma, the first where several are, or null where none is. */
export { selected };

/** The ids of the layers that the tree shows open: the frames read, until the designer opens more. */
export { expanded, setExpanded };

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
    const frames = await judgeLayers(capture);
    return frames === undefined ? undefined : { is: "read", frames };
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
  if (!isAgain) setLane({ is: "reading", frames });
  const judged = await judgedOf(await ask("capture", { layers: frames.map(({ id }) => id) }));
  // A read that the designer's next selection or edit overtook shows nothing.
  if (judged === undefined || shown !== reading) return;
  if (judged.is === "read" && !isAgain) setExpanded(judged.frames.map(({ id }) => id));
  setLane(judged);
}

async function look(): Promise<void> {
  if (status().is !== "connected") {
    shown = undefined;
    if (lane().is !== "offline") setLane({ is: "offline" });
    return;
  }
  const { layers, tops, edits } = await ask("selection", {});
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
 * Has Figma select the layer of the id `id`, which the lane shows selected before Figma tells it, so
 * that a click shows at once.
 */
export async function selectLayer(id: string): Promise<void> {
  setSelected(id);
  await ask("select", { layers: [id] });
}
