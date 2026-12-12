// The organizer, which answers for the file's look through the organizing: the order of a turn's
// steps, which changes keep every value that the look rests on, whether a step's images show the
// look kept, and the changes that take back a step whose look changed.
import {
  STEPS,
  type Answers,
  type CapturedStyle,
  type Change,
  type Color,
  type Step,
  type TextOfPluginApi,
} from "../../protocol";
import { isJson, type Captured, type Export, type Json } from "../design/capture";
import { isSameLook, WrongImage } from "../look";
import {
  changedText,
  effectsIn,
  givenByStyle,
  givenByText,
  heldTextIn,
  isSameLength,
  isShadows,
  type TextHeld,
} from "./styles";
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

// The layer of the id `id` that `captured` holds, as Figma's export gives it, with the styles that
// the export names, and the text values that the capture takes from Figma's Plugin API, where it's
// a text.
function layerIn(
  captured: Captured,
  id: string,
): { top: string; document: Json; styles: Export["styles"]; ofPluginApi: TextOfPluginApi } {
  const { id: _, top, json, ...ofPluginApi } = captured.layers.find((layer) => layer.id === id)!;
  return { top, document: json.document, styles: json.styles, ofPluginApi };
}

// The value that the variable `variable` gives, which the `at`th change of its step names; throws
// Altering where the file doesn't hold it.
function givenByVariable(
  variable: string,
  at: number,
  captured: Captured,
  changes: Change[],
): Value {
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
  return given;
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
  const given = givenByVariable(variable, at, captured, changes);
  if (!isSameValue(held, given)) {
    throw new Altering(
      `change ${at} would change ${field} of the layer ${layer} from ${textOf(held)} to ${textOf(given)}, the value of the variable "${variable}"; tie a variable of the same value`,
    );
  }
}

// The text values that the text of the layer `layer` holds, which the `at`th change of its step
// makes a text style of or gives one; throws Altering where it holds none to keep.
function heldTextOf(layer: string, at: number, captured: Captured, what: string): TextHeld {
  const { document, ofPluginApi } = layerIn(captured, layer);
  const held = heldTextIn(document, ofPluginApi);
  if (typeof held !== "string") return held;
  throw new Altering(
    `change ${at} ${what} the layer ${layer}, ${held}; take a text whose characters share their values`,
  );
}

// Throws Altering where the change `made`, the `at`th of its step, makes a text style of a layer
// that holds no text values to keep, or ties a variable whose value isn't the one that the text
// holds in that field; or makes an effect style of a layer whose effects aren't all shadows.
function checkMade(
  made: Extract<Change, { change: "text-style" | "effect-style" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer } = made;
  if (made.change === "effect-style") {
    if (isShadows(layerIn(captured, layer).document)) return;
    throw new Altering(
      `change ${at} makes an effect style of the layer ${layer}, whose effects aren't all shadows, or which holds none; make an effect style of a layer of shadows alone, as every other effect goes with its layer`,
    );
  }
  const held = heldTextOf(layer, at, captured, "makes a text style of");
  for (const [field, variable] of Object.entries(made.variables)) {
    const value = field === "lineHeight" ? held.lineHeight.px : held[field as keyof TextHeld];
    const given = givenByVariable(variable, at, captured, changes);
    const isSame =
      typeof value === "number" && typeof given === "number"
        ? isSameLength(value, given)
        : value === given;
    if (!isSame) {
      throw new Altering(
        `change ${at} would change ${field} of the text ${layer} from ${JSON.stringify(value)} to ${textOf(given)}, the value of the variable "${variable}"; tie a variable of the same value`,
      );
    }
  }
}

/** A style that a change names: one that a change of its step makes, or one of the file. */
type Named =
  | { made: Extract<Change, { change: "text-style" | "effect-style" }> }
  | { held: CapturedStyle };

// The style that `name` names among `changes` by its ref, or else in the file by its id, as
// withIds() names it, and whether it's a text style.
function styleNamed(name: string, captured: Captured, changes: Change[]) {
  const made = changes.find(
    (change) =>
      (change.change === "text-style" || change.change === "effect-style") && change.ref === name,
  ) as Extract<Named, { made: unknown }>["made"] | undefined;
  const named: Named =
    made === undefined ? { held: captured.styles.find(({ id }) => id === name)! } : { made };
  const isText = "made" in named ? named.made.change === "text-style" : named.held.type === "TEXT";
  return { named, isText };
}

