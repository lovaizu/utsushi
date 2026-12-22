// A Figma file as a step's changes write it, a double of the part of Figma's Plugin API that
// figma/src/main/change.ts reads and writes: its page of layers, with their paints, their numbers,
// the variables tied to them, their styles, and the layers in each, which Figma copies, makes
// components of and uses of components from, and removes; its variables and collections, each
// variable removed with its collection; its text and effect styles; the fonts that Figma has and
// those it loaded; and the step that Figma's undo closed.
import type { ChangeFigma } from "../../../figma/src/main/change";

/**
 * A layer of a test's file: its id and type, its paints, its numbers by Figma's names of the fields,
 * the variable tied to each number, by the field's name, and the ids of the layers in it, in order.
 * A layer that no other layer holds lies at the top of the page 0:1.
 */
export type Layer = {
  id: string;
  type: string;
  fills?: object[];
  strokes?: object[];
  boundVariables?: Record<string, { type: "VARIABLE_ALIAS"; id: string }>;
  children?: string[];
  [field: string]: unknown;
};

/** A variable of a test's file, as Figma's Variable holds it. */
export type HeldVariable = {
  id: string;
  name: string;
  type: string;
  collection: string;
  valuesByMode: Record<string, unknown>;
  scopes: string[];
};

/** A collection of a test's file, with its Figma modes. */
export type HeldCollection = {
  id: string;
  name: string;
  modes: Array<{ modeId: string; name: string }>;
};

/**
 * A text style or an effect style of a test's file: its id, name, and type, its values by Figma's
 * names, such as fontName, and the variable tied to each, by the field's name.
 */
export type HeldStyle = {
  id: string;
  name: string;
  type: "TEXT" | "EFFECT";
  values: Record<string, unknown>;
  boundVariables: Record<string, { type: "VARIABLE_ALIAS"; id: string }>;
};

/**
 * What a test's file holds: its layers, variables, collections, and styles, each as the case names
 * them; the fonts that Figma has, or, where the case names none, every font that a layer or a style
 * of the file uses; and the field of a layer that Figma refuses to tie or to set, where the case
 * has Figma fail at a change.
 */
export type ChangedFile = {
  layers: Layer[];
  variables?: HeldVariable[];
  collections?: HeldCollection[];
  styles?: HeldStyle[];
  fonts?: FontName[];
  refuses?: string;
};

/**
 * The file as a test reads it after the changes, the ids of the layers at the top of its page, in
 * order, the fonts that Figma loaded, and how often Figma's undo was closed.
 */
export type Changed = {
  figma: ChangeFigma;
  layers: Map<string, Layer>;
  page: string[];
  variables: Map<string, HeldVariable>;
  collections: Map<string, HeldCollection>;
  styles: Map<string, HeldStyle>;
  loaded: FontName[];
  commits: () => number;
};

const alias = (id: string) => ({ type: "VARIABLE_ALIAS" as const, id });

