// A Figma file as the plugin main reads it, a double of the part of Figma's Plugin API that
// figma/src/main/ reads and writes: the plugin's storage, the file's name, its pages and layers,
// the layers selected on the page shown, its variables and styles, the plugin data in which it
// keeps its widths and themes, and its pictures.
import type { Figma } from "../../../figma/src/main/asks";

/**
 * A layer of a test's file: its id, name, and type; its layers; for a text, its vertical trim,
 * hanging punctuation, hanging list, and text wrap, as Figma's leadingTrim, hangingPunctuation,
 * hangingList, and textWrapStyle give them, figma.mixed being any symbol; for a use of a component,
 * the id of the component it uses; the SVG and the PNG that Figma draws of it, where the case names them; what Figma
 * says where it fails to export the layer, where the case has it fail; and the fields of its export
 * besides, as Figma's REST API names them, such as its layoutMode, where the case names them. Its
 * export in the format JSON_REST_V1 holds its id, name, type, those fields, and its layers, as
 * `document`.
 */
export type Shape = {
  id: string;
  name: string;
  type: string;
  children?: Shape[];
  leadingTrim?: string | symbol;
  hangingPunctuation?: boolean;
  hangingList?: boolean;
  textWrapStyle?: string | symbol;
  main?: string;
  svg?: string;
  png?: Uint8Array;
  fails?: string;
  values?: Record<string, unknown>;
};

/**
 * What a test's file holds: the key kept in the plugin's storage, its name, and the selection, each
 * a layer of its pages by its id, or a layer of its own at the top of its first page; its pages, the first of them shown, and
 * each other one not loaded until the plugin loads it; its
 * variables, collections, text styles, and effect styles, each with the fields that the case names;
 * the plugin data of its widths and themes; and the bytes of each picture, by its image hash.
 */
export type File = {
  key?: string;
  name: string;
  selection: Array<{ id: string; name: string }>;
  pages?: Array<{ id: string; name: string; children: Shape[] }>;
  variables?: object[];
  collections?: object[];
  textStyles?: object[];
  effectStyles?: object[];
  modes?: string;
  pictures?: Record<string, Uint8Array>;
};

type Node = Omit<Shape, "children"> & {
  parent: Node | null;
  children?: Node[];
  loaded?: boolean;
  heard?: Array<(event: NodeChangeEvent) => void>;
};

// The node of `shape` under `parent`, with its layers, each kept in `nodes` by its id.
function nodeOf(shape: Shape, parent: Node | null, nodes: Map<string, Node>): Node {
  const node: Node = { ...shape, parent, children: undefined };
  node.children = shape.children?.map((child) => nodeOf(child, node, nodes));
  nodes.set(node.id, node);
  return node;
}

function descendantsOf(node: Node): Node[] {
  return (node.children ?? []).flatMap((child) => [child, ...descendantsOf(child)]);
}

function documentOf(node: Node): object {
  const { id, name, type, values, children } = node;
  return { id, name, type, ...values, children: children?.map(documentOf) };
}

// What Figma throws where the plugin reads the layers of a page that it hasn't loaded, as the
// manifest's dynamic-page access asks.
const UNLOADED =
  "Cannot access children on a page that has not been explored. Call loadAsync() to access children of this page.";

// The node as the Plugin API gives it: its layers, its parent, its export, but for the document's,
// for a text, its vertical trim, hanging punctuation, hanging list, and text wrap, the layers of a type in it, where it may hold layers, for a use of a component, the component,
// and, for a page, its loading, before which its layers can't be read, and who listens for its edits.
function apiOf(node: Node, nodes: Map<string, Node>): object {
  const api: Record<string, unknown> = {
    id: node.id,
    name: node.name,
    type: node.type,
    get parent() {
      return node.parent === null ? null : apiOf(node.parent, nodes);
    },
    get children() {
      if (node.loaded === false) throw new Error(UNLOADED);
      return (node.children ?? []).map((child) => apiOf(child, nodes));
    },
    getMainComponentAsync: async () => {
      const main = node.main === undefined ? undefined : nodes.get(node.main);
      return main === undefined ? null : apiOf(main, nodes);
    },
  };
  // Figma's document holds pages alone, and exports nothing.
  if (node.type !== "DOCUMENT") {
    api.exportAsync = async ({ format }: { format: string }) => {
      if (node.fails !== undefined) throw new Error(node.fails);
      if (format === "PNG") return node.png;
      return format === "SVG_STRING" ? node.svg : { document: documentOf(node) };
    };
  }
  if (node.type === "TEXT") {
    const { leadingTrim, hangingPunctuation, hangingList, textWrapStyle } = node;
    Object.assign(api, { leadingTrim, hangingPunctuation, hangingList, textWrapStyle });
  }
  if (node.type === "PAGE") {
    api.loadAsync = async () => {
      node.loaded = true;
    };
    api.on = (_type: "nodechange", hear: (event: NodeChangeEvent) => void) => {
      node.heard = [...(node.heard ?? []), hear];
    };
  }
  if (node.children !== undefined) {
    api.findAllWithCriteria = ({ types }: { types: string[] }) =>
      descendantsOf(node)
        .filter((each) => types.includes(each.type))
        .map((each) => apiOf(each, nodes));
  }
  return api;
}

