// How the plugin main makes a step's changes to the file: each change as Figma's Plugin API makes
// it, all of them in one step of Figma's undo, or none of them where Figma fails at one or lacks a
// font that one needs.
import type { Answers, Change, Color, UndoPart } from "../../../plugins/utsushi/protocol";

/** The part of Figma's Plugin API that a step's changes read and write. */
export type ChangeFigma = Pick<
  PluginAPI,
  | "getNodeByIdAsync"
  | "commitUndo"
  | "createTextStyle"
  | "createEffectStyle"
  | "getStyleByIdAsync"
  | "listAvailableFontsAsync"
  | "loadFontAsync"
  | "createComponentFromNode"
  | "combineAsVariants"
> & {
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
type Undo = () => void | Promise<void>;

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

// The layer of the id `id`, where the file holds one.
async function layerIfAny(figma: ChangeFigma, id: string): Promise<SceneNode | null> {
  const node = await figma.getNodeByIdAsync(id);
  return node === null || node.type === "PAGE" || node.type === "DOCUMENT" ? null : node;
}

async function layerOf(figma: ChangeFigma, id: string): Promise<SceneNode> {
  const node = await layerIfAny(figma, id);
  if (node === null) throw new Error(`the file holds no layer of the id ${id}`);
  return node;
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

// Has `fill` give the style `style`, just made, its values, and gives what removes it; removes it
// where Figma fails at a value.
function filled(style: BaseStyle, fill: () => void): Undo {
  try {
    fill();
  } catch (error) {
    style.remove();
    throw error;
  }
  return () => style.remove();
}

async function makeTextStyle(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "text-style" }>,
): Promise<Undo> {
  const text = (await layerOf(figma, change.layer)) as TextNode;
  const tied = await Promise.all(
    Object.entries(change.variables).map(
      async ([field, name]) => [field, await variableOf(figma, made, name)] as const,
    ),
  );
  const style = figma.createTextStyle();
  made.set(change.ref, style.id);
  return filled(style, () => {
    style.name = change.name;
    style.fontName = text.fontName as FontName;
    style.fontSize = text.fontSize as number;
    style.lineHeight = text.lineHeight as LineHeight;
    style.letterSpacing = text.letterSpacing as LetterSpacing;
    style.paragraphSpacing = text.paragraphSpacing as number;
    style.paragraphIndent = text.paragraphIndent as number;
    style.textCase = text.textCase as TextCase;
    style.textDecoration = text.textDecoration as TextDecoration;
    style.leadingTrim = text.leadingTrim as LeadingTrim;
    style.listSpacing = text.listSpacing as number;
    style.hangingPunctuation = text.hangingPunctuation;
    style.hangingList = text.hangingList;
    style.textWrapStyle = text.textWrapStyle as TextWrapStyle;
    for (const [field, variable] of tied) {
      style.setBoundVariable(field as VariableBindableTextField, variable);
    }
  });
}

async function makeEffectStyle(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "effect-style" }>,
): Promise<Undo> {
  const layer = (await layerOf(figma, change.layer)) as FrameNode;
  const style = figma.createEffectStyle();
  made.set(change.ref, style.id);
  return filled(style, () => {
    style.name = change.name;
    style.effects = layer.effects;
  });
}

// Gives `layer` the style of the id `id` of the type `type`, the empty id leaving it with none, and
// gives what gives it back the style it had.
async function restyle(layer: SceneNode, type: "TEXT" | "EFFECT", id: string): Promise<Undo> {
  if (type === "TEXT") {
    const text = layer as TextNode;
    const before = text.textStyleId as string;
    await text.setTextStyleIdAsync(id);
    return () => text.setTextStyleIdAsync(before);
  }
  const node = layer as FrameNode;
  const before = node.effectStyleId;
  await node.setEffectStyleIdAsync(id);
  return () => node.setEffectStyleIdAsync(before);
}

async function styleOf(figma: ChangeFigma, made: Made, name: string): Promise<BaseStyle> {
  const style = await figma.getStyleByIdAsync(made.get(name) ?? name);
  if (style === null) throw new Error(`no style is made or held under "${name}"`);
  return style;
}

async function apply(figma: ChangeFigma, made: Made, change: Extract<Change, { change: "apply" }>) {
  const layer = await layerOf(figma, change.layer);
  const style = await styleOf(figma, made, change.style);
  return restyle(layer, style.type === "TEXT" ? "TEXT" : "EFFECT", style.id);
}

// The space between the layers of a page and a component made beside them, in pixels.
const BESIDE = 100;

// The page that holds `layer`, and the layer at the top of that page that holds it.
function placeOf(layer: SceneNode): { page: PageNode; top: SceneNode } {
  let top: BaseNode = layer;
  while (top.parent !== null && top.parent.type !== "PAGE") top = top.parent;
  return { page: top.parent as PageNode, top: top as SceneNode };
}

