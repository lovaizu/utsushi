// What of Figma's values Claude Code gets, and in what form: the design read of a capture, in a form
// that no target depends on, which values go as tokens and which raw, which layers go as images,
// which frames of the page show the layers read at other widths, the file's variables and styles
// that a change of an organizing step names, and the facts that the file lacks.
import type { CapturedStyle } from "../../protocol";
import { boundIn, boundInStyle, withoutBound, type Bound } from "./bound";
import { isJson, type Captured, type Export, type Json } from "./capture";
import { childrenOf, layerOf, type ReadLayer, type Reading } from "./layers";
import { modeLacksOf, modesOf, suffixOf, WrongModes, type Mode } from "./modes";
import { byName, styleTokensOf, tokensOf, type Token, type Unread } from "./tokens";

/**
 * The form of a design read, whose number grows with each change of the form, which only adds, so
 * that each target keeps reading it.
 */
export const READ_FORM = 3;

/**
 * A design read: the file and the page of the layers read; the widths and themes that the file
 * keeps; the layers read, as layers.ts's ReadLayer gives them, then the frames of the same page that
 * show them at other widths; the width that each frame among them shows, by its id; the tokens that
 * their values use, as tokens.ts's Token gives them, by name; the components that they use, each
 * once, with every variant; each layer that goes as an image that Figma draws, and each picture that
 * the file holds, with the path of its file once the server keeps it; each value that couldn't be
 * read; each fact that the code needs and the file doesn't hold, which Claude Code asks the
 * designer for; each collection of the file's variables, used or not, as FileCollection gives
 * it; and each text style and effect style of the file, used or not, as FileStyle gives it; so that
 * an organizing step reuses what the file holds.
 */
export type DesignRead = {
  form: typeof READ_FORM;
  file: string;
  page: string;
  modes: Mode[];
  layers: ReadLayer[];
  widths: Array<{ layer: string; width: string }>;
  tokens: Token[];
  components: ReadLayer[];
  images: Array<{ layer: string; file?: string }>;
  pictures: Array<{ hash: string; file?: string }>;
  unread: Unread[];
  lacks: string[];
  collections: FileCollection[];
  styles: FileStyle[];
};

/**
 * A text style or an effect style of the file, by the id and the name that a change of an organizing
 * step names it by: its type, TEXT or EFFECT, and Figma's values of it.
 */
export type FileStyle = { id: string; name: string; type: string; values: unknown };

/**
 * A collection of the file's variables, by the id and the name that a change of an organizing step
 * names it by, with the names of its Figma modes, and each variable in it, as FileVariable gives it.
 */
export type FileCollection = {
  id: string;
  name: string;
  modes: string[];
  variables: FileVariable[];
};

/**
 * A variable of the file, by the id and the name that a change of an organizing step names it by:
 * Figma's type and scopes of it, and its value in each Figma mode of its collection, by the mode's
 * name, as Figma gives it, `{ type: "VARIABLE_ALIAS", id }` where it stands for another variable.
 */
export type FileVariable = {
  id: string;
  name: string;
  type: string;
  scopes: string[];
  values: Record<string, unknown>;
};

// Each collection of the capture's file, with each variable in it.
function collectionsOf(capture: Captured): FileCollection[] {
  return capture.collections.map(({ id, name, modes }) => ({
    id,
    name,
    modes: modes.map((mode) => mode.name),
    variables: capture.variables
      .filter((variable) => variable.variableCollectionId === id)
      .map((variable) => ({
        id: variable.id,
        name: variable.name,
        type: variable.resolvedType,
        scopes: variable.scopes,
        values: Object.fromEntries(
          modes.map((mode) => [mode.name, variable.valuesByMode[mode.modeId]]),
        ),
      })),
  }));
}

// Each node of the export's layer, its own and its children's at any depth.
function nodesOf(node: Json): Json[] {
  return [node, ...childrenOf(node).flatMap(nodesOf)];
}

// The text and effect styles of the capture that the exports' layers use, once each.
function stylesUsed(exports: Export[], styles: CapturedStyle[]): CapturedStyle[] {
  const keys = new Set(
    exports.flatMap((each) =>
      nodesOf(each.document).flatMap((node) =>
        Object.values(isJson(node.styles) ? node.styles : {}).flatMap((id) => {
          const key = each.styles[String(id)]?.key;
          return typeof key === "string" ? [key] : [];
        }),
      ),
    ),
  );
  return styles.filter((style) => keys.has(style.key));
}

/**
 * What the server captured of the frames of the page that show the layers read at other widths: the
 * capture of those that the file still held, where it held any, and the ids of those that it no
 * longer held.
 */
export type Others = { captured?: Captured; gone: string[] };

// A frame of the page that shows the layer read of the id `layer` at the width `width`.
type Other = { layer: string; id: string; name: string; width: string };

// The widths of the layers read at the top of their page, and the facts about them that the file
// doesn't hold; and the frames of the page that show them at other widths.
function widthsOf(capture: Captured, modes: Mode[]) {
  const widths: DesignRead["widths"] = [];
  const lacks: string[] = [];
  const others: Other[] = [];
  const kept = modes.filter((mode) => mode.kind === "width");
  if (kept.length === 0) return { widths, lacks, others };
  const read = new Set(capture.layers.map(({ id }) => id));
  for (const { id, top, json } of capture.layers) {
    if (id !== top) continue;
    const name = String(json.document.name);
    const own = suffixOf(name, kept, "width");
    if (own === undefined) {
      lacks.push(`which width the frame "${name}" shows`);
      continue;
    }
    widths.push({ layer: id, width: own.mode.name });
    for (const other of kept.filter((mode) => mode !== own.mode)) {
      const frame = capture.page.frames.find((each) => each.name === own.base + other.suffix);
      if (frame === undefined) {
        lacks.push(
          `which frame of the page "${capture.page.name}" shows "${own.base}" at the width "${other.name}"`,
        );
      } else if (!read.has(frame.id)) {
        others.push({ layer: id, id: frame.id, name: frame.name, width: other.name });
      }
    }
  }
  return { widths, lacks, others };
}

