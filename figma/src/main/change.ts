// How the plugin main makes a step's changes to the file: each change as Figma's Plugin API makes
// it, all of them as one step of Figma's undo, or none of them where Figma fails at one.
import type { Change, Color } from "../../../plugins/utsushi/protocol";

/** The part of Figma's Plugin API that a step's changes read and write. */
export type ChangeFigma = Pick<PluginAPI, "getNodeByIdAsync" | "commitUndo"> & {
  variables: Pick<
    VariablesAPI,
    | "createVariableCollection"
    | "createVariable"
    | "createVariableAlias"
    | "getVariableByIdAsync"
    | "getVariableCollectionByIdAsync"
    | "setBoundVariableForPaint"
  >;
};

// What takes a change back, where a later change of the same step fails.
type Undo = () => void;

// The ids of what the step made so far, by the ref of the change that made it.
type Made = Map<string, string>;

const PAINT_FIELD = /^(fills|strokes)\/(\d+)$/;

type Painted = SceneNode & { fills: Paint[]; strokes: Paint[] };
type Numbered = SceneNode & Record<string, unknown> & Pick<FrameNode, "setBoundVariable">;

async function variableOf(figma: ChangeFigma, made: Made, name: string): Promise<Variable> {
  const variable = await figma.variables.getVariableByIdAsync(made.get(name) ?? name);
  if (variable === null) throw new Error(`no variable is made or held under "${name}"`);
  return variable;
}

async function layerOf(figma: ChangeFigma, id: string): Promise<SceneNode> {
  const node = await figma.getNodeByIdAsync(id);
  if (node === null || node.type === "PAGE" || node.type === "DOCUMENT") {
    throw new Error(`the file holds no layer of the id ${id}`);
  }
  return node as SceneNode;
}

// Has `write` give the paint of `layer` at `field` its new form, and gives what puts it back.
function repaint(layer: SceneNode, field: string, write: (paint: SolidPaint) => SolidPaint): Undo {
  const [, list, at] = PAINT_FIELD.exec(field)!;
  const painted = layer as Painted;
  const key = list as "fills" | "strokes";
  const before = painted[key];
  const paints = [...before];
  paints[Number(at)] = write(paints[Number(at)] as SolidPaint);
  painted[key] = paints;
  return () => void (painted[key] = before);
}

// Ties or unties the number of `layer` at `field`, and gives what puts it back as it was, tied
// again to the variable of the file that it was tied to, where it was.
async function renumber(
  figma: ChangeFigma,
  layer: SceneNode,
  field: string,
  write: (node: Numbered) => void,
): Promise<Undo> {
  const node = layer as Numbered;
  const key = field as VariableBindableNodeField;
  const value = node[field];
  const tied = (node.boundVariables as Record<string, VariableAlias | undefined>)[field];
  const variable = tied === undefined ? null : await figma.variables.getVariableByIdAsync(tied.id);
  write(node);
  return () => {
    node.setBoundVariable(key, null);
    node[field] = value;
    if (variable !== null) node.setBoundVariable(key, variable);
  };
}

async function bind(figma: ChangeFigma, made: Made, change: Extract<Change, { change: "bind" }>) {
  const layer = await layerOf(figma, change.layer);
  const variable = await variableOf(figma, made, change.variable);
  if (PAINT_FIELD.test(change.field)) {
    return repaint(layer, change.field, (paint) =>
      figma.variables.setBoundVariableForPaint(paint, "color", variable),
    );
  }
  return renumber(figma, layer, change.field, (node) =>
    node.setBoundVariable(change.field as VariableBindableNodeField, variable),
  );
}

async function set(figma: ChangeFigma, change: Extract<Change, { change: "set" }>) {
  const layer = await layerOf(figma, change.layer);
  if (PAINT_FIELD.test(change.field)) {
    const { r, g, b, a } = change.value as Color;
    return repaint(layer, change.field, (paint) => ({
      ...figma.variables.setBoundVariableForPaint(paint, "color", null),
      color: { r, g, b },
      opacity: a,
    }));
  }
  return renumber(figma, layer, change.field, (node) => {
    node.setBoundVariable(change.field as VariableBindableNodeField, null);
    node[change.field] = change.value;
  });
}

async function makeVariable(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "variable" }>,
): Promise<Undo> {
  const collectionId = made.get(change.collection) ?? change.collection;
  const collection = await figma.variables.getVariableCollectionByIdAsync(collectionId);
  if (collection === null) {
    throw new Error(`no collection is made or held under "${change.collection}"`);
  }
  const variable = figma.variables.createVariable(change.name, collection, change.type);
  const { value } = change;
  const given =
    typeof value === "object" && "alias" in value
      ? figma.variables.createVariableAlias(await variableOf(figma, made, value.alias))
      : value;
  for (const { modeId } of collection.modes) variable.setValueForMode(modeId, given);
  variable.scopes = change.scopes as VariableScope[];
  made.set(change.ref, variable.id);
  return () => variable.remove();
}

async function remove(figma: ChangeFigma, id: string): Promise<Undo> {
  const found =
    (await figma.variables.getVariableByIdAsync(id)) ??
    (await figma.variables.getVariableCollectionByIdAsync(id));
  if (found === null) throw new Error(`the file holds no variable or collection of the id ${id}`);
  found.remove();
  // Figma makes nothing removed again; a step that removes takes back a step that made it.
  return () => undefined;
}

async function make(figma: ChangeFigma, made: Made, change: Change): Promise<Undo> {
  if (change.change === "collection") {
    const collection = figma.variables.createVariableCollection(change.name);
    made.set(change.ref, collection.id);
    return () => collection.remove();
  }
  if (change.change === "variable") return makeVariable(figma, made, change);
  if (change.change === "bind") return bind(figma, made, change);
  if (change.change === "set") return set(figma, change);
  return remove(figma, change.id);
}

/**
 * Makes `changes` in their order, as protocol's Change gives each, and gives the id of each
 * collection and variable made, by its ref: a ref that a change of the same step made names what it
 * made, and any other names the id of a collection or a variable of the file. Closes Figma's undo
 * before the first change and after the last, so that the designer takes the step back with one
 * undo. Where Figma throws at a change, or a change names a layer, a collection, or a variable that
 * isn't there, takes back each change made before it, last first, but a removal, which Figma can't
 * make again, and throws that error.
 */
export async function changedOf(
  figma: ChangeFigma,
  changes: Change[],
): Promise<{ made: Record<string, string> }> {
  const made: Made = new Map();
  const undos: Undo[] = [];
  figma.commitUndo();
  try {
    for (const change of changes) undos.push(await make(figma, made, change));
  } catch (error) {
    for (const undo of undos.reverse()) undo();
    throw error;
  }
  figma.commitUndo();
  return { made: Object.fromEntries(made) };
}
