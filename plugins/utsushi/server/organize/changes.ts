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

// The form of the id of a component or a component set of the file, as Figma gives the id of a
// layer that lies in no use of a component, such as 4:2.
const COMPONENT_ID = /^\d+:\d+$/;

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

const readComponent: Reader = (given, wrong) => ({
  change: "component",
  ref: textOf(given, "ref", wrong),
  name: textOf(given, "name", wrong),
  layer: textOf(given, "layer", wrong),
});

const readVariants: Reader = (given, wrong) => {
  const { components, set } = given;
  if (
    !Array.isArray(components) ||
    components.length === 0 ||
    !components.every((each) => typeof each === "string" && each !== "")
  ) {
    throw wrong(`its "components" must be a list of the refs of the components it puts together`);
  }
  if (set !== undefined) {
    if (typeof set === "string" && COMPONENT_ID.test(set)) {
      return { change: "variants", set, components };
    }
    throw wrong(
      `its "set" must be the id of a component set of the file, such as 4:1, as the design read gives it`,
    );
  }
  return {
    change: "variants",
    ref: textOf(given, "ref", wrong),
    name: textOf(given, "name", wrong),
    components,
  };
};

const readInstance: Reader = (given, wrong) => ({
  change: "instance",
  ref: textOf(given, "ref", wrong),
  layer: textOf(given, "layer", wrong),
  component: textOf(given, "component", wrong),
});

// The changes that each kind of step takes, by the name in their field "change".
const READERS: Record<Step, Record<string, Reader>> = {
  variables: { collection: readCollection, variable: readVariable, bind: readBind },
  styles: { "text-style": readTextStyle, "effect-style": readEffectStyle, apply: readApply },
  components: { component: readComponent, variants: readVariants, instance: readInstance },
};

// A variant's name, as Figma writes it: each property and its value, such as "Size=Large,
// State=Hover".
const VARIANT_NAME = /^[^=,]+=[^=,]+(,[^=,]+=[^=,]+)*$/;

function refOf(change: Change): string | undefined {
  return "ref" in change ? change.ref : undefined;
}

// The variant that the name `name` gives, each property by its name, or undefined where the name
// doesn't take the form of a variant's.
function variantOf(name: string): Map<string, string> | undefined {
  if (!VARIANT_NAME.test(name)) return undefined;
  const pairs = name.split(",").map((pair) => pair.split("=").map((part) => part.trim()));
  return new Map(pairs as Array<[string, string]>);
}

// Why the variants that the names `names` give can't share one component set, or undefined where
// they can.
function variantsWrong(names: string[]): string | undefined {
  const variants = names.map(variantOf);
  const unnamed = names.find((_, at) => variants[at] === undefined);
  if (unnamed !== undefined) {
    return `the component name "${unnamed}" gives no variant; name each component of a set by its variant, such as "Size=Large, State=Hover"`;
  }
  const properties = variants.map((variant) => [...variant!.keys()].toSorted().join(", "));
  const other = names.find((_, at) => properties[at] !== properties[0]);
  if (other !== undefined) {
    return `the component names "${names[0]}" and "${other}" give other properties; give each component of a set the same properties`;
  }
  const values = variants.map((variant) => [...variant!.entries()].toSorted().join(";"));
  const same = names.find((_, at) => values.indexOf(values[at]!) !== at);
  if (same !== undefined) {
    return `two components of the set give the variant "${same}"; give each its own values`;
  }
  return undefined;
}

// Why the components that the change `variants` names can't be one component set of `made`, the
// component changes of the step by their refs, where `taken` holds the components that an earlier
// set took; or undefined where they can.
function setWrong(
  variants: Extract<Change, { change: "variants" }>,
  made: Map<string, Extract<Change, { change: "component" }>>,
  taken: Set<string>,
): string | undefined {
  const named = variants.components;
  const unmade = named.find((ref) => !made.has(ref));
  if (unmade !== undefined) {
    return `its "components" names "${unmade}", which no component change of this step makes; put together only components that the step makes`;
  }
  const twice = named.find((ref, at) => taken.has(ref) || named.indexOf(ref) !== at);
  if (twice !== undefined) {
    return `the component "${twice}" takes more than one place in the component sets; put each component in one`;
  }
  return variantsWrong(named.map((ref) => made.get(ref)!.name));
}

/**
 * Gives why components of the names `added` can't join a component set of the file whose variants
 * take the names `held`, or undefined where they can.
 */
export function joinWrong(held: string[], added: string[]): string | undefined {
  const keysOf = (name: string) => [...(variantOf(name)?.keys() ?? [])].toSorted().join(", ");
  // Each name that comes this far gives the properties of an added name, so it gives a variant.
  const valuesOf = (name: string) => [...variantOf(name)!.entries()].toSorted().join(";");
  for (const name of added) {
    const other = held.find((each) => keysOf(each) !== keysOf(name));
    if (other !== undefined) {
      return `the component name "${name}" gives other properties than the set's variant "${other}"; give each component that joins a set the properties of its variants`;
    }
    const same = held.find((each) => valuesOf(each) === valuesOf(name));
    if (same !== undefined) {
      return `the component name "${name}" gives the variant that the set holds as "${same}"; give each component that joins a set values that none of its variants holds`;
    }
  }
  return undefined;
}

// Throws WrongChange where a use of a component names neither a component that the step makes nor
// the id of one, or where a set can't be made of the components it names.
function checkComponents(changes: Change[]): void {
  const made = new Map(
    changes.flatMap((change) => (change.change === "component" ? [[change.ref, change]] : [])),
  );
  const taken = new Set<string>();
  changes.forEach((change, at) => {
    const wrong = (what: string) =>
      new WrongChange(`change ${at + 1} of the components step: ${what}`);
    if (change.change === "instance") {
      if (made.has(change.component) || COMPONENT_ID.test(change.component)) return;
      throw wrong(
        `its "component" must be the ref of a component that this step makes, or the id of a component of the file, such as 4:2, as the design read gives it`,
      );
    }
    if (change.change !== "variants") return;
    const why = setWrong(change, made, taken);
    if (why !== undefined) throw wrong(why);
    for (const ref of change.components) taken.add(ref);
  });
}

/**
 * Gives the changes `given` of a step of the kind `step`, as Claude Code gave them, in their order:
 * for a variables step, each a `collection`, a `variable`, or a `bind` of the protocol's Change;
 * for a styles step, each a `text-style`, an `effect-style`, or an `apply`; and for a components
 * step, each a `component`, a `variants`, or an `instance`; with no field besides, a `text-style`
 * that ties no variable holding `variables` as an empty map, and a `variants` that names the set of
 * the file `set` holding neither `ref` nor `name`. Throws WrongChange, naming the change
 * by its place and the form that it takes, where a change isn't one that the step takes, where a
 * field of it is missing or out of its form, where two changes make what one ref names, where a use
 * of a component names neither a component that the step makes nor the id of one, or where a
 * component set names a component that the step doesn't make, takes a component that another place
 * of a set takes, or takes components whose names give no variant, other properties, or the same
 * values. Whether those components can join the set of the file that `set` names takes its
 * capture, which joinWrong() reads.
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
    if (reader === undefined) throw wrong(`its "change" must be one of ${kinds.join(", ")}`);
    return reader(each as Json, wrong);
  });
  const refs = changes.map(refOf).filter((ref) => ref !== undefined);
  const twice = refs.find((ref, at) => refs.indexOf(ref) !== at);
  if (twice !== undefined) {
    throw new WrongChange(
      `two changes of the ${step} step make the ref "${twice}"; give each its own`,
    );
  }
  checkComponents(changes);
  return changes;
}