// The value that couldn't be read of each layer read whose frame at another width was gone, among
// `others`, by the time the server captured it, as the ids `gone` name them.
function goneOf(others: Other[], gone: string[], page: string): Unread[] {
  return others
    .filter(({ id }) => gone.includes(id))
    .map(({ layer, id, name, width }) => ({
      layer,
      kind: "width",
      why: `the frame "${name}" of the id ${id}, which shows the layer at the width "${width}", was gone from the page "${page}" by the time the server captured it`,
    }));
}

/**
 * Gives the widths and themes that the plugin data `kept` holds, or none, with why added to
 * `unread`, where it holds them in a form other than modes.ts's, so that each reader of a capture
 * takes the same widths and themes as the design read.
 */
export function keptModesOf(kept: string, unread: Unread[]): Mode[] {
  try {
    return modesOf(kept);
  } catch (error) {
    /* istanbul ignore if -- modesOf() throws WrongModes alone */
    if (!(error instanceof WrongModes)) throw error;
    unread.push({ kind: "widths and themes", why: error.message });
    return [];
  }
}

/**
 * Gives the design read of `capture`, as DesignRead says, and the ids of the frames of its page that
 * show its layers at other widths, each once, which the server captures in turn. With `others`, what
 * the server captured of those frames, the read holds each frame captured too, after the layers
 * read, names for each frame gone the layer read that it shows among the values that couldn't be
 * read, and leaves no id to capture.
 *
 * Where the file keeps widths and themes in a form other than modes.ts's, the read holds none, and
 * names that among the values that couldn't be read.
 */
export function readOf(capture: Captured, others?: Others): { read: DesignRead; more: string[] } {
  const unread: Unread[] = [];
  const modes = keptModesOf(capture.modes, unread);
  const captured = others?.captured;
  const layers = [...capture.layers, ...(captured?.layers ?? [])];
  const components = new Map<string, Export>();
  for (const each of [...capture.components, ...(captured?.components ?? [])]) {
    components.set(String(each.document.id), each);
  }
  const exports = [...layers.map(({ json }) => json), ...components.values()];
  const styles = stylesUsed(exports, capture.styles);
  const bound: Bound[] = [
    ...exports.flatMap((each) => nodesOf(each.document).flatMap(boundIn)),
    ...styles.flatMap(boundInStyle),
  ];
  const variables = tokensOf(capture.variables, capture.collections, bound, modes);
  const ofStyles = styleTokensOf(styles, variables.nameOf);
  const images: string[] = [];
  const pictures = new Set<string>();
  const readingOf = (from: Export): Reading => ({
    from,
    variableName: variables.nameOf,
    styleName: (key) =>
      styles.some((style) => style.key === key) ? ofStyles.nameOf(key) : undefined,
    images,
    pictures,
    unread,
  });
  const readLayers = layers.map(({ json }) => layerOf(json.document, readingOf(json)));
  const readComponents = [...components.values()].map((each) =>
    layerOf(each.document, readingOf(each)),
  );
  const ofWidths = widthsOf(capture, modes);
  const otherWidths =
    captured === undefined ? [] : widthsOf({ ...captured, page: capture.page }, modes).widths;
  const gone = others === undefined ? [] : goneOf(ofWidths.others, others.gone, capture.page.name);
  return {
    read: {
      form: READ_FORM,
      file: capture.file,
      page: capture.page.name,
      modes,
      layers: readLayers,
      widths: [...ofWidths.widths, ...otherWidths],
      tokens: [...variables.tokens, ...ofStyles.tokens].toSorted((a, b) => byName(a, b)),
      components: readComponents,
      images: images.map((layer) => ({ layer })),
      pictures: [...pictures].map((hash) => ({ hash })),
      unread: [...unread, ...gone, ...variables.unread],
      lacks: [...modeLacksOf(modes), ...ofWidths.lacks, ...variables.lacks],
      collections: collectionsOf(capture),
      styles: capture.styles.map(({ id, name, type, values }) => ({
        id,
        name,
        type,
        values: withoutBound(values),
      })),
    },
    more: others === undefined ? [...new Set(ofWidths.others.map(({ id }) => id))] : [],
  };
}

/**
 * Gives `read` with the path of the file that the server kept of each image and each picture, as
 * `files` gives it by the layer's id or the picture's image hash, and, in place of the path, a value
 * that couldn't be read for each that Figma didn't draw, null in `files`.
 */
export function withFiles(
  read: DesignRead,
  files: { layers: Map<string, string | null>; pictures: Map<string, string | null> },
): DesignRead {
  const unread = [...read.unread];
  const images = read.images.map(({ layer }) => {
    const file = files.layers.get(layer) ?? null;
    if (file === null) {
      unread.push({ layer, kind: "image", why: "Figma drew no image of the layer" });
      return { layer };
    }
    return { layer, file };
  });
  const pictures = read.pictures.map(({ hash }) => {
    const file = files.pictures.get(hash) ?? null;
    if (file === null) {
      unread.push({ kind: "picture", why: `Figma gave no picture of the image hash ${hash}` });
      return { hash };
    }
    return { hash, file };
  });
  return { ...read, images, pictures, unread };
}