/** Gives the Plugin API of the file `file`, which keeps each change that the plugin main makes. */
export function changedFileOf(file: ChangedFile): Changed {
  const layers = new Map<string, Layer>(
    file.layers.map((layer) => [layer.id, { boundVariables: {}, ...structuredClone(layer) }]),
  );
  const variables = new Map((file.variables ?? []).map((each) => [each.id, each]));
  const collections = new Map((file.collections ?? []).map((each) => [each.id, each]));
  const styles = new Map((file.styles ?? []).map((each) => [each.id, each]));
  const loaded: FontName[] = [];
  let commits = 0;
  let last = 0;

  const tie = (bound: HeldStyle["boundVariables"], field: string, variable: { id: string }) => {
    if (field === file.refuses) throw new Error(`in setBoundVariable: can't tie ${field}`);
    bound[field] = alias(variable.id);
  };
  // A style as the Plugin API gives it: each value of it read and written by its name.
  const styleApi = (held: HeldStyle) =>
    new Proxy(held, {
      get(target, key) {
        if (key === "id" || key === "type") return target[key];
        if (key === "remove") return () => void styles.delete(target.id);
        if (key === "setBoundVariable") {
          return (field: string, variable: { id: string }) =>
            tie(target.boundVariables, field, variable);
        }
        return target.values[key as string];
      },
      set(target, key, value) {
        if (key === "name") target.name = value;
        else target.values[key as string] = value;
        return true;
      },
    });
  const createStyle = (type: HeldStyle["type"]) => {
    last++;
    const held: HeldStyle = { id: `S:${last},`, name: "", type, values: {}, boundVariables: {} };
    styles.set(held.id, held);
    return styleApi(held);
  };
  const fontsIn = (values: Record<string, unknown>) =>
    values.fontName === undefined ? [] : [values.fontName as FontName];
  // As in Figma, an empty range of a text holds no font to give, and Figma throws for it.
  const fontsOfRange = (text: Layer) => (start: number, end: number) => {
    if (start === end) throw new Error("in getRangeAllFontNames: Expected end to be > start");
    return fontsIn(text);
  };
  const available = () =>
    file.fonts ??
    [...file.layers, ...(file.styles ?? []).map((style) => style.values)].flatMap(fontsIn);

  const variableApi = (held: HeldVariable) => ({
    id: held.id,
    setValueForMode: (modeId: string, value: unknown) => void (held.valuesByMode[modeId] = value),
    set scopes(scopes: string[]) {
      held.scopes = scopes;
    },
    remove: () => {
      if (!variables.delete(held.id)) throw new Error(`in remove: the variable ${held.id} is gone`);
    },
  });
  // As in Figma, removing a collection removes each variable in it.
  const collectionApi = (held: HeldCollection) => ({
    ...held,
    remove: () => {
      collections.delete(held.id);
      for (const variable of [...variables.values()]) {
        if (variable.collection === held.id) variables.delete(variable.id);
      }
    },
  });
  // The page and each layer hold the ids of the layers in them, in order.
  const page: string[] = file.layers
    .filter((layer) => !file.layers.some((other) => other.children?.includes(layer.id)))
    .map((layer) => layer.id);
  const listHolding = (id: string): string[] | undefined =>
    page.includes(id)
      ? page
      : [...layers.values()].find((layer) => layer.children?.includes(id))?.children;
  const holderOf = (id: string) => {
    const holder = [...layers.values()].find((layer) => layer.children?.includes(id));
    return holder === undefined ? pageApi : layerApi(holder);
  };
  const detached = (id: string) => {
    const list = listHolding(id);
    if (list !== undefined) list.splice(list.indexOf(id), 1);
  };
  const removed = (id: string) => {
    const layer = layers.get(id)!;
    for (const child of layer.children ?? []) removed(child);
    layers.delete(id);
  };
  // A copy of the layer `id` and of each layer in it, each under an id that `idOf` gives.
  const copied = (id: string, idOf: (id: string) => string): string => {
    const { children, boundVariables, ...rest } = structuredClone(layers.get(id)!);
    const copy: Layer = { ...rest, id: idOf(id), boundVariables: boundVariables ?? {} };
    if (children !== undefined) copy.children = children.map((child) => copied(child, idOf));
    layers.set(copy.id, copy);
    return copy.id;
  };
  // As in Figma, a new layer lies at the top of the page until it's put elsewhere.
  const onPage = (id: string) => {
    page.push(id);
    return layerApi(layers.get(id)!);
  };
  // The layers in the list `list` of ids, and how a layer is put among them, as a layer or the page
  // that holds layers gives them.
  const holding = (list: string[]) => ({
    get children() {
      return list.map((id) => layerApi(layers.get(id)!));
    },
    appendChild: (node: { id: string }) => {
      detached(node.id);
      list.push(node.id);
    },
    insertChild: (at: number, node: { id: string }) => {
      detached(node.id);
      list.splice(at, 0, node.id);
    },
    findAllWithCriteria: () => list.flatMap((id) => textsIn(layers.get(id)!)).map(layerApi),
  });
  // Each text in `layer`, the layer itself included.
  const textsIn = (layer: Layer): Layer[] => [
    ...(layer.type === "TEXT" ? [layer] : []),
    ...(layer.children ?? []).flatMap((id) => textsIn(layers.get(id)!)),
  ];
  // `acts` with what `list` holds, as holding() gives it, each child read as the test asks for it.
  const withLayers = <T extends object>(acts: T, list: string[] | undefined): T =>
    list === undefined
      ? acts
      : Object.defineProperties(acts, Object.getOwnPropertyDescriptors(holding(list)));
  const pageApi = withLayers({ id: "0:1", type: "PAGE", parent: null }, page);
  // What each layer does of the Plugin API beyond its fields; a layer that holds layers, by its
  // field children, holds them as the page does.
  const actsOf = (target: Layer) =>
    withLayers(
      {
        get parent() {
          return holderOf(target.id);
        },
        get removed() {
          return !layers.has(target.id);
        },
        clone: () => onPage(copied(target.id, () => `C:${++last}`)),
        createInstance: () => {
          const id = `I:${++last}`;
          const instance = copied(target.id, (each) => (each === target.id ? id : `${id};${each}`));
          Object.assign(layers.get(instance)!, { type: "INSTANCE", componentId: target.id });
          return onPage(instance);
        },
        remove: () => {
          detached(target.id);
          removed(target.id);
        },
        resize: (width: number, height: number) => Object.assign(target, { width, height }),
      },
      target.children,
    );
  const layerApi = (layer: Layer): Layer =>
    new Proxy(layer, {
      set(target, key, value) {
        if (key === file.refuses) throw new Error(`in ${String(key)}: can't set ${String(key)}`);
        target[key as string] = value;
        return true;
      },
      has: (target, key) => key in target || key in actsOf(target),
      get(target, key) {
        const acts = actsOf(target);
        if (key in acts) return acts[key as keyof typeof acts];
        if (key === "setTextStyleIdAsync" || key === "setEffectStyleIdAsync") {
          const field = key === "setTextStyleIdAsync" ? "textStyleId" : "effectStyleId";
          return async (id: string) => void (target[field] = id);
        }
        if (key === "getRangeAllFontNames") return fontsOfRange(target);
        if (key !== "setBoundVariable") return target[key as string];
        return (field: string, variable: { id: string } | null) => {
          if (field === file.refuses) throw new Error(`in setBoundVariable: can't tie ${field}`);
          if (variable === null) delete target.boundVariables![field];
          else target.boundVariables![field] = alias(variable.id);
        };
      },
    });

  const figma = {
    commitUndo: () => void commits++,
    createTextStyle: () => createStyle("TEXT"),
    createEffectStyle: () => createStyle("EFFECT"),
    getStyleByIdAsync: async (id: string) => {
      const held = styles.get(id);
      return held === undefined ? null : styleApi(held);
    },
    listAvailableFontsAsync: async () => available().map((fontName) => ({ fontName })),
    loadFontAsync: async (font: FontName) => void loaded.push(font),
    getNodeByIdAsync: async (id: string) => {
      if (id === "0:1") return pageApi;
      const layer = layers.get(id);
      return layer === undefined ? null : layerApi(layer);
    },
    // As in Figma, the component takes the place of the layer, under an id of its own.
    createComponentFromNode: (node: { id: string }) => {
      const component = copied(node.id, (each) => (each === node.id ? `K:${++last}` : each));
      layers.get(component)!.type = "COMPONENT";
      const list = listHolding(node.id)!;
      list.splice(list.indexOf(node.id), 1, component);
      layers.delete(node.id);
      return layerApi(layers.get(component)!);
    },
    combineAsVariants: (
      components: Array<{ id: string }>,
      parent: { appendChild: (node: { id: string }) => void },
    ) => {
      const set: Layer = {
        id: `V:${++last}`,
        type: "COMPONENT_SET",
        children: [],
        boundVariables: {},
      };
      layers.set(set.id, set);
      parent.appendChild(set);
      for (const { id } of components) {
        detached(id);
        set.children!.push(id);
      }
      return layerApi(set);
    },
    variables: {
      createVariableCollection: (name: string) => {
        last++;
        const held = {
          id: `VariableCollectionId:9:${last}`,
          name,
          modes: [{ modeId: `9:${last}`, name: "Mode 1" }],
        };
        collections.set(held.id, held);
        return collectionApi(held);
      },
      createVariable: (name: string, collection: { id: string }, type: string) => {
        last++;
        const held = {
          id: `VariableID:9:${last}`,
          name,
          type,
          collection: collection.id,
          valuesByMode: {},
          scopes: [],
        };
        variables.set(held.id, held);
        return variableApi(held);
      },
      createVariableAlias: (variable: { id: string }) => alias(variable.id),
      getVariableByIdAsync: async (id: string) => {
        const held = variables.get(id);
        return held === undefined ? null : variableApi(held);
      },
      getVariableCollectionByIdAsync: async (id: string) => {
        const held = collections.get(id);
        return held === undefined ? null : collectionApi(held);
      },
      setBoundVariableForPaint: (paint: object, _: string, variable: { id: string } | null) => {
        const { boundVariables: _bound, ...rest } = paint as { boundVariables?: object };
        return variable === null
          ? rest
          : { ...rest, boundVariables: { color: alias(variable.id) } };
      },
    },
  };
  return {
    figma: figma as unknown as ChangeFigma,
    layers,
    page,
    variables,
    collections,
    styles,
    loaded,
    commits: () => commits,
  };
}
