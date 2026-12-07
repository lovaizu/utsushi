// What of Figma's values Claude Code gets, and in what form: the design read of a capture, in a form
// that no target depends on, which values go as tokens and which raw, which layers go as images,
// which frames of the page show the layers read at other widths, and the facts that the file lacks.
import type { CapturedStyle } from "../../protocol";
import { boundIn, type Bound } from "./bound";
import { isJson, type Captured, type Export, type Json } from "./capture";
import { layerOf, type ReadLayer, type Reading } from "./layers";
import { modeLacksOf, modesOf, suffixOf, WrongModes, type Mode } from "./modes";
import { byName, styleTokensOf, tokensOf, type Token, type Unread } from "./tokens";

/**
 * The form of a design read, whose number grows with each change of the form, which only adds, so
 * that each target keeps reading it.
 */
export const READ_FORM = 1;

/**
 * A design read: the file and the page of the layers read; the widths and themes that the file
 * keeps; the layers read, as layers.ts's ReadLayer gives them, then the frames of the same page that
 * show them at other widths; the width that each frame among them shows, by its id; the tokens that
 * their values use, as tokens.ts's Token gives them, by name; the components that they use, each
 * once, with every variant; each layer that goes as an image that Figma draws, and each picture that
 * the file holds, with the path of its file once the server keeps it; each value that couldn't be
 * read; and each fact that the code needs and the file doesn't hold, which Claude Code asks the
 * designer for.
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
};

// Each node of the export's layer, its own and its children's at any depth.
function nodesOf(node: Json): Json[] {
  const children = Array.isArray(node.children) ? node.children.filter(isJson) : [];
  return [node, ...children.flatMap(nodesOf)];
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

// The widths of the layers read at the top of their page, and the facts about them that the file
// doesn't hold; and the ids of the frames of the page that show them at other widths.
function widthsOf(capture: Captured, modes: Mode[]) {
  const widths: DesignRead["widths"] = [];
  const lacks: string[] = [];
  const more: string[] = [];
  const kept = modes.filter((mode) => mode.kind === "width");
  if (kept.length === 0) return { widths, lacks, more };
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
      } else if (!read.has(frame.id) && !more.includes(frame.id)) more.push(frame.id);
    }
  }
  return { widths, lacks, more };
}

/**
 * Gives the design read of `capture`, as DesignRead says, and the ids of the frames of its page that
 * show its layers at other widths, which the server captures in turn; with `others`, the capture of
 * those frames, the read holds them too, after the layers read, and no id is left to capture.
 *
 * Where the file keeps widths and themes in a form other than modes.ts's, the read holds none, and
 * names that among the values that couldn't be read.
 */
export function readOf(capture: Captured, others?: Captured): { read: DesignRead; more: string[] } {
  const unread: Unread[] = [];
  let modes: Mode[] = [];
  try {
    modes = modesOf(capture.modes);
  } catch (error) {
    /* istanbul ignore if -- modesOf() throws WrongModes alone */
    if (!(error instanceof WrongModes)) throw error;
    unread.push({ kind: "widths and themes", why: error.message });
  }
  const layers = [...capture.layers, ...(others?.layers ?? [])];
  const components = new Map<string, Export>();
  for (const each of [...capture.components, ...(others?.components ?? [])]) {
    components.set(String(each.document.id), each);
  }
  const exports = [...layers.map(({ json }) => json), ...components.values()];
  const styles = stylesUsed(exports, capture.styles);
  const bound: Bound[] = [
    ...exports.flatMap((each) => nodesOf(each.document).flatMap(boundIn)),
    ...styles.flatMap((style) =>
      boundIn({ ...style.values, boundVariables: style.boundVariables }),
    ),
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
    others === undefined ? [] : widthsOf({ ...others, page: capture.page }, modes).widths;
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
      unread: [...unread, ...variables.unread],
      lacks: [...modeLacksOf(modes), ...ofWidths.lacks, ...variables.lacks],
    },
    more: others === undefined ? ofWidths.more : [],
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
