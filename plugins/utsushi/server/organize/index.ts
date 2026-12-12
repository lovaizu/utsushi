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
import { childrenOf } from "../design/layers";
import { isSameLook, WrongImage } from "../look";
import { joinWrong, WrongChange } from "./changes";
import { unkeptByUse } from "./components";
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

/**
 * Gives the ids of the layers that `changes` change or take values from, once each, in their
 * order.
 */
export function layersOf(changes: Change[]): string[] {
  const layers = changes.flatMap((change) => ("layer" in change ? [change.layer] : []));
  return [...new Set(layers)];
}

// The component change of `changes` that makes the ref `ref`, where one does.
function componentMade(ref: string, changes: Change[]) {
  return changes.find(
    (change): change is Extract<Change, { change: "component" }> =>
      change.change === "component" && change.ref === ref,
  );
}

/**
 * Gives the ids of the layers whose capture the organizer checks `changes` against, once each: the
 * layers of layersOf(), then each component of the file that a use of a component names, and each
 * component set of the file that components join.
 */
export function layersToCapture(changes: Change[]): string[] {
  const held = changes.flatMap((change) => {
    if (change.change === "variants") return "set" in change ? [change.set] : [];
    return change.change === "instance" && componentMade(change.component, changes) === undefined
      ? [change.component]
      : [];
  });
  return [...new Set([...layersOf(changes), ...held])];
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

// Whether the layer `id` lies inside `node`, the node itself left out.
function isInside(id: string, node: Json): boolean {
  return childrenOf(node).some((child) => child.id === id || isInside(id, child));
}

// Throws Altering where the change `component`, the `at`th of its step, makes a component of a
// layer other than a frame, or of a layer that holds one whose place a use of a component takes in
// the same step, as the component would copy that layer, not the use, in whichever order the step
// gives them.
function checkComponent(
  component: Extract<Change, { change: "component" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer } = component;
  const { document } = layerIn(captured, layer);
  if (document.type !== "FRAME") {
    throw new Altering(
      `change ${at} makes a component of the layer ${layer}, a ${String(document.type)}; make a component of a frame, whose look a component keeps whole`,
    );
  }
  const replaced = changes.findIndex(
    (change) => change.change === "instance" && isInside(change.layer, document),
  );
  if (replaced === -1) return;
  const inner = (changes[replaced] as Extract<Change, { change: "instance" }>).layer;
  throw new Altering(
    `change ${at} makes a component of the layer ${layer}, which holds the layer ${inner} whose place change ${replaced + 1} gives a use of a component, so the component would hold a copy of that layer rather than the use; leave the component of the layer ${layer} and each use of it out of this step, and make them in a later components step, once Utsushi keeps this one`,
  );
}

// The layer, as Figma's export holds it, whose values a use of the component `name`, which the
// `at`th change of its step names, gives: the layer that a component change of the step copies, or
// the component of the file of that id; throws Altering where that change comes after the use, as
// Figma makes the changes in their order, or where the file's layer of that id isn't a component.
function componentLayerOf(name: string, at: number, captured: Captured, changes: Change[]): Json {
  const made = componentMade(name, changes);
  if (made !== undefined) {
    const madeAt = changes.indexOf(made) + 1;
    if (madeAt < at) return layerIn(captured, made.layer).document;
    throw new Altering(
      `change ${at} puts a use of the component "${name}" in place of a layer, but change ${madeAt} makes that component after it; put the change that makes a component before each use of it`,
    );
  }
  const { document } = layerIn(captured, name);
  if (document.type === "COMPONENT") return document;
  throw new Altering(
    `change ${at} puts a use of the layer ${name} in place of a layer, but the layer ${name} is a ${String(document.type)}, not a component; name a component as the design read gives it, or make one in this step`,
  );
}

// Throws Altering where the change `instance`, the `at`th of its step, puts a use of a component
// in place of a layer whose place another use of the step takes too: the same layer, or one that
// holds it, as the end of a kept step removes each layer whose place a use took, and can't remove a
// layer that it removed already, alone or with another.
function checkPlaceTaken(
  instance: Extract<Change, { change: "instance" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer } = instance;
  const twice = changes.findIndex(
    (change) => change.change === "instance" && change.layer === layer,
  );
  if (twice + 1 < at) {
    throw new Altering(
      `change ${at} puts a use of a component in place of the layer ${layer}, whose place change ${twice + 1} already gives a use of a component; put one use in place of each layer`,
    );
  }
  const holding = changes.findIndex(
    (change) =>
      change.change === "instance" && isInside(layer, layerIn(captured, change.layer).document),
  );
  if (holding === -1) return;
  const outer = (changes[holding] as Extract<Change, { change: "instance" }>).layer;
  throw new Altering(
    `change ${at} puts a use of a component in place of the layer ${layer}, which lies inside the layer ${outer} whose place change ${holding + 1} gives a use of a component, a use that takes the place of each layer inside ${outer} too; leave out the use in place of the layer ${layer} or the one in place of the layer ${outer}`,
  );
}

// Throws Altering where the change `instance`, the `at`th of its step, puts a use of a component
// in place of a frame at the top of its page, of a layer whose place another use of the step takes
// too, or of a layer whose values the component doesn't give.
function checkInstance(
  instance: Extract<Change, { change: "instance" }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { layer, component } = instance;
  const { top, document } = layerIn(captured, layer);
  if (top === layer) {
    throw new Altering(
      `change ${at} puts a use of a component in place of the frame ${layer} at the top of its page, whose look the check compares before and after the step; put uses of components in place of layers inside a frame`,
    );
  }
  checkPlaceTaken(instance, at, captured, changes);
  const unkept = unkeptByUse(document, componentLayerOf(component, at, captured, changes));
  if (unkept === undefined) return;
  throw new Altering(
    `change ${at} would change ${unkept.field} of the layer ${unkept.layer} from ${unkept.held} to ${unkept.given}, as a use of the component "${component}" gives it; put in its place a use of a component of the same values`,
  );
}

// Throws Altering where the change `joined`, the `at`th of its step, names a layer of the file
// that isn't a component set, and WrongChange where a component that it adds wouldn't be a variant
// of the set's properties, or would be one that the set holds, so that the set's variants stay
// apart.
function checkJoined(
  joined: Extract<Change, { change: "variants"; set: string }>,
  at: number,
  captured: Captured,
  changes: Change[],
): void {
  const { set, components } = joined;
  const { document } = layerIn(captured, set);
  if (document.type !== "COMPONENT_SET") {
    throw new Altering(
      `change ${at} puts components into the layer ${set}, a ${String(document.type)}, not a component set; name a component set as the design read gives it, or make one in this step`,
    );
  }
  const held = childrenOf(document).map((variant) => String(variant.name));
  const added = components.map((ref) => componentMade(ref, changes)!.name);
  const why = joinWrong(held, added);
  if (why === undefined) return;
  throw new WrongChange(
    `change ${at} of the components step puts components into the component set ${set}, but ${why}`,
  );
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
 * Gives the ids of the layers at the top of their pages that `changes` touch, where every change
 * keeps each value that the look rests on, as `captured`, the capture of the layers that
 * layersToCapture() gives, holds it, so that a step whose look would change is refused before
 * Figma makes it. `changes` name each variable and style of the file by its id, as withIds() gives
 * them. Throws Altering where a change wouldn't keep a value, and WrongChange where components
 * that join a component set of the file wouldn't be its variants; the check of each kind of
 * change, such as checkInstance(), says which it refuses.
 */
export function framesOf(changes: Change[], captured: Captured): string[] {
  changes.forEach((change, at) => {
    if (change.change === "bind") checkBind(change, at + 1, captured, changes);
    if (change.change === "text-style" || change.change === "effect-style") {
      checkMade(change, at + 1, captured, changes);
    }
    if (change.change === "component") checkComponent(change, at + 1, captured, changes);
    if (change.change === "instance") checkInstance(change, at + 1, captured, changes);
    if (change.change === "variants" && "set" in change) {
      checkJoined(change, at + 1, captured, changes);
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

// The changes that take back the use of a component that `instance` put in place of its layer,
// which `made` gives by its ref: the use removed, and the layer shown or hidden again, as `captured`
// holds it, tied again to the variable that it was tied to, where it was.
function useBackOf(
  instance: Extract<Change, { change: "instance" }>,
  captured: Captured,
  made: Record<string, string>,
): Change[] {
  const { layer } = instance;
  const { document } = layerIn(captured, layer);
  const tied = tiedIn(document, "visible");
  return [
    { change: "remove", id: made[instance.ref]! },
    tied === undefined
      ? { change: "set", layer, field: "visible", value: document.visible !== false }
      : { change: "bind", layer, field: "visible", variable: tied },
  ];
}

/**
 * Gives the changes that take back the step of `changes`, which framesOf() let through against
 * `captured`, and which made what `made` names by each ref: each field that it tied, each style
 * that it gave, and each layer whose place a use of a component took, set back, as `captured` holds
 * it, in the reverse order of the changes, with each such use removed; then each component set that
 * it made removed, with the components in it, then each other component, those that joined a set
 * of the file among them, then each style, then each variable, then each collection.
 */
export function undoOf(
  changes: Change[],
  captured: Captured,
  made: Record<string, string>,
): Change[] {
  const backward = [...changes].reverse();
  // A component that joined a set of the file is removed on its own, as the set stays.
  const inSets = new Set(
    changes.flatMap((change) =>
      change.change === "variants" && "ref" in change ? change.components : [],
    ),
  );
  const removed = (...kinds: Array<Change["change"]>): Change[] =>
    backward.flatMap((change) =>
      kinds.includes(change.change) && "ref" in change && !inSets.has(change.ref)
        ? [{ change: "remove", id: made[change.ref]! } as Change]
        : [],
    );
  const back = (change: Change): Change[] => {
    if (change.change === "bind") return [backOf(change, captured)];
    if (change.change === "instance") return useBackOf(change, captured, made);
    return change.change === "apply" ? [styleBackOf(change, captured, changes)] : [];
  };
  return [
    ...backward.flatMap(back),
    ...removed("variants"),
    ...removed("component"),
    ...removed("text-style", "effect-style"),
    ...removed("variable"),
    ...removed("collection"),
  ];
}

/**
 * Gives the changes that end the step of `changes` once it's kept: each layer removed whose place a
 * use of a component took, none where no use did.
 */
export function finishOf(changes: Change[]): Change[] {
  return changes.flatMap((change) =>
    change.change === "instance" ? [{ change: "remove", id: change.layer } as Change] : [],
  );
}
