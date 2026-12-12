// The values that the file's look rests on: the value of each field of a layer that a step ties to
// a variable, as Figma's export holds it, and the value that a variable gives a layer.
import type { CapturedCollection, CapturedVariable, Change, Color } from "../../protocol";
import { aliasOf } from "../design/bound";
import { isJson, type Json } from "../design/capture";
import { PAINT_FIELD } from "./changes";

/** A value that a field of a layer holds or a variable gives. */
export type Value = Color | number | string;

// The value of each field that Figma's REST API leaves out of a layer where it holds its default.
const DEFAULTS: Record<string, number> = {
  itemSpacing: 0,
  counterAxisSpacing: 0,
  paddingLeft: 0,
  paddingRight: 0,
  paddingTop: 0,
  paddingBottom: 0,
  opacity: 1,
};

// The place of each corner in the REST API's rectangleCornerRadii.
const CORNERS = ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"];

// The side of each stroke weight in the REST API's individualStrokeWeights.
const SIDES: Record<string, string> = {
  strokeTopWeight: "top",
  strokeRightWeight: "right",
  strokeBottomWeight: "bottom",
  strokeLeftWeight: "left",
};

// The paint of `layer` that `field` names, such as fills/0.
function paintIn(layer: Json, field: string): Json | undefined {
  const [, list, at] = PAINT_FIELD.exec(field)!;
  const paints = layer[list!];
  const paint = Array.isArray(paints) ? paints[Number(at)] : undefined;
  return isJson(paint) ? paint : undefined;
}

function numberOf(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

// The number of the field `field` of `layer`, by Figma's REST API.
function numberIn(layer: Json, field: string): number | undefined {
  const corner = CORNERS.indexOf(field);
  if (corner >= 0) {
    const radii = layer.rectangleCornerRadii;
    return numberOf(Array.isArray(radii) ? radii[corner] : (layer.cornerRadius ?? 0));
  }
  if (field in SIDES) {
    const sides = layer.individualStrokeWeights;
    return numberOf(isJson(sides) ? sides[SIDES[field]!] : layer.strokeWeight);
  }
  return numberOf(layer[field] ?? DEFAULTS[field]);
}

/**
 * Gives the value of the field `field` of the layer `layer`, as Figma's export in the shape of its
 * REST API holds it: for a paint, `fills/<index>` or `strokes/<index>`, its color, with an alpha of
 * the color's alpha times the paint's opacity; for a field of a number, its number, taking the
 * value that the REST API leaves out where it holds its default. Gives undefined where the layer
 * holds no such value, as a paint that isn't solid, or a field that the layer doesn't have.
 */
export function valueIn(layer: Json, field: string): Value | undefined {
  if (!PAINT_FIELD.test(field)) return numberIn(layer, field);
  const paint = paintIn(layer, field);
  if (paint?.type !== "SOLID" || !isJson(paint.color)) return undefined;
  const { r, g, b, a } = paint.color as Color;
  return { r, g, b, a: a * ((paint.opacity as number | undefined) ?? 1) };
}

/**
 * Gives the id of the variable that the layer `layer` ties to its field `field`, as valueIn() names
 * the field, or undefined where it ties none.
 */
export function tiedIn(layer: Json, field: string): string | undefined {
  if (PAINT_FIELD.test(field)) {
    const bound = paintIn(layer, field)?.boundVariables;
    return isJson(bound) ? aliasOf(bound.color) : undefined;
  }
  const bound = layer.boundVariables;
  return isJson(bound) ? aliasOf(bound[field]) : undefined;
}

/** The variables that a step's changes may name: those that the file holds, and the step's own. */
export type Variables = {
  variables: CapturedVariable[];
  collections: CapturedCollection[];
  changes: Change[];
};

/** A variable of the file that lies in a collection that the file doesn't hold. */
export type Uncollected = { uncollected: CapturedVariable };

// The value that the variable `name` holds, or the variable it stands for, by `{ alias }`: a
// variable that the step makes, by its ref, or else one of the file, by its id, in its
// collection's first Figma mode, which Figma takes where a layer names no mode.
function heldBy(name: string, { variables, collections, changes }: Variables): unknown {
  const made = changes.find((change) => change.change === "variable" && change.ref === name);
  if (made?.change === "variable") return made.value;
  const variable = variables.find(({ id }) => id === name);
  if (variable === undefined) return undefined;
  const collection = collections.find(({ id }) => id === variable.variableCollectionId);
  if (collection === undefined) return { uncollected: variable } satisfies Uncollected;
  const value = variable.valuesByMode[collection.modes[0]!.modeId];
  const alias = aliasOf(value);
  return alias === undefined ? value : { alias };
}

/**
 * Gives the value that the variable `name` gives a layer, following each variable that it stands
 * for: a variable that a change of `known` makes, by its ref, or one of the file, by its id, in its
 * collection's first Figma mode. Gives Uncollected where it or a variable that it stands for lies
 * in a collection that the file doesn't hold, and undefined where no variable of `known` takes the
 * name, or where the variables stand for each other in a loop.
 */
export function valueOfVariable(name: string, known: Variables): Value | Uncollected | undefined {
  const seen = new Set<string>();
  let value = heldBy(name, known);
  for (let at = name; isJson(value) && typeof value.alias === "string";) {
    if (seen.has(at)) return undefined;
    seen.add(at);
    at = value.alias;
    value = heldBy(at, known);
  }
  return value as Value | Uncollected | undefined;
}

/**
 * Gives whether `a` and `b` are the same value: the same number, or the same channels of a color,
 * each as Figma keeps it, in 32 bits; or the same text.
 */
export function isSameValue(a: Value, b: Value): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.fround(a) === Math.fround(b);
  if (typeof a === "object" && typeof b === "object") {
    const channels = ["r", "g", "b", "a"] as const;
    return channels.every((channel) => Math.fround(a[channel]) === Math.fround(b[channel]));
  }
  return a === b;
}
