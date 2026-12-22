// Which variable, collection, or style a step's change names: one that a change of the step makes,
// by its ref; or one of the file, by its id, or by its name as the design read gives it.
import type { CapturedCollection, CapturedVariable, Change } from "../../protocol";
import type { Captured } from "../design/capture";
import { keptModesOf } from "../design";
import { tokenNameOf } from "../design/tokens";

/**
 * A variable, a collection, or a style that a change names, which neither a change of the step
 * makes nor the file holds, or which several of the file take as their name, named with the change
 * and each.
 */
export class Unnamed extends Error {}

// The variables that `change` names: the one it ties, the one it stands for, or those that a text
// style's fields take.
function variablesNamedBy(change: Change): string[] {
  if (change.change === "bind") return [change.variable];
  if (change.change === "text-style") return Object.values(change.variables);
  if (change.change !== "variable") return [];
  const { value } = change;
  return typeof value === "object" && "alias" in value ? [value.alias] : [];
}

function refsOf(changes: Change[]): Set<string> {
  return new Set(changes.flatMap((change) => ("ref" in change ? [change.ref] : [])));
}

// The collection that `change` names, where it makes a variable, and the style, where it gives one.
function othersNamedBy(change: Change): string[] {
  if (change.change === "variable") return [change.collection];
  return change.change === "apply" ? [change.style] : [];
}

/**
 * Gives whether a change of `changes` names a variable, a collection, or a style that no change of
 * the step makes.
 */
export function namesFileOwn(changes: Change[]): boolean {
  const refs = refsOf(changes);
  return changes.some((change) =>
    [...variablesNamedBy(change), ...othersNamedBy(change)].some((name) => !refs.has(name)),
  );
}

function collectionOf(variable: CapturedVariable, captured: Captured): CapturedCollection {
  return captured.collections.find(({ id }) => id === variable.variableCollectionId)!;
}

// The variables of the file that the read names `name`: by Figma's name of each, or by the name of
// the token that it gives its value to.
function takingName(name: string, captured: Captured): CapturedVariable[] {
  const modes = keptModesOf(captured.modes, []);
  return captured.variables.filter(
    (variable) =>
      variable.name === name ||
      tokenNameOf(variable, collectionOf(variable, captured), modes) === name,
  );
}

// What the file holds of one kind, which a change names: the kind's name, and each of the file
// that a name names, by its id.
type Kind = { kind: string; taking: (name: string) => Array<{ id: string; text: string }> };

// The id of what of the kind `kind` the file holds under `name`, which the `at`th change names.
function idIn({ kind, taking }: Kind, name: string, at: number, ids: string[]): string {
  if (ids.includes(name)) return name;
  const found = taking(name);
  if (found.length === 1) return found[0]!.id;
  if (found.length === 0) {
    throw new Unnamed(
      `change ${at} names the ${kind} "${name}", which no change of this step makes under that ref, and which the file holds under no such name or id; name a ${kind} as the design read names it, or make it in this step`,
    );
  }
  throw new Unnamed(
    `change ${at} names the ${kind} "${name}", a name that ${found.length} ${kind}s of the file take: ${found.map(({ text }) => text).join("; ")}; name the one it means by its id`,
  );
}

// What the file holds of each kind that a change names, and the id of each.
function kindsOf(captured: Captured) {
  const variable: Kind = {
    kind: "variable",
    taking: (name) =>
      takingName(name, captured).map((each) => ({
        id: each.id,
        text: `${each.id}, "${each.name}" in the collection "${collectionOf(each, captured).name}"`,
      })),
  };
  const collection: Kind = {
    kind: "collection",
    taking: (name) =>
      captured.collections.filter((each) => each.name === name).map(({ id }) => ({ id, text: id })),
  };
  const style: Kind = {
    kind: "style",
    taking: (name) =>
      captured.styles
        .filter((each) => each.name === name)
        .map(({ id, type }) => ({
          id,
          text: `${id}, ${type === "TEXT" ? "a text" : "an effect"} style`,
        })),
  };
  return {
    variable: (name: string, at: number) =>
      idIn(
        variable,
        name,
        at,
        captured.variables.map(({ id }) => id),
      ),
    collection: (name: string, at: number) =>
      idIn(
        collection,
        name,
        at,
        captured.collections.map(({ id }) => id),
      ),
    style: (name: string, at: number) =>
      idIn(
        style,
        name,
        at,
        captured.styles.map(({ id }) => id),
      ),
  };
}

/**
 * Gives `changes` with each variable, collection, and style of the file that a change names, by its
 * name as the design read gives it, named by its id, as Figma takes it; each name that a change of
 * the step makes under its ref, and each id of the file, stay as they are. `captured` holds the
 * file's variables, collections, and styles.
 */
export function withIds(changes: Change[], captured: Captured): Change[] {
  const refs = refsOf(changes);
  const ids = kindsOf(captured);
  const idOf = (name: string, at: number, kind: "variable" | "collection" | "style") =>
    refs.has(name) ? name : ids[kind](name, at);
  return changes.map((change, index) => {
    const at = index + 1;
    if (change.change === "bind") {
      return { ...change, variable: idOf(change.variable, at, "variable") };
    }
    if (change.change === "text-style") {
      const variables = Object.entries(change.variables).map(([field, name]) => [
        field,
        idOf(name, at, "variable"),
      ]);
      return { ...change, variables: Object.fromEntries(variables) };
    }
    if (change.change === "apply") return { ...change, style: idOf(change.style, at, "style") };
    if (change.change !== "variable") return change;
    const { value } = change;
    const alias = typeof value === "object" && "alias" in value ? value.alias : undefined;
    const named = alias === undefined ? value : { alias: idOf(alias, at, "variable") };
    return { ...change, value: named, collection: idOf(change.collection, at, "collection") };
  });
}
