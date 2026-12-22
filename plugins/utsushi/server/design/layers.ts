// How a layer goes in a design read: Figma's values of it under Figma's own names and units, the
// name that the file gives each value, the component and the variant that a use of a component
// uses with what it changes, and which layers go as an image that Figma draws, which pictures go as
// their own files, and which values couldn't be read.
import { boundIn, withoutBound } from "./bound";
import { isJson, type Export, type Json } from "./capture";
import type { Name, Unread } from "./tokens";

/**
 * The types of the layers whose look no value carries, which go as an image that Figma draws, as a
 * vector's path or a shape that several shapes make is no value that code writes.
 */
export const IMAGE_TYPES = new Set(["VECTOR", "BOOLEAN_OPERATION", "STAR", "REGULAR_POLYGON"]);

// The field of a layer's values that each kind of style in Figma's REST API gives.
const STYLED: Record<string, string> = {
  fill: "fills",
  fills: "fills",
  stroke: "strokes",
  strokes: "strokes",
  effect: "effects",
  effects: "effects",
  text: "style",
  grid: "layoutGrids",
};

/** The fields of a layer's values that a style gives at once, as a layer's `names` names them. */
export const STYLE_FIELDS: ReadonlySet<string> = new Set(Object.values(STYLED));

// The value of each field that Figma's export leaves out where the field holds it, as the OpenAPI
// description of Figma's REST API (openapi.yaml of @figma/rest-api-spec 0.36.0) gives its default;
// `italic` is a field of a text's style.
const DEFAULTS: Record<string, unknown> = {
  visible: true,
  opacity: 1,
  counterAxisAlignItems: "MIN",
  paddingLeft: 0,
  paddingRight: 0,
  paddingTop: 0,
  paddingBottom: 0,
  italic: false,
};

// The field whose style each change of an inherited style sets, as the export gives a layer's style
// by the field it styles, as STYLED says, and no field of the change's own name.
const INHERITED: Record<string, string> = { inheritFillStyleId: "fills" };

/** What a change that a use of a component makes: the layer, its name, and each value it changes. */
export type Change = {
  layer: string;
  name: string;
  values: Record<string, unknown>;
  names?: Record<string, Name>;
};

/**
 * A layer of a design read: each field that Figma gives the layer, under Figma's name and in its
 * unit, without Figma's boundVariables and styles; `names`, the name that the file gives each of its
 * values, by the value's path; for a use of a component, `component`, which names the component and
 * the variant, and `changes`, in place of its layers; and `children`, its layers, read as this one,
 * where it has any and goes neither as an image nor as a use of a component.
 */
export type ReadLayer = Json & {
  names?: Record<string, Name>;
  component?: { name: string; variant?: string };
  changes?: Change[];
  children?: ReadLayer[];
};

/** How the layers of one export of a capture are read. */
export type Reading = {
  /** The export that the layers come from, whose maps name its styles and components. */
  from: Export;
  /** The name of the variable of each id, or undefined where the capture holds none. */
  variableName: (id: string) => Name | undefined;
  /** The name of the text style or the effect style of each key, or undefined where none is held. */
  styleName: (key: string) => Name | undefined;
  /** Where the reading adds each layer that goes as an image, by its id. */
  images: string[];
  /** Where the reading adds each picture's image hash. */
  pictures: Set<string>;
  /** Where the reading adds each value that it can't read. */
  unread: Unread[];
};

function picturesIn(value: unknown, reading: Reading): void {
  if (Array.isArray(value)) for (const item of value) picturesIn(item, reading);
  if (!isJson(value)) return;
  if (value.type === "IMAGE" && typeof value.imageRef === "string") {
    reading.pictures.add(value.imageRef);
  }
  for (const item of Object.values(value)) picturesIn(item, reading);
}

// The name of the style of the export's map that `id` names, as a text style or an effect style
// that the capture holds names it, or, for any other style, as the style itself.
function styleNameOf(id: string, layer: string, reading: Reading): Name | undefined {
  const style = reading.from.styles[id];
  if (style === undefined || typeof style.name !== "string") {
    reading.unread.push({
      layer,
      kind: "style",
      why: `Figma names a style of the id ${id} that it doesn't describe`,
    });
    return undefined;
  }
  if (style.styleType !== "TEXT" && style.styleType !== "EFFECT") return { style: style.name };
  const held = reading.styleName(String(style.key));
  if (held !== undefined) return held;
  reading.unread.push({
    layer,
    kind: "style",
    why: `the style "${style.name}" comes from a library, whose values Utsushi can't read, so it goes with the layer's own values`,
  });
  return { style: style.name };
}

/** The name that the file gives each value of the layer `node`, by the value's path. */
function namesOf(node: Json, reading: Reading): Record<string, Name> {
  const layer = String(node.id);
  const names: Record<string, Name> = {};
  for (const { path, id } of boundIn(node)) {
    const name = reading.variableName(id);
    if (name !== undefined) names[path] = name;
    else {
      reading.unread.push({
        layer,
        kind: path,
        why: "the value comes from a variable that the file doesn't hold, such as one of a library, so it goes as its raw value",
      });
    }
  }
  const styles = isJson(node.styles) ? node.styles : {};
  for (const [kind, id] of Object.entries(styles)) {
    const name = styleNameOf(String(id), layer, reading);
    if (name !== undefined) names[STYLED[kind] ?? kind] = name;
  }
  return names;
}