// Throws Altering where the change `apply`, the `at`th of its step, gives a layer a style whose
// values aren't the ones that the layer holds.
function checkApply(
  apply: Extract<Change, { change: "apply" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer, style } = apply;
  const { named, isText } = styleNamed(style, captured, changes);
  if (isText) {
    const held = heldTextOf(layer, at, captured, `gives the text style "${style}" to`);
    const given =
      "made" in named
        ? givenByText(heldTextOf(named.made.layer, at, captured, "takes the text style of"))
        : givenByStyle(named.held);
    const changed = changedText(held, given);
    if (changed === undefined) return;
    throw new Altering(
      `change ${at} would change ${changed.field} of the text ${layer} from ${changed.held} to ${changed.given}, as the text style "${style}" gives it; give a text style of the same values`,
    );
  }
  const held = effectsIn(layerIn(captured, layer).document);
  const given = effectsIn(
    "made" in named ? layerIn(captured, named.made.layer).document : named.held.values,
  );
  if (held === given) return;
  throw new Altering(
    `change ${at} would change the effects of the layer ${layer} from ${held} to ${given}, as the effect style "${style}" gives them; give an effect style of the same effects`,
  );
}

/**
 * Gives the ids of the layers at the top of their pages that `changes` touch, once each, in the
 * order of the changes, where every change keeps each value that the look rests on, as `captured`,
 * the capture of the layers that layersOf() gives, holds it: each `bind` ties a variable whose value
 * is the one that its field holds; each `text-style` takes a text whose characters share their
 * values, and ties each field to a variable of the value that the text holds there; each
 * `effect-style` takes a layer of shadows alone; and each `apply` gives a layer a style of the
 * values that it holds. `changes` name each variable and style of the file by its id, as withIds()
 * gives them. Throws Altering, naming the change by its place and the value, where a field holds no
 * value to keep, where the file doesn't hold the value of a variable that a change names, as it
 * stands for a variable of another file or for itself, or lies in a collection that the file doesn't
 * hold, where a variable's value isn't the one that its field holds, where a text style's text
 * isn't a text whose characters share their values, where an effect style's layer holds an effect
 * other than a shadow, or none, or where a style gives a value other than the one that its layer
 * holds.
 */
export function framesOf(changes: Change[], captured: Captured): string[] {
  changes.forEach((change, at) => {
    if (change.change === "bind") checkBind(change, at + 1, captured, changes);
    if (change.change === "text-style" || change.change === "effect-style") {
      checkMade(change, at + 1, captured, changes);
    }
  });
  changes.forEach((change, at) => {
    if (change.change === "apply") checkApply(change, at + 1, captured, changes);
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

// The change that gives the layer of `apply` back the style of the same type that `captured` gives
// it: a style of the file, or none, with its values kept, where it had none or one of a library.
function styleBackOf(
  apply: Extract<Change, { change: "apply" }>,
  captured: Captured,
  changes: Change[],
): Change {
  const { layer } = apply;
  const type = styleNamed(apply.style, captured, changes).isText ? "TEXT" : "EFFECT";
  const { document, styles } = layerIn(captured, layer);
  const given = isJson(document.styles) ? document.styles : {};
  const key = styles[String(given[type === "TEXT" ? "text" : "effect"])]?.key;
  const before = captured.styles.find((style) => style.key === key);
  if (before === undefined) return { change: "detach", layer, type };
  return { change: "apply", layer, style: before.id };
}

/**
 * Gives the changes that take back the step of `changes`, which framesOf() let through against
 * `captured`, and which made what `made` names by each ref: each field that it tied and each style
 * that it gave set back, as `captured` holds it, in the reverse order of the changes, then each
 * style that it made removed, then each variable, then each collection.
 */
export function undoOf(
  changes: Change[],
  captured: Captured,
  made: Record<string, string>,
): Change[] {
  const backward = [...changes].reverse();
  const removed = (...kinds: Array<Change["change"]>): Change[] =>
    backward.flatMap((change) =>
      kinds.includes(change.change) && "ref" in change
        ? [{ change: "remove", id: made[change.ref]! } as Change]
        : [],
    );
  const back = (change: Change): Change[] => {
    if (change.change === "bind") return [backOf(change, captured)];
    return change.change === "apply" ? [styleBackOf(change, captured, changes)] : [];
  };
  return [
    ...backward.flatMap(back),
    ...removed("text-style", "effect-style"),
    ...removed("variable"),
    ...removed("collection"),
  ];
}
