// Which of Figma's values a capture holds, in the shape that Figma gives them: the layers asked, the
// components they use with every variant, every variable and collection of the file, its text and
// effect styles, the layers at the top of the page, and the widths and themes that the file keeps.
import type {
  Answers,
  Capture,
  CapturedStyle,
  CapturedVariable,
  TextOfPluginApi,
} from "../../../plugins/utsushi/protocol";

/** The key of the plugin data in which the file keeps its widths and themes. */
export const MODES_KEY = "modes";

/** The part of Figma's Plugin API that a capture reads. */
export type CaptureFigma = Pick<
  PluginAPI,
  | "root"
  | "currentPage"
  | "getNodeByIdAsync"
  | "variables"
  | "getLocalTextStylesAsync"
  | "getLocalEffectStylesAsync"
>;

/** The page that holds `node`, and the layer at the top of that page that holds it. */
export function placeOf(node: SceneNode): { page: PageNode; top: SceneNode } {
  let top: BaseNode = node;
  while (top.parent !== null && top.parent.type !== "PAGE") top = top.parent;
  return { page: top.parent as PageNode, top: top as SceneNode };
}

// Each instance in `node`, the node itself included.
function instancesIn(node: SceneNode): InstanceNode[] {
  const inside =
    "findAllWithCriteria" in node ? node.findAllWithCriteria({ types: ["INSTANCE"] }) : [];
  return node.type === "INSTANCE" ? [node, ...inside] : inside;
}

/**
 * Each component that the instances in `nodes` use, or its component set where it has one, and
 * each that the instances in those use in turn, once each.
 */
async function componentsOf(nodes: SceneNode[]): Promise<SceneNode[]> {
  const found = new Map<string, SceneNode>();
  const left = [...nodes];
  for (let node = left.pop(); node !== undefined; node = left.pop()) {
    for (const instance of instancesIn(node)) {
      const main = await instance.getMainComponentAsync();
      if (main === null) continue;
      const component = main.parent?.type === "COMPONENT_SET" ? main.parent : main;
      if (found.has(component.id)) continue;
      found.set(component.id, component);
      left.push(component);
    }
  }
  return [...found.values()];
}

function variableOf(variable: Variable): CapturedVariable {
  const { id, name, resolvedType, variableCollectionId, scopes, valuesByMode } = variable;
  return { id, name, resolvedType, variableCollectionId, scopes: [...scopes], valuesByMode };
}

function textStyleOf(style: TextStyle): CapturedStyle {
  const { fontName, fontSize, lineHeight, letterSpacing, paragraphSpacing, paragraphIndent } =
    style;
  const { textCase, textDecoration, leadingTrim } = style;
  const { listSpacing, hangingPunctuation, hangingList, textWrapStyle } = style;
  return {
    id: style.id,
    key: style.key,
    name: style.name,
    type: "TEXT",
    values: {
      fontName,
      fontSize,
      lineHeight,
      letterSpacing,
      paragraphSpacing,
      paragraphIndent,
      textCase,
      textDecoration,
      leadingTrim,
      listSpacing,
      hangingPunctuation,
      hangingList,
      textWrapStyle,
    },
    boundVariables: { ...style.boundVariables },
  };
}

function effectStyleOf(style: EffectStyle): CapturedStyle {
  return {
    id: style.id,
    key: style.key,
    name: style.name,
    type: "EFFECT",
    values: { effects: style.effects },
    boundVariables: { ...style.boundVariables },
  };
}

// The text values of `node` that Figma's REST API, whose shape its export takes, holds none of,
// where it's a text.
function ofPluginApi(node: SceneNode): TextOfPluginApi {
  if (node.type !== "TEXT") return {};
  const { leadingTrim, hangingPunctuation, hangingList, textWrapStyle } = node;
  const unmixed = (value: string | symbol) => (typeof value === "symbol" ? "MIXED" : value);
  return {
    leadingTrim: unmixed(leadingTrim),
    hangingPunctuation,
    hangingList,
    textWrapStyle: unmixed(textWrapStyle),
  };
}

// What exportAsync() gives in the shape of Figma's REST API.
function jsonOf(node: SceneNode): Promise<unknown> {
  return node.exportAsync({ format: "JSON_REST_V1" });
}

/**
 * Captures the layers of the ids `ids`, or, where `ids` is empty, the layers selected on the page
 * shown, as protocol's Capture gives it; a capture of no layer where none is selected. Loads the
 * page of the layers first, where it isn't loaded yet. Answers the ids that name no layer of the
 * file, as where the designer deleted one, in place of the capture.
 */
export async function captureOf(figma: CaptureFigma, ids: string[]): Promise<Answers["capture"]> {
  const found = await Promise.all(ids.map((id) => figma.getNodeByIdAsync(id)));
  const missing = ids.filter((_, at) => {
    const node = found[at];
    return node === null || node === undefined || node.type === "PAGE" || node.type === "DOCUMENT";
  });
  if (missing.length > 0) return { missing };
  const nodes = ids.length === 0 ? [...figma.currentPage.selection] : (found as SceneNode[]);
  const page = nodes.length === 0 ? figma.currentPage : placeOf(nodes[0]!).page;
  // The manifest's dynamic-page access lets the plugin read a page's layers only once it's loaded.
  await page.loadAsync();
  const [variables, collections, textStyles, effectStyles] = await Promise.all([
    figma.variables.getLocalVariablesAsync(),
    figma.variables.getLocalVariableCollectionsAsync(),
    figma.getLocalTextStylesAsync(),
    figma.getLocalEffectStylesAsync(),
  ]);
  const capture: Capture = {
    file: figma.root.name,
    page: {
      id: page.id,
      name: page.name,
      frames: page.children.map(({ id, name }) => ({ id, name })),
    },
    layers: await Promise.all(
      nodes.map(async (node) => ({
        id: node.id,
        top: placeOf(node).top.id,
        ...ofPluginApi(node),
        json: await jsonOf(node),
      })),
    ),
    components: await Promise.all((await componentsOf(nodes)).map(jsonOf)),
    variables: variables.map(variableOf),
    collections: collections.map(({ id, name, modes }) => ({
      id,
      name,
      modes: modes.map(({ modeId, name }) => ({ modeId, name })),
    })),
    styles: [...textStyles.map(textStyleOf), ...effectStyles.map(effectStyleOf)],
    modes: figma.root.getPluginData(MODES_KEY),
  };
  return { capture };
}
