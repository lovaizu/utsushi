// A Figma file as a step's changes write it, a double of the part of Figma's Plugin API that
// figma/src/main/change.ts reads and writes: its layers, with their paints, their numbers, the
// variables tied to them, and their styles; its variables and collections, each variable removed
// with its collection; its text and effect styles; the fonts that Figma has and those it loaded;
// and the step that Figma's undo closed.
import type { ChangeFigma } from "../../../figma/src/main/change";

/**
 * A layer of a test's file: its id and type, its paints, its numbers by Figma's names of the fields,
 * and the variable tied to each number, by the field's name.
 */
export type Layer = {
  id: string;
  type: string;
  fills?: object[];
  strokes?: object[];
  boundVariables?: Record<string, { type: "VARIABLE_ALIAS"; id: string }>;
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
 * of the file uses; and the field that Figma refuses to tie, where the case has Figma fail at a
 * change.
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
 * The file as a test reads it after the changes, the fonts that Figma loaded, and how often Figma's
 * undo was closed.
 */
export type Changed = {
  figma: ChangeFigma;
  layers: Map<string, Layer>;
  variables: Map<string, HeldVariable>;
  collections: Map<string, HeldCollection>;
  styles: Map<string, HeldStyle>;
  loaded: FontName[];
  commits: () => number;
};

const alias = (id: string) => ({ type: "VARIABLE_ALIAS" as const, id });

/** Gives the Plugin API of the file `file`, which keeps each change that the plugin main makes. */
export function changedFileOf(file: ChangedFile): Changed {
  const layers = new Map(file.layers.map((layer) => [layer.id, { boundVariables: {}, ...layer }]));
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
  const layerApi = (layer: Layer) =>
    new Proxy(layer, {
      get(target, key) {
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
      if (id === "0:1") return { id, type: "PAGE" };
      const layer = layers.get(id);
      return layer === undefined ? null : layerApi(layer);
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
    variables,
    collections,
    styles,
    loaded,
    commits: () => commits,
  };
}
