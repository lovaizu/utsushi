// Which variable a step's change names: one that a change of the step makes, by its ref; or one of
// the file, by its id, or by its name as the design read gives it, which the read gives in place of
// an id.
import type { CapturedCollection, CapturedVariable, Change } from "../../protocol";
import type { Captured } from "../design/capture";
import { keptModesOf } from "../design";
import { tokenNameOf } from "../design/tokens";

/**
 * A variable that a change names, which neither a change of the step makes nor the file holds, or
 * which several variables of the file take as their name, named with the change and each variable.
 */
export class Unnamed extends Error {}

// The variable that `change` names, where it names one: the one it ties, or the one it stands for.
function namedBy(change: Change): string | undefined {
  if (change.change === "bind") return change.variable;
  if (change.change !== "variable") return undefined;
  const { value } = change;
  return typeof value === "object" && "alias" in value ? value.alias : undefined;
}

function refsOf(changes: Change[]): Set<string> {
  return new Set(changes.flatMap((change) => ("ref" in change ? [change.ref] : [])));
}

/** Gives whether a change of `changes` names a variable that no change of the step makes. */
export function namesFileVariable(changes: Change[]): boolean {
  const refs = refsOf(changes);
  return changes.some((change) => {
    const name = namedBy(change);
    return name !== undefined && !refs.has(name);
  });
}

function withVariable(change: Change, id: string): Change {
  if (change.change === "bind") return { ...change, variable: id };
  return { ...change, value: { alias: id } } as Change;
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

// The id of the variable of the file that `name` names in the `at`th change of its step.
function idOf(name: string, at: number, captured: Captured): string {
  if (captured.variables.some(({ id }) => id === name)) return name;
  const taking = takingName(name, captured);
  if (taking.length === 1) return taking[0]!.id;
  if (taking.length === 0) {
    throw new Unnamed(
      `change ${at} names the variable "${name}", which no change of this step makes under that ref, and which the file holds under no such name or id; name a variable as the design read names it, or make it in this step`,
    );
  }
  const each = taking.map(
    (variable) =>
      `${variable.id}, "${variable.name}" in the collection "${collectionOf(variable, captured).name}"`,
  );
  throw new Unnamed(
    `change ${at} names the variable "${name}", a name that ${taking.length} variables of the file take: ${each.join("; ")}; name the one it means by its id`,
  );
}

/**
 * Gives `changes` with each variable of the file that a change names, by its name as the design
 * read gives it, named by its id, as Figma takes it; each name that a change of the step makes
 * under its ref, and each id of the file, stay as they are. `captured` holds the file's variables.
 */
export function withIds(changes: Change[], captured: Captured): Change[] {
  const refs = refsOf(changes);
  return changes.map((change, at) => {
    const name = namedBy(change);
    if (name === undefined || refs.has(name)) return change;
    const id = idOf(name, at + 1, captured);
    return id === name ? change : withVariable(change, id);
  });
}
