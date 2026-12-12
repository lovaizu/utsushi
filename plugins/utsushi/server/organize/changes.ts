// The form of the changes that each kind of step takes from Claude Code: which changes a step of
// each kind holds, and the fields of each.
import { TEXT_FIELDS, type Change, type Color, type Step } from "../../protocol";
import { isJson, type Json } from "../design/capture";
import { SCOPES } from "../design/tokens";

/** A change that doesn't take the form of its step's changes, named with the form that it takes. */
export class WrongChange extends Error {}

/** The paint whose color a `bind` ties to a variable: `fills/<index>` or `strokes/<index>`. */
export const PAINT_FIELD = /^(fills|strokes)\/(0|[1-9][0-9]*)$/;

/**
 * The fields of a layer whose number a `bind` of a variables step ties to a variable, by Figma's
 * names. A field of a text's font, such as its size, goes with the text styles, as changing it
 * takes the font loaded.
 */
export const NUMBER_FIELDS = [
  "itemSpacing",
  "counterAxisSpacing",
  "paddingLeft",
  "paddingRight",
  "paddingTop",
  "paddingBottom",
  "topLeftRadius",
  "topRightRadius",
  "bottomLeftRadius",
  "bottomRightRadius",
  "strokeWeight",
  "strokeTopWeight",
  "strokeRightWeight",
  "strokeBottomWeight",
  "strokeLeftWeight",
  "opacity",
] as const;

const TYPES = ["COLOR", "FLOAT", "STRING"] as const;

type Reader = (given: Json, wrong: (what: string) => WrongChange) => Change;

function textOf(given: Json, field: string, wrong: (what: string) => WrongChange): string {
  const value = given[field];
  if (typeof value !== "string" || value === "") {
    throw wrong(`its "${field}" must be a text that isn't empty`);
  }
  return value;
}

function isChannel(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}

function isColor(value: unknown): value is Color {
  return isJson(value) && [value.r, value.g, value.b, value.a].every(isChannel);
}

// Whether `value` is a value that a variable of `type` holds.
function isValueOf(type: (typeof TYPES)[number], value: unknown): boolean {
  if (type === "COLOR") return isColor(value);
  if (type === "FLOAT") return typeof value === "number" && Number.isFinite(value);
  return typeof value === "string";
}

function isAlias(value: unknown): value is { alias: string } {
  return isJson(value) && typeof value.alias === "string" && value.alias !== "";
}

const readCollection: Reader = (given, wrong) => ({
  change: "collection",
  ref: textOf(given, "ref", wrong),
  name: textOf(given, "name", wrong),
});

const readVariable: Reader = (given, wrong) => {
  const { type, value, scopes } = given;
  if (!TYPES.includes(type as (typeof TYPES)[number])) {
    throw wrong(`its "type" must be one of ${TYPES.join(", ")}`);
  }
  const typed = type as (typeof TYPES)[number];
  if (!isAlias(value) && !isValueOf(typed, value)) {
    throw wrong(
      `its "value" must be a value of its type ${typed}, such as { "r": 1, "g": 1, "b": 1, "a": 1 } for COLOR, or { "alias": <the variable it stands for> }`,
    );
  }
  if (!Array.isArray(scopes) || !scopes.every((scope) => Object.hasOwn(SCOPES, scope))) {
    throw wrong(`its "scopes" must be a list of the scopes ${Object.keys(SCOPES).join(", ")}`);
  }
  return {
    change: "variable",
    ref: textOf(given, "ref", wrong),
    collection: textOf(given, "collection", wrong),
    name: textOf(given, "name", wrong),
    type: typed,
    value: value as Color | number | string | { alias: string },
    scopes,
  };
};

const readBind: Reader = (given, wrong) => {
  const field = given.field;
  if (
    typeof field !== "string" ||
    !(PAINT_FIELD.test(field) || (NUMBER_FIELDS as readonly string[]).includes(field))
  ) {
    throw wrong(
      `its "field" must be fills/<index>, strokes/<index>, or one of ${NUMBER_FIELDS.join(", ")}`,
    );
  }
  return {
    change: "bind",
    layer: textOf(given, "layer", wrong),
    field,
    variable: textOf(given, "variable", wrong),
  };
};

// The variables that a text style's fields take, by the field, as `given` holds them, none where
// it holds none.
function textVariablesOf(given: Json, wrong: (what: string) => WrongChange) {
  const variables = given.variables ?? {};
  const isTied = ([field, variable]: [string, unknown]) =>
    (TEXT_FIELDS as readonly string[]).includes(field) &&
    typeof variable === "string" &&
    variable !== "";
  if (!isJson(variables) || !Object.entries(variables).every(isTied)) {
    throw wrong(
      `its "variables" must map fields of ${TEXT_FIELDS.join(", ")} each to the variable it ties`,
    );
  }
  return variables as Record<string, string>;
}

const readTextStyle: Reader = (given, wrong) => ({
  change: "text-style",
  ref: textOf(given, "ref", wrong),
  name: textOf(given, "name", wrong),
  layer: textOf(given, "layer", wrong),
  variables: textVariablesOf(given, wrong),
});

const readEffectStyle: Reader = (given, wrong) => ({
  change: "effect-style",
  ref: textOf(given, "ref", wrong),
  name: textOf(given, "name", wrong),
  layer: textOf(given, "layer", wrong),
});

const readApply: Reader = (given, wrong) => ({
  change: "apply",
  layer: textOf(given, "layer", wrong),
  style: textOf(given, "style", wrong),
});

// The changes that each kind of step takes, by the name in their field "change".
const READERS: Record<Step, Record<string, Reader>> = {
  variables: { collection: readCollection, variable: readVariable, bind: readBind },
  styles: { "text-style": readTextStyle, "effect-style": readEffectStyle, apply: readApply },
  // TODO(rn@ccpm): the changes of a components step, which make each component once with every
  // variant and tie its uses to it, as task 019 makes them.
  components: {},
};

function refOf(change: Change): string | undefined {
  return "ref" in change ? change.ref : undefined;
}

/**
 * Gives the changes `given` of a step of the kind `step`, as Claude Code gave them, in their order:
 * for a variables step, each a `collection`, a `variable`, or a `bind` of the protocol's Change,
 * and for a styles step, each a `text-style`, an `effect-style`, or an `apply`, with no field
 * besides, a `text-style` that ties no variable holding `variables` as an empty map. Throws WrongChange, naming the change by its place and the form that it
 * takes, where a change isn't one that the step takes, where a field of it is missing or out of
 * its form, or where two changes make what one ref names.
 */
export function changesOf(step: Step, given: unknown[]): Change[] {
  const readers = READERS[step];
  const kinds = Object.keys(readers);
  const changes = given.map((each, at) => {
    const wrong = (what: string) =>
      new WrongChange(`change ${at + 1} of the ${step} step: ${what}`);
    const kind = isJson(each) ? each.change : undefined;
    const reader =
      typeof kind === "string" && Object.hasOwn(readers, kind) ? readers[kind] : undefined;
    if (reader === undefined) {
      throw wrong(
        kinds.length === 0
          ? `a ${step} step takes no change yet`
          : `its "change" must be one of ${kinds.join(", ")}`,
      );
    }
    return reader(each as Json, wrong);
  });
  const refs = changes.map(refOf).filter((ref) => ref !== undefined);
  const twice = refs.find((ref, at) => refs.indexOf(ref) !== at);
  if (twice !== undefined) {
    throw new WrongChange(
      `two changes of the ${step} step make the ref "${twice}"; give each its own`,
    );
  }
  return changes;
}
