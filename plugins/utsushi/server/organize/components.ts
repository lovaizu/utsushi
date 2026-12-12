// Which values of a layer a use of a component keeps in the layer's place, so that the organizer
// tells whether putting a use of a component in place of a layer keeps its look.
import { isJson, type Json } from "../design/capture";
import { childrenOf } from "../design/layers";
import { isSameLength } from "./styles";

/** A value that a use of a component would change in the layer it takes the place of. */
export type Unkept = { layer: string; field: string; held: string; given: string };

// The fields of Figma's export that give no look: the names and ids of layers, what a prototype
// does, how the layer exports, and how the component's properties are defined or reach a layer.
const UNSEEN = new Set([
  "id",
  "name",
  "componentPropertyDefinitions",
  "componentPropertyReferences",
  "overrides",
  "interactions",
  "transitionNodeID",
  "transitionDuration",
  "transitionEasing",
  "scrollBehavior",
  "exportSettings",
  "pluginData",
  "sharedPluginData",
]);

// The fields of the layer itself that the use takes from the layer, as the plugin main gives them:
// its place, its size, its sizing in its parent, and whether it shows.
const PLACE = new Set([
  "absoluteBoundingBox",
  "absoluteRenderBounds",
  "relativeTransform",
  "size",
  "rotation",
  "constraints",
  "layoutAlign",
  "layoutGrow",
  "layoutPositioning",
  "layoutSizingHorizontal",
  "layoutSizingVertical",
  "visible",
]);

// The boxes of a layer inside, which Figma's export gives in the page's place.
const BOXES = ["absoluteBoundingBox", "absoluteRenderBounds"];

// The value `value` as JSON writes it, each object's keys in one order.
function textOf(value: unknown): string {
  if (value === undefined) return "none";
  return JSON.stringify(value, (_, each: unknown) =>
    isJson(each)
      ? Object.fromEntries(Object.entries(each).toSorted(([a], [b]) => (a < b ? -1 : 1)))
      : each,
  );
}

// Whether the texts in `held` and in `given` hold other characters anywhere, which lays out each
// text and the layers around it otherwise, so that no box inside can be compared.
function isRetyped(held: Json, given: Json): boolean {
  if (held.type === "TEXT" && held.characters !== given.characters) return true;
  const [heldChildren, givenChildren] = [childrenOf(held), childrenOf(given)];
  return heldChildren.some((child, at) => {
    const other = givenChildren[at];
    return other !== undefined && isRetyped(child, other);
  });
}

// The box `field` of `node`, in the place of the box `origin` of the layer that holds it.
function boxOf(node: Json, field: string, origin: Json): Json | undefined {
  const box = node[field];
  if (!isJson(box)) return undefined;
  const { x, y, width, height } = box as { x: number; y: number; width: number; height: number };
  return { x: x - (origin.x as number), y: y - (origin.y as number), width, height };
}

function isSameBox(a: Json | undefined, b: Json | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  return ["x", "y", "width", "height"].every((side) =>
    isSameLength(a[side] as number, b[side] as number),
  );
}

// How the layers of a layer and of a component are compared: the box of each that holds them, and
// whether their boxes inside can be.
type Comparing = { held: Json; given: Json; boxes: boolean };

// The first box of the layer `held` inside that `given` places otherwise, or undefined.
function boxUnkept(held: Json, given: Json, comparing: Comparing): Unkept | undefined {
  for (const field of BOXES) {
    const [ofHeld, ofGiven] = [
      boxOf(held, field, comparing.held),
      boxOf(given, field, comparing.given),
    ];
    if (isSameBox(ofHeld, ofGiven)) continue;
    return { layer: String(held.id), field, held: textOf(ofHeld), given: textOf(ofGiven) };
  }
  return undefined;
}

// The first value of the layer `held`, at `depth` below the layer replaced, that `given` gives
// otherwise, and then of its layers in turn, or undefined.
function unkeptIn(
  held: Json,
  given: Json,
  depth: number,
  comparing: Comparing,
): Unkept | undefined {
  const skipped = (field: string) =>
    UNSEEN.has(field) ||
    BOXES.includes(field) ||
    field === "children" ||
    (depth === 0 && PLACE.has(field)) ||
    (held.type === "TEXT" && field === "characters");
  const typeOf = (node: Json) => (depth === 0 && node.type === "COMPONENT" ? "FRAME" : node.type);
  const fields = [...new Set([...Object.keys(held), ...Object.keys(given)])].toSorted();
  for (const field of fields.filter((each) => !skipped(each))) {
    const [a, b] = field === "type" ? [typeOf(held), typeOf(given)] : [held[field], given[field]];
    if (textOf(a) === textOf(b)) continue;
    return { layer: String(held.id), field, held: textOf(a), given: textOf(b) };
  }
  const box = depth > 0 && comparing.boxes ? boxUnkept(held, given, comparing) : undefined;
  if (box !== undefined) return box;
  const [heldChildren, givenChildren] = [childrenOf(held), childrenOf(given)];
  if (heldChildren.length !== givenChildren.length) {
    const count = ({ length }: Json[]) => (length === 1 ? "1 layer" : `${length} layers`);
    return {
      layer: String(held.id),
      field: "children",
      held: count(heldChildren),
      given: count(givenChildren),
    };
  }
  for (const [at, child] of heldChildren.entries()) {
    const unkept = unkeptIn(child, givenChildren[at]!, depth + 1, comparing);
    if (unkept !== undefined) return unkept;
  }
  return undefined;
}

/**
 * Gives the first value of the layer `held`, or of a layer in it, that a use of the component
 * `given` would change in its place, both as Figma's export holds them, with both values as JSON
 * writes them; or undefined where the use keeps each. The use takes from the layer its name, its
 * place and size in its parent, whether it shows, and the characters of its texts, so those
 * aren't compared, nor any box inside where the characters differ; a value that gives no look,
 * such as a layer's name, isn't either.
 */
export function unkeptByUse(held: Json, given: Json): Unkept | undefined {
  const box = (node: Json) =>
    isJson(node.absoluteBoundingBox) ? node.absoluteBoundingBox : { x: 0, y: 0 };
  return unkeptIn(held, given, 0, {
    held: box(held),
    given: box(given),
    boxes: !isRetyped(held, given),
  });
}
