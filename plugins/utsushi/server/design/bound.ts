// Where a capture binds a variable to a value: each alias that Figma's boundVariables holds, by the
// path of the value it binds, and a value of the capture without them.
import type { CapturedStyle } from "../../protocol";
import { isJson, type Json } from "./capture";

/**
 * A variable bound to a value: the path of the value among the fields of its layer or style, such
 * as `fills/0/color`, the field that Figma binds it to, such as `color`, and the variable's id.
 */
export type Bound = { path: string; field: string; id: string };

function join(path: string, key: string | number): string {
  return path === "" ? String(key) : `${path}/${key}`;
}

/**
 * Gives the id of the variable that `value` stands for, where it's Figma's alias of a variable,
 * `{ type: "VARIABLE_ALIAS", id }`, or undefined where it's another value.
 */
export function aliasOf(value: unknown): string | undefined {
  return isJson(value) && value.type === "VARIABLE_ALIAS" && typeof value.id === "string"
    ? value.id
    : undefined;
}

// Each alias of a boundVariables object at `path`: one to a field, one to each item of a list, and
// one to each key of a map, such as the properties of a component.
function aliasesOf(bound: Json, path: string, found: Bound[]): void {
  for (const [field, value] of Object.entries(bound)) {
    const id = aliasOf(value);
    if (id !== undefined) {
      found.push({ path: join(path, field), field, id });
      continue;
    }
    const items = isJson(value) || Array.isArray(value) ? Object.entries(value) : [];
    for (const [key, item] of items) {
      const itemId = aliasOf(item);
      if (itemId !== undefined)
        found.push({ path: join(join(path, field), key), field, id: itemId });
    }
  }
}

function walk(value: unknown, path: string, found: Bound[]): void {
  if (Array.isArray(value)) {
    value.forEach((item, at) => walk(item, join(path, at), found));
    return;
  }
  if (!isJson(value)) return;
  for (const [key, item] of Object.entries(value)) {
    if (key === "children") continue;
    if (key === "boundVariables" && isJson(item)) aliasesOf(item, path, found);
    else walk(item, join(path, key), found);
  }
}

/**
 * Gives each variable that `value`, a layer or a style as Figma gives it, binds among its own
 * fields, in the order of its fields, and none of its children's.
 */
export function boundIn(value: Json): Bound[] {
  const found: Bound[] = [];
  walk(value, "", found);
  return found;
}

/**
 * Gives each variable that `style` binds among its values, as boundIn() gives it, each path among
 * the style's values.
 */
export function boundInStyle(style: CapturedStyle): Bound[] {
  return boundIn({ ...style.values, boundVariables: style.boundVariables });
}

/** Gives a copy of `value` with no boundVariables at any depth. */
export function withoutBound(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutBound);
  if (!isJson(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "boundVariables")
      .map(([key, item]) => [key, withoutBound(item)]),
  );
}
