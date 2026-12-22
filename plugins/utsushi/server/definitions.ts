// What the designer sees of each variable, style, and component that a capture holds: its value,
// which layers a change of it reaches, and which others have the same value.
import type {
  ComponentDefinition,
  Definitions,
  ShownValue,
  StyleDefinition,
  VariableDefinition,
} from "../protocol";
import type { DesignRead, FileCollection, FileVariable } from "./design";
import { aliasOf, boundIn, boundInStyle, withoutBound } from "./design/bound";
import type { Captured, Export, Json } from "./design/capture";
import { childrenOf, IMAGE_TYPES, nodesOf, styleKeysOf } from "./design/layers";
import { suffixOf, type Mode } from "./design/modes";
import { aliasesIn, byName } from "./design/tokens";

// A layer that the tree shows, with the layers of the capture whose look it stands for: itself, and,
// for one that the tree doesn't open, those inside it.
type Row = { id: string; nodes: Json[] };

function rowsOf(node: Json): Row[] {
  const id = String(node.id);
  if (node.type === "INSTANCE" || IMAGE_TYPES.has(String(node.type))) {
    return [{ id, nodes: nodesOf(node) }];
  }
  return [{ id, nodes: [node] }, ...childrenOf(node).flatMap(rowsOf)];
}

// The id of the component that the layer uses, and of its set, as a capture holds the set in place
// of its variants.
function componentIdsOf(node: Json, from: Export): string[] {
  if (typeof node.componentId !== "string") return [];
  const set = from.components[node.componentId]?.componentSetId;
  return typeof set === "string" ? [node.componentId, set] : [node.componentId];
}

// What the layer itself names of the file: variables and components by id, and styles by key.
function namedBy(node: Json, from: Export): string[] {
  return [
    ...boundIn(node).map(({ id }) => id),
    ...styleKeysOf(node, from),
    ...componentIdsOf(node, from),
  ];
}

// The ids of the variables that each variable, by its id, and each style, by its key, takes its
// values from.
function sourcesOf({ variables, styles }: Captured): Map<string, string[]> {
  return new Map([
    ...variables.map((variable) => [variable.id, aliasesIn(variable)] as const),
    ...styles.map((style) => [style.key, boundInStyle(style).map(({ id }) => id)] as const),
  ]);
}

function withSources(named: string[], sources: Map<string, string[]>): Set<string> {
  const all = new Set(named);
  // A Set's loop goes on to what's added in it, so this follows each source to its own.
  for (const each of all) for (const source of sources.get(each) ?? []) all.add(source);
  return all;
}

// The ids of the layers that a change of each variable, style, or component reaches, by the id or
// the key that namedBy() names it by.
function reachOf(captured: Captured): Map<string, string[]> {
  const sources = sourcesOf(captured);
  const reach = new Map<string, string[]>();
  for (const { json } of captured.layers) {
    for (const { id, nodes } of rowsOf(json.document)) {
      const named = nodes.flatMap((node) => namedBy(node, json));
      for (const each of withSources(named, sources)) {
        reach.set(each, [...(reach.get(each) ?? []), id]);
      }
    }
  }
  return reach;
}

// The names of the other things of `things` whose look, as `lookOf` gives it, is that of each one;
// a look of undefined is the same as none.
function twinsOf<T extends { name: string }>(
  things: T[],
  lookOf: (thing: T) => string | undefined,
): (thing: T) => string[] {
  const looks = new Map(things.map((thing) => [thing, lookOf(thing)]));
  return (thing) => {
    const look = looks.get(thing);
    if (look === undefined) return [];
    return things
      .filter((other) => other !== thing && looks.get(other) === look)
      .map(({ name }) => name);
  };
}

type Placed = FileVariable & { collection: FileCollection };

// The variable's value in the Figma mode `mode`, or in the first of its collection where that has no
// mode of the name, as Figma takes the first where a layer names no mode.
function shownIn(mode: string, variable: Placed, byId: Map<string, Placed>): ShownValue {
  const { values } = variable;
  const value = mode in values ? values[mode] : Object.values(values)[0];
  const alias = aliasOf(value);
  if (alias === undefined) return { mode, value: value as ShownValue["value"] };
  const source = byId.get(alias);
  if (source === undefined) return { mode };
  return { ...shownIn(mode, source, byId), standsFor: source.name };
}

// The look by which variables are the same: none for one that stands for another, as it shares
// that one's value on purpose, and the width or the theme that a name marks beside the value, as
// one token takes a variable for each, whose values may well be the same.
function lookOf({ type, name, values, collection }: Placed, modes: Mode[]): string | undefined {
  const held = Object.values(values);
  if (held.some((value) => aliasOf(value) !== undefined)) return undefined;
  const marked = suffixOf(name, modes) ?? suffixOf(collection.name, modes);
  return JSON.stringify([type, marked?.mode.name, held.length === 1 ? held : values]);
}

/**
 * What the file defines, as the capture `captured` and the design read `read` made of it hold it,
 * so that the designer checks what organizing made and where a change of it goes.
 */
export function definitionsOf(captured: Captured, read: DesignRead): Definitions {
  const reach = reachOf(captured);
  const layersOf = (named: string) => reach.get(named) ?? [];
  const placed = read.collections.flatMap((collection) =>
    collection.variables.map((variable) => ({ ...variable, collection })).toSorted(byName),
  );
  const byId = new Map(placed.map((variable) => [variable.id, variable]));
  const variableTwins = twinsOf(placed, (variable) => lookOf(variable, read.modes));
  const variables = placed.map((variable): VariableDefinition => ({
    id: variable.id,
    name: variable.name,
    collection: variable.collection.name,
    values: variable.collection.modes.map((mode) => shownIn(mode, variable, byId)),
    layers: layersOf(variable.id),
    same: variableTwins(variable),
  }));
  const styleTwins = twinsOf(captured.styles, ({ type, values }) =>
    JSON.stringify([type, withoutBound(values)]),
  );
  const styles = captured.styles.toSorted(byName).map((style): StyleDefinition => ({
    id: style.id,
    name: style.name,
    type: style.type,
    values: withoutBound(style.values) as StyleDefinition["values"],
    layers: layersOf(style.key),
    same: styleTwins(style),
  }));
  const components = captured.components
    .map(({ document }): ComponentDefinition => ({
      id: String(document.id),
      name: String(document.name),
      variants:
        document.type === "COMPONENT_SET"
          ? childrenOf(document).map(({ name }) => String(name))
          : [],
      layers: layersOf(String(document.id)),
    }))
    .toSorted(byName);
  return { variables, styles, components };
}
