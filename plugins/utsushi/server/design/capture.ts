// What the server takes from the plugin's answers as a capture or a drawing: the form that each
// answer must take before the design reader reads it, and the refusal of one that doesn't.
import type {
  CapturedCollection,
  CapturedStyle,
  CapturedVariable,
  Drawn,
  Failed,
  Layer,
} from "../../protocol";

/** An answer of the plugin that doesn't take the protocol's form, named with what it takes. */
export class WrongCapture extends Error {}

/** A JSON object, as Figma gives each value of a capture. */
export type Json = Record<string, unknown>;

/**
 * What exportAsync() gives in the format JSON_REST_V1 for a layer: the layer, as `document`, and
 * the components, the component sets, and the styles that it names, each by its id, as Figma's
 * REST API gives them; each map that the export leaves out holds none.
 */
export type Export = {
  document: Json;
  components: Record<string, Json>;
  componentSets: Record<string, Json>;
  styles: Record<string, Json>;
};

/** A capture as the design reader reads it, each export of it read. */
export type Captured = {
  file: string;
  page: { id: string; name: string; frames: Layer[] };
  layers: Array<{ id: string; top: string; json: Export }>;
  components: Export[];
  variables: CapturedVariable[];
  collections: CapturedCollection[];
  styles: CapturedStyle[];
  modes: string;
};

/** Whether `value` is a JSON object. */
export function isJson(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function wrong(what: string): never {
  throw new WrongCapture(`the plugin's capture must hold ${what}`);
}

function isLayer(value: unknown): value is Layer {
  return isJson(value) && typeof value.id === "string" && typeof value.name === "string";
}

function isStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((each) => typeof each === "string");
}

function mapOf(value: unknown, what: string): Record<string, Json> {
  if (value === undefined) return {};
  if (!isJson(value) || !Object.values(value).every(isJson)) wrong(what);
  return value as Record<string, Json>;
}

function exportOf(value: unknown, what: string): Export {
  if (!isJson(value) || !isJson(value.document)) wrong(`${what}, each with its "document"`);
  const { id, name, type } = value.document;
  if (typeof id !== "string" || typeof name !== "string" || typeof type !== "string") {
    wrong(`${what}, each "document" with its "id", "name", and "type"`);
  }
  return {
    document: value.document,
    components: mapOf(value.components, `${what}, each "components" a map of objects`),
    componentSets: mapOf(value.componentSets, `${what}, each "componentSets" a map of objects`),
    styles: mapOf(value.styles, `${what}, each "styles" a map of objects`),
  };
}