/**
 * Gives the Plugin API of the file `file`, whose storage keeps what the plugin main sets in it,
 * whose `sizes` holds each size that the plugin main made its window, in order, and whose `edit`
 * sets values of a layer as the designer does in Figma, telling each who listens on its page.
 */
export function figmaOf(file: File): Figma & {
  storage: Map<string, unknown>;
  sizes: Array<[number, number]>;
  edit: (id: string, values: Record<string, unknown>) => void;
} {
  const storage = new Map<string, unknown>(file.key === undefined ? [] : [["key", file.key]]);
  const sizes: Array<[number, number]> = [];
  const nodes = new Map<string, Node>();
  const root = nodeOf({ id: "0:0", name: file.name, type: "DOCUMENT", children: [] }, null, nodes);
  const pages = (file.pages ?? [{ id: "0:1", name: "Page 1", children: [] }]).map((page, at) =>
    Object.assign(nodeOf({ ...page, type: "PAGE" }, root, nodes), { loaded: at === 0 }),
  );
  root.children = pages;
  const selection = file.selection.map((each) => {
    const node = nodes.get(each.id);
    return node === undefined ? { ...each, parent: apiOf(pages[0]!, nodes) } : apiOf(node, nodes);
  });
  const edit = (id: string, values: Record<string, unknown>) => {
    const node = nodes.get(id)!;
    node.values = { ...node.values, ...values };
    let page = node;
    while (page.type !== "PAGE") page = page.parent!;
    const properties = Object.keys(values);
    for (const hear of page.heard ?? []) {
      hear({ nodeChanges: [{ type: "PROPERTY_CHANGE", id, properties }] } as NodeChangeEvent);
    }
  };
  return {
    storage,
    sizes,
    edit,
    ui: { resize: (width: number, height: number) => void sizes.push([width, height]) },
    clientStorage: {
      getAsync: async (key: string) => storage.get(key),
      setAsync: async (key: string, value: unknown) => void storage.set(key, value),
    },
    root: {
      name: file.name,
      getPluginData: (key: string) => (key === "modes" ? (file.modes ?? "") : ""),
    },
    currentPage: Object.assign(apiOf(pages[0]!, nodes), { selection }),
    getNodeByIdAsync: async (id: string) => {
      const node = nodes.get(id);
      return node === undefined ? null : apiOf(node, nodes);
    },
    // A step's changes find no variable or collection here; tests/unit/figma/changes.ts's double
    // holds those that a step makes.
    commitUndo: () => undefined,
    variables: {
      getLocalVariablesAsync: async () => file.variables ?? [],
      getLocalVariableCollectionsAsync: async () => file.collections ?? [],
      getVariableByIdAsync: async () => null,
      getVariableCollectionByIdAsync: async () => null,
    },
    getLocalTextStylesAsync: async () => file.textStyles ?? [],
    getLocalEffectStylesAsync: async () => file.effectStyles ?? [],
    getStyleByIdAsync: async () => null,
    getImageByHash: (hash: string) => {
      const bytes = file.pictures?.[hash];
      return bytes === undefined ? null : { getBytesAsync: async () => bytes };
    },
    base64Encode: (bytes: Uint8Array) => Buffer.from(bytes).toString("base64"),
  } as unknown as Figma & {
    storage: Map<string, unknown>;
    sizes: Array<[number, number]>;
    edit: (id: string, values: Record<string, unknown>) => void;
  };
}
