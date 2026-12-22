// What a layer uses of the file's variables, styles, and components, as the designer sees it beside
// the layer's condition, under the names that Claude Code gets.
import { USE_KINDS, type Use } from "../protocol";
import { STYLE_FIELDS, type ReadLayer } from "./design/layers";
import { byName, type Name } from "./design/tokens";

// What the value at `path` uses, by the name that the file gives it: a style where a style gives
// the whole field, and else a variable.
function useOf(path: string, name: Name): Use {
  const [named] = Object.values(name) as [string];
  return { kind: STYLE_FIELDS.has(path) ? "style" : "variable", name: named };
}

function namedIn(names: ReadLayer["names"]): Use[] {
  return Object.entries(names ?? {}).map(([path, name]) => useOf(path, name));
}

function byKind(a: Use, b: Use): number {
  return USE_KINDS.indexOf(a.kind) - USE_KINDS.indexOf(b.kind) || byName(a, b);
}

/**
 * What the designer sees that `layer` uses of the file, so that they know what it rests on, and
 * what a change of a variable, a style, or a component reaches.
 */
export function usesOf(layer: ReadLayer): Use[] {
  const uses = [
    ...namedIn(layer.names),
    ...(layer.changes ?? []).flatMap((change) => namedIn(change.names)),
    ...(layer.component === undefined ? [] : [{ kind: "component" as const, ...layer.component }]),
  ];
  const once = new Map(uses.map((use) => [JSON.stringify(use), use]));
  return [...once.values()].toSorted(byKind);
}