function variableOf(value: unknown): CapturedVariable {
  if (
    !isJson(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.resolvedType !== "string" ||
    typeof value.variableCollectionId !== "string" ||
    !isStrings(value.scopes) ||
    !isJson(value.valuesByMode)
  ) {
    wrong(
      '"variables", each with its "id", "name", "resolvedType", "variableCollectionId", "scopes", and "valuesByMode"',
    );
  }
  return value as CapturedVariable;
}

function collectionOf(value: unknown): CapturedCollection {
  if (
    !isJson(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !Array.isArray(value.modes) ||
    !value.modes.every(
      (mode) => isJson(mode) && typeof mode.modeId === "string" && typeof mode.name === "string",
    )
  ) {
    wrong('"collections", each with its "id", "name", and "modes" of a "modeId" and a "name"');
  }
  return value as CapturedCollection;
}

function styleOf(value: unknown): CapturedStyle {
  if (
    !isJson(value) ||
    typeof value.key !== "string" ||
    typeof value.name !== "string" ||
    (value.type !== "TEXT" && value.type !== "EFFECT") ||
    !isJson(value.values) ||
    !isJson(value.boundVariables)
  ) {
    wrong(
      '"styles", each with its "key", "name", "type" of TEXT or EFFECT, "values", and "boundVariables"',
    );
  }
  return value as CapturedStyle;
}

function listOf<T>(value: unknown, what: string, read: (each: unknown) => T): T[] {
  if (!Array.isArray(value)) wrong(`a list of ${what}`);
  return value.map(read);
}

function captureOf(value: unknown): Captured {
  if (!isJson(value)) wrong("an object");
  const { file, page, layers, components, variables, collections, styles, modes } = value;
  if (typeof file !== "string") wrong('the "file" name');
  if (
    !isJson(page) ||
    typeof page.id !== "string" ||
    typeof page.name !== "string" ||
    !Array.isArray(page.frames) ||
    !page.frames.every(isLayer)
  ) {
    wrong('the "page", with its "id", "name", and "frames" of an "id" and a "name"');
  }
  if (typeof modes !== "string") wrong('the "modes" that the file keeps, as a string');
  const read = {
    file,
    page: { id: page.id, name: page.name, frames: page.frames },
    layers: listOf(layers, '"layers"', (each) => {
      if (!isJson(each) || typeof each.id !== "string" || typeof each.top !== "string") {
        wrong('"layers", each with its "id", "top", and "json"');
      }
      return { id: each.id, top: each.top, json: exportOf(each.json, '"layers"') };
    }),
    components: listOf(components, '"components"', (each) => exportOf(each, '"components"')),
    variables: listOf(variables, '"variables"', variableOf),
    collections: listOf(collections, '"collections"', collectionOf),
    styles: listOf(styles, '"styles"', styleOf),
    modes,
  };
  const ids = new Set(read.collections.map(({ id }) => id));
  if (!read.variables.every((variable) => ids.has(variable.variableCollectionId))) {
    wrong('the collection of each of its "variables" among its "collections"');
  }
  return read;
}

// Whether `answer` is what Figma said where it failed, in place of a capture or a drawing.
function isFailed(answer: unknown): answer is Failed {
  return isJson(answer) && typeof answer.failed === "string";
}

/**
 * Gives the capture of the plugin's answer to an ask `capture` of the layers of the ids `asked`,
 * each part of it checked as far as the design reader relies on it; or the ids of the layers that
 * the plugin found missing, one or more of `asked`; or what Figma said where it failed, as
 * protocol's Failed gives it. Throws WrongCapture, naming what the answer must hold, where it takes
 * none of these forms, as where the plugin speaks another protocol.
 */
export function capturedOf(
  answer: unknown,
  asked: string[],
): Captured | { missing: string[] } | Failed {
  if (isFailed(answer)) return { failed: answer.failed };
  if (isJson(answer) && "missing" in answer) {
    const { missing } = answer;
    if (!isStrings(missing) || missing.length === 0 || !missing.every((id) => asked.includes(id))) {
      throw new WrongCapture(
        `the plugin's "missing" must list one or more of the ids asked, ${JSON.stringify(asked)}`,
      );
    }
    return { missing };
  }
  if (!isJson(answer)) wrong("an object");
  return captureOf(answer.capture);
}

/**
 * Gives the drawing of the plugin's answer to an ask `images`, or what Figma said where it failed,
 * as protocol's Failed gives it. Throws WrongCapture, naming what the answer must hold, where it
 * takes neither the protocol's Drawn form nor that.
 */
export function drawnOf(answer: unknown): Drawn | Failed {
  if (isFailed(answer)) return { failed: answer.failed };
  if (!isJson(answer) || !Array.isArray(answer.layers) || !Array.isArray(answer.pictures)) {
    throw new WrongCapture('the plugin\'s images must hold "layers" and "pictures"');
  }
  const isText = (value: unknown) => typeof value === "string" || value === null;
  if (
    !answer.layers.every((each) => isJson(each) && typeof each.id === "string" && isText(each.svg))
  ) {
    throw new WrongCapture('the plugin\'s images must hold "layers", each with its "id" and "svg"');
  }
  if (
    !answer.pictures.every(
      (each) => isJson(each) && typeof each.hash === "string" && isText(each.data),
    )
  ) {
    throw new WrongCapture(
      'the plugin\'s images must hold "pictures", each with its "hash" and "data"',
    );
  }
  return answer as Drawn;
}
