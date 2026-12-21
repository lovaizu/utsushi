// What keeps a layer from being built well, as the designer sees it before handing a frame to Claude
// Code: the rules that judge each layer of a design read, the condition that each rule puts a layer
// in, and the count of each condition inside a layer.
import type { Condition, LayerCondition, Rule } from "../protocol";
import type { DesignRead } from "./design";
import { IMAGE_TYPES, type ReadLayer } from "./design/layers";
import { usesOf } from "./uses";

// The rules that keep Claude Code from building a layer faithfully: layout that only Auto Layout
// gives the code (P5.6), and a value that the code never gets (P1.4). Every other rule leaves the
// layer built, with a value that the file doesn't name for reuse (P1.3).
const BLOCKING: ReadonlySet<Rule> = new Set(["no-auto-layout", "unread-value"]);

// The types of the layers that lay out their layers, where Auto Layout places them. A component set
// only defines its variants, and a use of a component lays out as its component does.
const LAYOUTS = new Set(["FRAME", "GROUP", "COMPONENT"]);

// The fields of Auto Layout that set a length between its layers or around them.
const SPACINGS = [
  "itemSpacing",
  "counterAxisSpacing",
  "paddingLeft",
  "paddingRight",
  "paddingTop",
  "paddingBottom",
];

// The fields that hold a layer's paints.
const PAINTS = ["fills", "strokes"];

function childrenOf(layer: ReadLayer): ReadLayer[] {
  return layer.children ?? [];
}

function isAutoLayout(layer: ReadLayer): boolean {
  return layer.layoutMode !== undefined && layer.layoutMode !== "NONE";
}

// Whether Figma draws the layer as images, as a vector does, or a layer that holds such alone, as
// an illustration does.
function isDrawn(layer: ReadLayer): boolean {
  const children = childrenOf(layer);
  return IMAGE_TYPES.has(String(layer.type)) || (children.length > 0 && children.every(isDrawn));
}

function isNamed(layer: ReadLayer, path: string): boolean {
  return Object.keys(layer.names ?? {}).some(
    (named) => named === path || named.startsWith(`${path}/`),
  );
}

// Whether a color shows in the paint: a solid color or a gradient, not hidden.
function isColor(paint: unknown): boolean {
  const { type, visible } = paint as { type?: string; visible?: boolean };
  return visible !== false && (type === "SOLID" || String(type).startsWith("GRADIENT_"));
}

function hasRawColor(layer: ReadLayer): boolean {
  return PAINTS.some((field) => {
    const paints = Array.isArray(layer[field]) ? (layer[field] as unknown[]) : [];
    // A paint style names every paint of the field at once.
    const isStyled = layer.names?.[field] !== undefined;
    return (
      !isStyled && paints.some((paint, at) => isColor(paint) && !isNamed(layer, `${field}/${at}`))
    );
  });
}

// Whether a gap or a padding of the layer, laid out by Auto Layout where `isLaidOut`, is tied to
// nothing.
function hasRawSpacing(layer: ReadLayer, isLaidOut: boolean): boolean {
  // Auto Layout spreads its layers with space between, and sets no gap of its own.
  const isSpread = layer.primaryAxisAlignItems === "SPACE_BETWEEN";
  return (
    isLaidOut &&
    SPACINGS.some(
      (field) =>
        typeof layer[field] === "number" &&
        layer[field] !== 0 &&
        !(field === "itemSpacing" && isSpread) &&
        !isNamed(layer, field),
    )
  );
}

function hasRawRadius(layer: ReadLayer): boolean {
  const corners = Array.isArray(layer.rectangleCornerRadii) ? layer.rectangleCornerRadii : [];
  const radii = [layer.cornerRadius, ...corners];
  return (
    radii.some((radius) => typeof radius === "number" && radius > 0) &&
    !isNamed(layer, "rectangleCornerRadii")
  );
}

// The rules that judge a use of a component by the values that its changes set, as its component
// gives each other value, where the file names it. A change sets a gap or a padding only of a layer
// in Auto Layout, as Figma offers neither to change on any other.
function changeRules(layer: ReadLayer): Rule[] {
  const changed: ReadLayer[] = (layer.changes ?? []).map(({ values, names }) => ({
    ...values,
    names,
  }));
  const rules: Rule[] = [];
  if (changed.some(hasRawColor)) rules.push("raw-color");
  if (changed.some((values) => hasRawSpacing(values, true))) rules.push("raw-spacing");
  if (changed.some(hasRawRadius)) rules.push("raw-radius");
  return rules;
}

// The rules that judge the layer by its own values.
function ownRules(layer: ReadLayer): Rule[] {
  if (layer.type === "INSTANCE") return changeRules(layer);
  const rules: Rule[] = [];
  if (LAYOUTS.has(String(layer.type)) && childrenOf(layer).length > 0 && !isAutoLayout(layer)) {
    rules.push("no-auto-layout");
  }
  if (hasRawColor(layer)) rules.push("raw-color");
  if (hasRawSpacing(layer, isAutoLayout(layer))) rules.push("raw-spacing");
  if (hasRawRadius(layer)) rules.push("raw-radius");
  if (layer.type === "TEXT" && !isNamed(layer, "style")) rules.push("no-text-style");
  return rules;
}

function conditionOf(reasons: Rule[]): Condition {
  if (reasons.some((reason) => BLOCKING.has(reason))) return "blocks";
  return reasons.length > 0 ? "improve" : "fine";
}

// The id of the layer of the read that a value that couldn't be read belongs to: its own, or, for a
// layer inside a use of a component, whose id Figma writes as `I<the use's id>;<...>`, the use's,
// as the read holds a use without its layers.
function rowIdOf(layer: string): string {
  return /^I([^;]+);/.exec(layer)?.[1] ?? layer;
}

// How the layers of one read are judged.
type Judging = {
  // The ids of the layers with a value that couldn't be read.
  unread: Set<string>;
  // Whether the layer and those it holds are judged: not where they're hidden, as Claude Code
  // builds no hidden layer, or drawn as images, which hold no layout or value of the code.
  isJudged: boolean;
};

function judged(layer: ReadLayer, judging: Judging): LayerCondition {
  const isJudged = judging.isJudged && layer.visible !== false && !isDrawn(layer);
  const reasons: Rule[] = isJudged ? ownRules(layer) : [];
  if (isJudged && judging.unread.has(String(layer.id))) reasons.push("unread-value");
  const children = childrenOf(layer).map((child) => judged(child, { ...judging, isJudged }));
  const inside = { blocks: 0, improve: 0, fine: 0 };
  for (const child of children) {
    inside[child.condition] += 1;
    for (const condition of Object.keys(inside) as Condition[]) {
      inside[condition] += child.inside[condition];
    }
  }
  const uses = usesOf(layer);
  return {
    id: String(layer.id),
    name: String(layer.name),
    condition: conditionOf(reasons),
    reasons,
    inside,
    ...(uses.length > 0 ? { uses } : {}),
    children,
  };
}

/**
 * Each layer that `read` read, with the layers inside it, judged for building, so that the designer
 * sees what to mend in the file before Claude Code builds it.
 */
export function conditionsOf(read: DesignRead): LayerCondition[] {
  const unread = new Set(
    read.unread.flatMap(({ layer }) => (layer === undefined ? [] : [rowIdOf(layer)])),
  );
  return read.layers.map((layer) => judged(layer, { unread, isJudged: true }));
}