// A copy of the node's own values, without its children, its bound variables, and its styles.
function ownOf(node: Json): Json {
  const { children: _children, styles: _styles, ...own } = node;
  return withoutBound(own) as Json;
}

/** Gives the layers that `node`, a layer as Figma's REST API gives it, holds, none where it holds none. */
export function childrenOf(node: Json): Json[] {
  return Array.isArray(node.children) ? node.children.filter(isJson) : [];
}

/** Gives `node` and each layer that it holds, at any depth. */
export function nodesOf(node: Json): Json[] {
  return [node, ...childrenOf(node).flatMap(nodesOf)];
}

/** The key of each style that the layer `node` of the export `from` uses. */
export function styleKeysOf(node: Json, from: Export): string[] {
  return Object.values(isJson(node.styles) ? node.styles : {}).flatMap((id) => {
    const key = from.styles[String(id)]?.key;
    return typeof key === "string" ? [key] : [];
  });
}

function findIn(nodes: Json[], id: string): Json | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findIn(childrenOf(node), id);
    if (found !== undefined) return found;
  }
  return undefined;
}

// The component and the variant that the instance `node` uses, by the export's maps.
function componentOf(node: Json, reading: Reading): ReadLayer["component"] {
  const component = reading.from.components[String(node.componentId)];
  if (component === undefined || typeof component.name !== "string") {
    reading.unread.push({
      layer: String(node.id),
      kind: "component",
      why: "Figma names no component that the use of a component uses",
    });
    return undefined;
  }
  const set =
    typeof component.componentSetId === "string"
      ? reading.from.componentSets[component.componentSetId]
      : undefined;
  return set !== undefined && typeof set.name === "string"
    ? { name: set.name, variant: component.name }
    : { name: component.name };
}

// The field and the value that a change of `field` of the layer `changed` sets, where the export
// holds it: in the field, in the layer's box for the width or the height of a layer that isn't
// rotated, in the field that an inherited style styles, in the text's style, or as its default.
function changedOf(changed: Json, field: string): [string, unknown] | undefined {
  if (field in changed) return [field, changed[field]];
  const box = changed.absoluteBoundingBox;
  // The box's x and y are on the page, not on the parent that a change of x or y is on.
  const isSize = field === "width" || field === "height";
  if (isSize && isJson(box) && typeof box[field] === "number" && (changed.rotation ?? 0) === 0) {
    return [field, box[field]];
  }
  const styled = INHERITED[field];
  if (styled !== undefined) return styled in changed ? [styled, changed[styled]] : undefined;
  if (isJson(changed.style) && field in changed.style) return [field, changed.style[field]];
  return field in DEFAULTS ? [field, DEFAULTS[field]] : undefined;
}

// Each value that the instance `node` changes in the component it uses, by the layer it changes.
function changesOf(node: Json, reading: Reading): Change[] {
  const overrides = Array.isArray(node.overrides)
    ? node.overrides.filter((each) => isJson(each) && Array.isArray(each.overriddenFields))
    : [];
  return overrides.flatMap((override): Change[] => {
    const id = String(override.id);
    const changed = id === node.id ? node : findIn(childrenOf(node), id);
    const fields = override.overriddenFields as unknown[];
    if (changed === undefined) {
      reading.unread.push({
        layer: String(node.id),
        kind: "change",
        why: `Figma names a change of the layer ${id}, which the use of a component doesn't hold`,
      });
      return [];
    }
    const values: Record<string, unknown> = {};
    for (const field of fields.map(String)) {
      const value = changedOf(changed, field);
      if (value !== undefined) values[value[0]] = withoutBound(value[1]);
      else {
        reading.unread.push({
          layer: id,
          kind: field,
          why: "Figma names the value as changed, and gives no value of it",
        });
      }
    }
    picturesIn(values, reading);
    const names = Object.fromEntries(
      Object.entries(namesOf(changed, reading)).filter(([path]) =>
        Object.keys(values).some((field) => path === field || path.startsWith(`${field}/`)),
      ),
    );
    return [
      {
        layer: id,
        name: String(changed.name),
        values,
        ...(Object.keys(names).length > 0 ? { names } : {}),
      },
    ];
  });
}

/**
 * Gives the layer `node`, as Figma's REST API gives it, as a layer of a design read, as ReadLayer
 * says: a layer of a type of IMAGE_TYPES with no children, its id added to the reading's images; a
 * use of a component with its component and its changes; each other with its children, read in
 * turn. Adds to the reading each picture's image hash among its values, and each value it can't
 * read, as a text without the line height that Figma laid it out with, in pixels.
 */
export function layerOf(node: Json, reading: Reading): ReadLayer {
  const layer: ReadLayer = ownOf(node);
  const names = namesOf(node, reading);
  if (Object.keys(names).length > 0) layer.names = names;
  picturesIn(layer, reading);
  if (
    node.type === "TEXT" &&
    !(isJson(node.style) && typeof node.style.lineHeightPx === "number")
  ) {
    reading.unread.push({
      layer: String(node.id),
      kind: "style/lineHeightPx",
      why: "Figma gives no line height in pixels for the text",
    });
  }
  if (IMAGE_TYPES.has(String(node.type))) {
    reading.images.push(String(node.id));
    return layer;
  }
  if (node.type === "INSTANCE") {
    const component = componentOf(node, reading);
    if (component !== undefined) layer.component = component;
    layer.changes = changesOf(node, reading);
    return layer;
  }
  const children = childrenOf(node);
  if (children.length > 0) layer.children = children.map((child) => layerOf(child, reading));
  return layer;
}