async function makeComponent(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "component" }>,
): Promise<Undo> {
  const layer = await layerOf(figma, change.layer);
  const { page, top } = placeOf(layer);
  const right = Math.max(...page.children.map((each) => each.x + each.width));
  const copy = layer.clone();
  page.appendChild(copy);
  copy.x = right + BESIDE;
  copy.y = top.y;
  const component = figma.createComponentFromNode(copy);
  component.name = change.name;
  made.set(change.ref, component.id);
  return () => {
    // A component set that a later change made and took back removed the component with it.
    if (!component.removed) component.remove();
  };
}

async function componentOf(figma: ChangeFigma, made: Made, name: string): Promise<ComponentNode> {
  const node = await figma.getNodeByIdAsync(made.get(name) ?? name);
  if (node?.type !== "COMPONENT") throw new Error(`no component is made or held under "${name}"`);
  return node;
}

async function makeVariants(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "variants" }>,
): Promise<Undo> {
  const components = await Promise.all(
    change.components.map((name) => componentOf(figma, made, name)),
  );
  if ("set" in change) {
    const held = await figma.getNodeByIdAsync(change.set);
    if (held?.type !== "COMPONENT_SET") {
      throw new Error(`the file holds no component set of the id ${change.set}`);
    }
    for (const component of components) held.appendChild(component);
    // Each component's own undo, which comes later in the reverse order, takes it out of the set.
    return () => undefined;
  }
  const set = figma.combineAsVariants(components, placeOf(components[0]!).page);
  set.name = change.name;
  made.set(change.ref, set.id);
  return () => set.remove();
}

// Gives `used` the place of `layer` in its parent `parent`: its name, its rotation, its position
// where Auto Layout doesn't place it, its size, its sizing, its constraints, and whether it shows.
function placed(used: InstanceNode, layer: FrameNode, parent: BaseNode & ChildrenMixin): void {
  const isAutoLayout = "layoutMode" in parent && parent.layoutMode !== "NONE";
  used.name = layer.name;
  if (isAutoLayout) used.layoutPositioning = layer.layoutPositioning;
  used.rotation = layer.rotation;
  if (!isAutoLayout || layer.layoutPositioning === "ABSOLUTE") {
    used.x = layer.x;
    used.y = layer.y;
  }
  used.resize(layer.width, layer.height);
  used.layoutSizingHorizontal = layer.layoutSizingHorizontal;
  used.layoutSizingVertical = layer.layoutSizingVertical;
  used.constraints = layer.constraints;
  used.visible = layer.visible;
}

// Gives each text in `used` the characters of the text in the same place in `layer`.
function retyped(layer: SceneNode, used: SceneNode): void {
  if (layer.type === "TEXT" && used.type === "TEXT") {
    if (used.characters !== layer.characters) used.characters = layer.characters;
    return;
  }
  if (!("children" in layer) || !("children" in used)) return;
  layer.children.forEach((child, at) => retyped(child, used.children[at]!));
}

async function makeInstance(
  figma: ChangeFigma,
  made: Made,
  change: Extract<Change, { change: "instance" }>,
): Promise<Undo> {
  const layer = (await layerOf(figma, change.layer)) as FrameNode;
  const component = await componentOf(figma, made, change.component);
  const parent = layer.parent as BaseNode & ChildrenMixin;
  const used = component.createInstance();
  parent.insertChild(
    parent.children.findIndex((child) => child.id === layer.id),
    used,
  );
  const shows = layer.visible;
  try {
    placed(used, layer, parent);
    retyped(layer, used);
  } catch (error) {
    used.remove();
    throw error;
  }
  // The layer stays, hidden, until the step is kept, so that a step taken back shows it again.
  layer.visible = false;
  made.set(change.ref, used.id);
  return () => {
    used.remove();
    layer.visible = shows;
  };
}

async function remove(figma: ChangeFigma, id: string): Promise<Undo> {
  const found =
    (await figma.variables.getVariableByIdAsync(id)) ??
    (await figma.variables.getVariableCollectionByIdAsync(id)) ??
    (await figma.getStyleByIdAsync(id)) ??
    (await layerIfAny(figma, id));
  if (found === null) {
    throw new Error(`the file holds no variable, collection, style, or layer of the id ${id}`);
  }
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
  if (change.change === "text-style") return makeTextStyle(figma, made, change);
  if (change.change === "effect-style") return makeEffectStyle(figma, made, change);
  if (change.change === "apply") return apply(figma, made, change);
  if (change.change === "detach")
    return restyle(await layerOf(figma, change.layer), change.type, "");
  if (change.change === "component") return makeComponent(figma, made, change);
  if (change.change === "variants") return makeVariants(figma, made, change);
  if (change.change === "instance") return makeInstance(figma, made, change);
  return remove(figma, change.id);
}

// The text of the id `id`, where the file holds one.
async function textOf(figma: ChangeFigma, id: string): Promise<TextNode | undefined> {
  const node = await figma.getNodeByIdAsync(id);
  return node?.type === "TEXT" ? node : undefined;
}

