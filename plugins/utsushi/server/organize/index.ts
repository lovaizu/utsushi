// The organizer, which answers for the file's look through the organizing: the order of a turn's
// steps, which changes keep every value that the look rests on, whether a step's images show the
// look kept, and the changes that take back a step whose look changed.
import { STEPS, type Answers, type Change, type Color, type Step } from "../../protocol";
import type { Captured, Json } from "../design/capture";
import { isSameLook, WrongImage } from "../look";
import { isSameValue, tiedIn, valueIn, valueOfVariable, type Value } from "./values";

export { changesOf, WrongChange } from "./changes";
export { namesFileOwn, Unnamed, withIds } from "./names";

/** A step of a kind that comes before a kind already taken in the turn, named with the order. */
export class OutOfOrder extends Error {}

/** A change that would alter a value that the look rests on, named with the change and the value. */
export class Altering extends Error {}

/**
 * The order of the steps of the turn under way, which each request of the designer starts: the
 * kinds of step that it has taken.
 */
export class Order {
  #taken = -1;

  /**
   * Throws OutOfOrder, naming STEPS's order, where a step of the kind `step` comes before a kind
   * that this turn took; gives nothing otherwise.
   */
  check(step: Step): void {
    if (STEPS.indexOf(step) >= this.#taken) return;
    throw new OutOfOrder(
      `a ${step} step can't come after the ${STEPS[this.#taken]} step of this turn, as the steps go ${STEPS.join(", then ")}; take it in the designer's next request`,
    );
  }

  /** Takes a step of the kind `step` in this turn, so that check() refuses each kind before it. */
  take(step: Step): void {
    this.#taken = Math.max(this.#taken, STEPS.indexOf(step));
  }

  /** Starts the turn of a request of the designer, so that it may take any kind of step first. */
  startTurn(): void {
    this.#taken = -1;
  }
}

/** Gives the ids of the layers whose fields `changes` tie or set, once each, in their order. */
export function layersOf(changes: Change[]): string[] {
  const layers = changes.flatMap((change) => ("layer" in change ? [change.layer] : []));
  return [...new Set(layers)];
}

function textOf(value: Value): string {
  if (typeof value !== "object") return JSON.stringify(value);
  const { r, g, b, a } = value as Color;
  return `{ "r": ${r}, "g": ${g}, "b": ${b}, "a": ${a} }`;
}

// The layer of the id `id` that `captured` holds, as Figma's export gives it.
function layerIn(captured: Captured, id: string): { top: string; document: Json } {
  const { top, json } = captured.layers.find((layer) => layer.id === id)!;
  return { top, document: json.document };
}

// Throws Altering where the change `bind`, the `at`th of its step, ties a variable whose value
// isn't the one that its field holds.
function checkBind(
  bind: Extract<Change, { change: "bind" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer, field, variable } = bind;
  const held = valueIn(layerIn(captured, layer).document, field);
  if (held === undefined) {
    throw new Altering(
      `change ${at} ties ${field} of the layer ${layer}, which holds no solid paint or number there; tie only a value that the layer holds`,
    );
  }
  const given = valueOfVariable(variable, { ...captured, changes });
  if (given === undefined) {
    throw new Altering(
      `change ${at} ties the variable "${variable}", whose value the file doesn't hold, as it stands for a variable of another file or, in turn, for itself; tie a variable that holds its value in this file`,
    );
  }
  if (typeof given === "object" && "uncollected" in given) {
    const { id, name, variableCollectionId } = given.uncollected;
    throw new Altering(
      `change ${at} ties the variable "${variable}", whose value the file doesn't hold, as the variable "${name}" of the id ${id}, which gives it its value, lies in the collection ${variableCollectionId}, which the file doesn't hold; tie a variable of a collection that the file holds`,
    );
  }
  if (!isSameValue(held, given)) {
    throw new Altering(
      `change ${at} would change ${field} of the layer ${layer} from ${textOf(held)} to ${textOf(given)}, the value of the variable "${variable}"; tie a variable of the same value`,
    );
  }
}

/**
 * Gives the ids of the layers at the top of their pages that `changes` touch, once each, in the
 * order of the changes, where every change keeps each value that the look rests on, as `captured`,
 * the capture of the layers that layersOf() gives, holds it: each `bind` ties a variable whose value
 * is the one that its field holds. `changes` name each variable of the file by its id, as withIds()
 * gives them. Throws Altering, naming the change by its place and the value, where a field holds no
 * value to keep, where the file doesn't hold the value of a variable that a change names, as it
 * stands for a variable of another file or for itself, or lies in a collection that the file doesn't
 * hold, or where a variable's value isn't the one that its field holds.
 */
export function framesOf(changes: Change[], captured: Captured): string[] {
  changes.forEach((change, at) => {
    if (change.change === "bind") checkBind(change, at + 1, captured, changes);
  });
  return [...new Set(layersOf(changes).map((id) => layerIn(captured, id).top))];
}

/** The images of the frames that a step touches, as the plugin main drew them. */
export type Looks = Extract<Answers["look"], { layers: unknown }>;

/** The frames whose images before and after a step show another look, and those that can't show. */
export type Judged = { differ: string[]; unchecked: string[] };

/**
 * Judges a step by the images of each frame that it touches, `before` and `after` it, each frame of
 * `before` by its id: the frames whose images show another look, as the look check gives it, and
 * apart from those, the frames that lack an image before or after, or whose image the look check
 * can't read. The step keeps the look where both lists are empty.
 */
export function judged(before: Looks, after: Looks): Judged {
  const judgement: Judged = { differ: [], unchecked: [] };
  for (const { id, png } of before.layers) {
    const later = after.layers.find((layer) => layer.id === id)?.png ?? null;
    if (png === null || later === null) {
      judgement.unchecked.push(id);
      continue;
    }
    try {
      if (!isSameLook(Buffer.from(png, "base64"), Buffer.from(later, "base64"))) {
        judgement.differ.push(id);
      }
    } catch (error) {
      /* istanbul ignore if -- isSameLook() throws WrongImage alone */
      if (!(error instanceof WrongImage)) throw error;
      judgement.unchecked.push(id);
    }
  }
  return judgement;
}

// The change that sets the field of `bind` back as `captured` holds it: tied to the variable that
// it was tied to, or untied with its value.
function backOf(bind: Extract<Change, { change: "bind" }>, captured: Captured): Change {
  const { layer, field } = bind;
  const { document } = layerIn(captured, layer);
  const tied = tiedIn(document, field);
  if (tied !== undefined) return { change: "bind", layer, field, variable: tied };
  return { change: "set", layer, field, value: valueIn(document, field) as Color | number };
}

/**
 * Gives the changes that take back the step of `changes`, which framesOf() let through against
 * `captured`, and which made what `made` names by each ref: each field that it tied set back, as
 * `captured` holds it, in the reverse order of the changes, then each variable that it made
 * removed, then each collection.
 */
export function undoOf(
  changes: Change[],
  captured: Captured,
  made: Record<string, string>,
): Change[] {
  const backward = [...changes].reverse();
  const removed = (kind: Change["change"]): Change[] =>
    backward.flatMap((change) =>
      change.change === kind && "ref" in change
        ? [{ change: "remove", id: made[change.ref]! } as Change]
        : [],
    );
  return [
    ...backward.flatMap((change) => (change.change === "bind" ? [backOf(change, captured)] : [])),
    ...removed("variable"),
    ...removed("collection"),
  ];
}
