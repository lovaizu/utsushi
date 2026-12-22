// What the server takes from the plugin's answer to an ask `capture`, as the design reader reads it.
import type {
  Answers,
  CapturedCollection,
  CapturedStyle,
  CapturedVariable,
  Failed,
  Layer,
  TextOfPluginApi,
} from "../../protocol";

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
  layers: Array<{ id: string; top: string; json: Export } & TextOfPluginApi>;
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

// The export `value` with each map that Figma leaves out as an empty one.
function exportOf(value: unknown): Export {
  const given = value as Partial<Export> & { document: Json };
  return {
    document: given.document,
    components: given.components ?? {},
    componentSets: given.componentSets ?? {},
    styles: given.styles ?? {},
  };
}

/**
 * Gives the capture of the plugin's answer to an ask `capture`, each export of it read; or the ids
 * of the layers that the plugin found missing; or what Figma said where it failed, as protocol's
 * Failed gives it.
 */
export function capturedOf(answer: unknown): Captured | { missing: string[] } | Failed {
  const given = answer as Answers["capture"];
  if (!("capture" in given)) return given;
  const { capture } = given;
  return {
    ...capture,
    layers: capture.layers.map((layer) => ({ ...layer, json: exportOf(layer.json) })),
    components: capture.components.map(exportOf),
  };
}