// What `change` needs loaded: the text whose fonts it changes, and the font of the text style of
// the file that it gives a text; `madeText` holds whether each style that the step makes is a text
// style, by its ref.
async function needsOf(
  figma: ChangeFigma,
  change: Change,
  madeText: Map<string, boolean>,
): Promise<{ text?: string; font?: FontName }> {
  if (change.change === "text-style") return { text: change.layer };
  if (change.change === "detach") return change.type === "TEXT" ? { text: change.layer } : {};
  if (change.change !== "apply") return {};
  if (madeText.has(change.style)) return madeText.get(change.style) ? { text: change.layer } : {};
  const style = await figma.getStyleByIdAsync(change.style);
  if (style?.type !== "TEXT") return {};
  return { text: change.layer, font: (style as TextStyle).fontName };
}

// The fonts of the text `text`: an empty text holds the one font that it gives each character typed
// in it, as Figma throws for an empty range.
function fontsIn(text: TextNode): FontName[] {
  if (text.characters.length === 0) return [text.fontName as FontName];
  return text.getRangeAllFontNames(0, text.characters.length);
}

// Each text in the layer of the id `id`, the layer itself included, none where the file holds no
// such layer.
async function textsIn(figma: ChangeFigma, id: string): Promise<TextNode[]> {
  const node = await figma.getNodeByIdAsync(id);
  if (node?.type === "TEXT") return [node];
  return node !== null && "findAllWithCriteria" in node
    ? node.findAllWithCriteria({ types: ["TEXT"] })
    : [];
}

// The fonts that `changes` need loaded, as Figma changes a text only with each of its fonts loaded:
// those of each text that a text style is made of, given, or taken from, of each text style of the
// file that a text is given, and of each text in a layer in whose place a use of a component takes
// the text's characters.
async function fontsOf(figma: ChangeFigma, changes: Change[]): Promise<FontName[]> {
  const fonts: FontName[] = [];
  const madeText = new Map<string, boolean>();
  for (const change of changes) {
    if (change.change === "instance") {
      fonts.push(...(await textsIn(figma, change.layer)).flatMap(fontsIn));
      continue;
    }
    if (change.change === "text-style" || change.change === "effect-style") {
      madeText.set(change.ref, change.change === "text-style");
    }
    const { text, font } = await needsOf(figma, change, madeText);
    if (font !== undefined) fonts.push(font);
    const node = text === undefined ? undefined : await textOf(figma, text);
    if (node !== undefined) fonts.push(...fontsIn(node));
  }
  return fonts;
}

function fontNameOf({ family, style }: FontName): string {
  return `${family} ${style}`;
}

// Loads each font of `fonts`, once each, and gives the name of each that Figma lacks, loading none
// where it lacks any.
async function fontsMissingIn(figma: ChangeFigma, fonts: FontName[]): Promise<string[]> {
  if (fonts.length === 0) return [];
  const needed = new Map(fonts.map((font) => [fontNameOf(font), font]));
  const available = new Set(
    (await figma.listAvailableFontsAsync()).map(({ fontName }) => fontNameOf(fontName)),
  );
  const missing = [...needed.keys()].filter((name) => !available.has(name));
  if (missing.length === 0) {
    await Promise.all([...needed.values()].map((font) => figma.loadFontAsync(font)));
  }
  return missing;
}

/**
 * Makes `changes` in their order, as protocol's Change gives each, and gives the id of each
 * collection, variable, style, component, component set, and use of a component made, by its ref:
 * a ref that a change of the same step made names what it made, and any other names the id of what
 * the file holds. Closes Figma's undo before the first change and after the last, so that the
 * designer takes the step back with one undo, but before the first where `undo` is `close`, and
 * after the last where it's `open`, as another ask makes the rest of the step. Where Figma lacks a
 * font that a change needs, makes no change and gives each such font by its family and style. Where
 * Figma throws at a change, or a change names a layer, a collection, a variable, a style, a
 * component, or a component set that isn't there, takes back each change made before it, last
 * first, but a removal, which Figma can't make again, and throws that error.
 */
export async function changedOf(
  figma: ChangeFigma,
  changes: Change[],
  undo?: UndoPart,
): Promise<Extract<Answers["change"], { made: unknown } | { fontsMissing: unknown }>> {
  const fontsMissing = await fontsMissingIn(figma, await fontsOf(figma, changes));
  if (fontsMissing.length > 0) return { fontsMissing };
  const made: Made = new Map();
  const undos: Undo[] = [];
  if (undo !== "close") figma.commitUndo();
  try {
    for (const change of changes) undos.push(await make(figma, made, change));
  } catch (error) {
    for (const each of undos.reverse()) await each();
    throw error;
  }
  if (undo !== "open") figma.commitUndo();
  return { made: Object.fromEntries(made) };
}
