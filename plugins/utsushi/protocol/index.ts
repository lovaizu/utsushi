// The protocol that the mod, the server, and the Figma plugin share: the form of each message and
// each ask that they send each other, and the version of the protocol that they speak.

/**
 * The version of the protocol. The plugin main says it at each connection, and the server refuses
 * another. The plugin UI comes from the server, and the plugin main from the designer's import, so
 * an ask of `HELLO` keeps its form in every version, as it's how the two find that they differ.
 */
export const VERSION = 10;

/** The port that the server listens on, as figma/manifest.json names it. */
export const PORT = 7468;

/** The address at which the plugin reaches the server, as figma/manifest.json names it. */
export const ADDRESS = `http://localhost:${PORT}`;

/** The header in which the plugin UI gives the key that the plugin main keeps. */
export const KEY_HEADER = "X-Utsushi-Key";

/** The header in which the plugin UI gives the plugin main's version of the protocol. */
export const VERSION_HEADER = "X-Utsushi-Version";

/**
 * The form of the key that lets the plugin in: 22 characters of URL-safe Base64 without padding, as
 * scripts/prepare.ts makes it and the server takes it.
 */
export const KEY_FORM = /^[A-Za-z0-9_-]{22}$/;

/**
 * The header in which the plugin UI gives the name of the file that the plugin is open in, as
 * encodeURIComponent() writes it, as a header carries ASCII alone and a file's name may hold any
 * character.
 */
export const FILE_HEADER = "X-Utsushi-File";

/** The path of the server's stream of events, by which the plugin UI connects. */
export const EVENTS_PATH = "/api/events";

/** The path at which the plugin UI posts the designer's draft to the server. */
export const MESSAGES_PATH = "/api/messages";

/** The path at which the plugin UI posts the plugin main's answer to an ask of the server. */
export const ANSWERS_PATH = "/api/answers";

/** The path at which the plugin UI posts a command of the designer to Claude Code's session. */
export const COMMANDS_PATH = "/api/commands";

/** The path of the talk that the plugin UI shows, which the plugin UI deletes to empty it. */
export const TALK_PATH = "/api/talk";

/**
 * The path at which the plugin UI posts the plugin main's capture of the frames selected, for the
 * condition of each of their layers and what the file defines, as Judgment gives them.
 */
export const CONDITIONS_PATH = "/api/conditions";

/** A layer of the Figma file, by Figma's id of the node and the name that the designer gave it. */
export type Layer = { id: string; name: string };

/** What the designer sends: their words, the name of the file, and the layers selected in it. */
export type Draft = { text: string; file: string; layers: Layer[] };

/** A message of the designer as the server holds it, under the id that the server gave it. */
export type Message = Draft & { id: string };

/** The reply that ended the turn of the message `id`. */
export type Reply = { id: string; reply: string };

/**
 * What Claude Code says at once of the message `id`, before its turn ends: what it does for the
 * message, and, where it's busy with another turn, that it gets to the message once that's done.
 */
export type Interim = { id: string; interim: string };

/**
 * A message of the conversation, with what Claude Code said at once of it, and its reply once the
 * turn has ended.
 */
export type Entry = Message & { interim?: string; reply?: string };

/**
 * What the designer can have Claude Code do to its conversation: `compact`, as /compact does, and
 * `clear`, as /clear does.
 */
export type Command = "compact" | "clear";

/** The commands, as the designer can have Claude Code run them. */
export const COMMANDS: readonly Command[] = ["compact", "clear"];

/**
 * How much of the context window Claude Code's conversation uses: the `tokens` of its last answer,
 * the model's `window`, and the `percent` of the window that they fill, as Claude Code counts them.
 */
export type Context = { tokens: number; window: number; percent: number };

/**
 * What the mod tells the server of Claude Code's session: how much of its context is used, where
 * Claude Code has counted it since its conversation started, was cleared, or was compacted; whether
 * a turn of the main conversation runs; and, where a command ended, which, with why it failed,
 * where Claude Code refused it.
 */
export type SessionNews = {
  context?: Context;
  isBusy: boolean;
  ended?: Command;
  failed?: string;
};

/**
 * Claude Code's session as the plugin UI shows it: how much of its context is used, and whether a
 * turn runs, as SessionNews says; the command that runs, from when the designer gave it until it
 * ends; and why the last command failed, where it did, until the next one.
 */
export type Session = {
  context?: Context;
  isBusy: boolean;
  running?: Command;
  failed?: string;
};

/** A kind of organizing step, as Claude Code takes them within a turn, in STEPS's order. */
export type Step = "variables" | "styles" | "components";

/** The kinds of organizing step, in the order that each turn takes them. */
export const STEPS: readonly Step[] = ["variables", "styles", "components"];

/** A color as Figma's variables hold it, each channel from 0 to 1. */
export type Color = { r: number; g: number; b: number; a: number };

/**
 * The fields of a text style that a `text-style` change ties to a variable, by Figma's names. Each
 * variable gives the field in pixels where the field is a length, as Figma takes it.
 */
export const TEXT_FIELDS = [
  "fontFamily",
  "fontStyle",
  "fontWeight",
  "fontSize",
  "lineHeight",
  "letterSpacing",
  "paragraphSpacing",
  "paragraphIndent",
] as const;

/**
 * One change that the plugin main makes to the file, as one of a step's changes. Each `ref` names
 * what the change makes, so that a later change of the same step names it in place of an id, which
 * Figma gives only once it's made; each other field that names a collection or a variable takes
 * such a ref or the id of one that the file holds.
 *
 * - `collection` makes a collection of variables, of the one Figma mode that a new collection has.
 * - `variable` makes a variable in `collection` of Figma's `type`, whose value in each Figma mode
 *   of the collection is `value`, or the variable that `{ alias }` names, and which Figma offers
 *   for `scopes`, Figma's names of the fields that it fits.
 * - `bind` ties `variable` to `field` of the layer of the id `layer`: a paint's color, as
 *   `fills/<index>` or `strokes/<index>`, or a number, by Figma's name of the field, such as
 *   `itemSpacing`.
 * - `set` unties `field` of the layer `layer` from any variable and gives it `value`: a paint's
 *   color with its opacity as `a`, a number, or, for `visible`, whether the layer shows.
 * - `text-style` makes a text style of the text values of the text `layer`, each field of
 *   `variables`, one of TEXT_FIELDS, tied to the variable it names.
 * - `effect-style` makes an effect style of the effects of the layer `layer`.
 * - `apply` gives the layer `layer` the text style or the effect style `style`.
 * - `detach` leaves the layer `layer` with no style of the `type` TEXT or EFFECT, its values kept.
 * - `component` makes a component named `name` of a copy of the frame `layer`, on the frame's page
 *   to the right of its other layers, so that the frame stays as drawn.
 * - `variants` puts the components that `components` name into one component set named `name`,
 *   each component's name giving its variant, as `<property>=<value>, ...`; or, where it names
 *   `set`, into the component set of the file of that id, which keeps its name.
 * - `instance` puts a use of the component `component` in the place of the layer `layer`, with the
 *   layer's name, its place and size in its parent, and the characters of its texts, and hides the
 *   layer, which a later `remove` removes once the step is kept.
 * - `remove` removes the variable, the collection, the style, or the layer of the id `id`.
 *
 * A style's or a component's change takes its values from a layer, not from Claude Code, so that
 * it holds the values that the layer shows.
 */
export type Change =
  | { change: "collection"; ref: string; name: string }
  | {
      change: "variable";
      ref: string;
      collection: string;
      name: string;
      type: "COLOR" | "FLOAT" | "STRING";
      value: Color | number | string | { alias: string };
      scopes: string[];
    }
  | { change: "bind"; layer: string; field: string; variable: string }
  | { change: "set"; layer: string; field: string; value: Color | number | boolean }
  | {
      change: "text-style";
      ref: string;
      name: string;
      layer: string;
      variables: Record<string, string>;
    }
  | { change: "effect-style"; ref: string; name: string; layer: string }
  | { change: "apply"; layer: string; style: string }
  | { change: "detach"; layer: string; type: "TEXT" | "EFFECT" }
  | { change: "component"; ref: string; name: string; layer: string }
  | { change: "variants"; ref: string; name: string; components: string[] }
  | { change: "variants"; set: string; components: string[] }
  | { change: "instance"; ref: string; layer: string; component: string }
  | { change: "remove"; id: string };

/**
 * How the changes of one ask `change` stand in Figma's undo: `open`, as the first part of a step
 * whose last part a later ask makes, and `close`, as that last part, so that the designer takes
 * the whole step back with one undo; with neither, the ask makes a whole step.
 */
export type UndoPart = "open" | "close";

/**
 * The fields of each kind of ask that the server sends the plugin, by its name, which the plugin UI
 * carries to the plugin main: `capture`, for Figma's values of the layers of the ids `layers`, or of
 * the layers selected now where `layers` is empty; `images`, for the image that Figma draws of each
 * layer of the ids `layers`, and the picture of each image hash of `pictures`; `look`, for the
 * image that Figma draws of each layer of the ids `layers` as PNG, by which the look check compares
 * a frame before and after a step; and `change`, to make the changes `changes` of a step, in order,
 * as the part of the step that `undo` names, where it names one.
 */
export type ServerAsks = {
  capture: { layers: string[] };
  images: { layers: string[]; pictures: string[] };
  look: { layers: string[] };
  change: { changes: Change[]; undo?: UndoPart };
};

/** An ask of the server, with the id that its answer comes back under. */
export type ServerAsk = {
  [K in keyof ServerAsks]: { id: string; ask: K } & ServerAsks[K];
}[keyof ServerAsks];

/**
 * The keys with which the designer's Claude Code submits a prompt, `submit`, and inserts a newline,
 * `newline`, each a keystroke such as "shift+enter", whose modifiers are among ctrl, shift, alt, and
 * cmd, in that order, and whose key is in lowercase.
 */
export type Keys = { submit: string[]; newline: string[] };

/**
 * What the server sends the plugin UI on its stream of events, by the event's name: as the
 * connection opens, the messages of this run so far, the keys of the designer's Claude Code, or why
 * they can't be read, and the session; each message that the server takes; what Claude Code says
 * at once of each; each reply; the talk, each time it's emptied, with each message whose reply
 * hasn't come, which keeps its place so that its reply shows; the session, each time it changes;
 * and each ask of the server to the plugin open in the plugin UI's file.
 */
export type ServerEvents = {
  ready: { entries: Entry[]; keys: Keys | { unread: string }; session: Session };
  message: Message;
  interim: Interim;
  reply: Reply;
  emptied: { entries: Entry[] };
  session: Session;
  ask: ServerAsk;
};

/** A scheme of the plugin UI's colors: the system's, light, or dark. */
export type Scheme = "system" | "light" | "dark";

/** A language of the plugin UI's words: English or Japanese. */
export type Language = "en" | "ja";

/**
 * What the designer picked of the plugin UI's look, which the plugin keeps in Figma: its scheme and
 * its language, each missing until the designer picks one.
 */
export type Preferences = { scheme?: Scheme; language?: Language };

/**
 * The fields of each kind of ask of the plugin UI to the plugin main, by its name: `hello`, for the
 * key that the plugin keeps, the file, and the plugin main's version of the protocol; `selection`,
 * for the file, the layers selected now, the layers at the top of the page shown, those of them
 * that hold a layer selected, and the count of the edits of that page; `select`, to select the
 * layers `layers` of the page shown in Figma, at any depth; `keep-key`, to keep `key` as the plugin's key;
 * `keep-preferences`, to keep `preferences` as the designer's preferences; `resize`,
 * to make the plugin's window `width` by `height`;
 * and each ask of the server, which the plugin UI carries, as ServerAsks gives it.
 */
export type Asks = {
  hello: Record<never, never>;
  selection: Record<never, never>;
  select: { layers: string[] };
  "keep-key": { key: string };
  "keep-preferences": { preferences: Preferences };
  resize: { width: number; height: number };
} & ServerAsks;

/** An ask of the plugin UI, with the id that its answer comes back under. */
export type Ask = { [K in keyof Asks]: { id: number; ask: K } & Asks[K] }[keyof Asks];

/**
 * Figma's values of the layers that an ask `capture` names, and of all that they use, in the shape
 * that Figma gives them, as the plugin main captures them, for the server's design reader.
 */
export type Capture = {
  /** The name of the file. */
  file: string;
  /** The page that the first layer lies on, with each layer at its top, by its id and name. */
  page: { id: string; name: string; frames: Layer[] };
  /**
   * Each layer captured, in the order asked, or of Figma's selection: its id, the id of the layer
   * at the top of its page that holds it, which is its own id for such a layer; for a text, its
   * vertical trim, hanging punctuation, hanging list, and text wrap, as Figma's leadingTrim,
   * hangingPunctuation, hangingList, and textWrapStyle give them, the trim or the wrap MIXED where
   * its characters hold more than one, since Figma's REST API holds none of them; and what Figma's
   * exportAsync() gives in the format JSON_REST_V1, the shape of Figma's REST API.
   */
  layers: Array<{ id: string; top: string; json: unknown } & TextOfPluginApi>;
  /**
   * What exportAsync() gives in the format JSON_REST_V1 for each component that a layer uses, or
   * for its component set where it has one, which holds every variant.
   */
  components: unknown[];
  /** Each variable of the file, by the fields of Figma's Variable that CapturedVariable names. */
  variables: CapturedVariable[];
  /** Each collection of the file's variables, by the fields of Figma's VariableCollection. */
  collections: CapturedCollection[];
  /** Each text style and each effect style of the file, by the fields of Figma's style. */
  styles: CapturedStyle[];
  /** What the file keeps as its widths and themes, as Figma's getPluginData() gives it. */
  modes: string;
};

/** The text values of a text layer that a capture takes from Figma's Plugin API. */
export type TextOfPluginApi = {
  leadingTrim?: string;
  hangingPunctuation?: boolean;
  hangingList?: boolean;
  textWrapStyle?: string;
};

/** A variable of the file, by the fields of Figma's Variable. */
export type CapturedVariable = {
  id: string;
  name: string;
  /** Figma's type of the variable's value, such as COLOR, FLOAT, STRING, or BOOLEAN. */
  resolvedType: string;
  variableCollectionId: string;
  scopes: string[];
  /** The value in each Figma mode, by the mode's id: a value, or `{ type: "VARIABLE_ALIAS", id }`. */
  valuesByMode: Record<string, unknown>;
};

/** A collection of the file's variables, by the fields of Figma's VariableCollection. */
export type CapturedCollection = {
  id: string;
  name: string;
  modes: Array<{ modeId: string; name: string }>;
};

/**
 * A text style or an effect style of the file: its id, by which a change gives it to a layer, its
 * key, which the layers of a capture name it by, its name, its type, Figma's values of it by the
 * names of Figma's style, and the variables bound to them, as Figma's boundVariables gives them.
 */
export type CapturedStyle = {
  id: string;
  key: string;
  name: string;
  type: "TEXT" | "EFFECT";
  values: Record<string, unknown>;
  boundVariables: Record<string, unknown>;
};

/**
 * What the plugin main answers to an ask `images`: the image that Figma drew of each layer, as SVG,
 * and the bytes of each picture, in Base64, each null where Figma gave none.
 */
export type Drawn = {
  layers: Array<{ id: string; svg: string | null }>;
  pictures: Array<{ hash: string; data: string | null }>;
};

/**
 * What the plugin main answers in place of a capture or a drawing where Figma failed at it: what
 * Figma said.
 */
export type Failed = { failed: string };

/** What the plugin main answers to each kind of ask, by its name. */
export type Answers = {
  /** `preferences` is missing where the plugin main is of a version before 5. */
  hello: { version: number; key: string | null; file: string; preferences?: Preferences };
  /**
   * `edits` counts the edits of the page shown that Figma told the plugin main of, so that the
   * plugin UI knows when to judge the layers it shows again, as Figma tells a plugin UI of none.
   */
  selection: { file: string; layers: Layer[]; frames: Layer[]; tops: Layer[]; edits: number };
  select: Record<string, never>;
  "keep-key": Record<string, never>;
  "keep-preferences": Record<string, never>;
  resize: Record<string, never>;
  /**
   * The capture; or the ids of the layers asked that the file no longer holds; or what Figma said
   * where it failed.
   */
  capture: { capture: Capture } | { missing: string[] } | Failed;
  /** The drawing, or what Figma said where it failed. */
  images: Drawn | Failed;
  /**
   * The PNG that Figma drew of each layer, in Base64, in the order asked, each null where the file
   * holds no such layer any longer; or what Figma said where it failed.
   */
  look: { layers: Array<{ id: string; png: string | null }> } | Failed;
  /**
   * The id of each collection, variable, style, component, component set, and use of a component
   * made, by the ref of the change that made it, once Figma made every change; or, with no change
   * made, each font that the changes need and Figma lacks, by its family and style, such as "Inter
   * Bold", or what Figma said where it failed at a change.
   */
  change: { made: Record<string, string> } | { fontsMissing: string[] } | Failed;
};

/** The plugin main's answer to the ask `id`. */
export type Answer = { id: number; answer: Answers[keyof Answers] };

/**
 * A layer's condition for building, as the designer sees it before handing the layer to Claude
 * Code: `blocks`, where Claude Code can't build the layer faithfully as it stands; `improve`, where
 * it builds the layer, but the code gets a value that the file doesn't name for reuse; and `fine`.
 */
export type Condition = "blocks" | "improve" | "fine";

/**
 * Why a layer is in its condition: `no-auto-layout`, its layers placed without Auto Layout;
 * `unread-value`, a value of it that Utsushi couldn't read; `raw-color`, a color of a fill or a
 * stroke tied to no variable or style; `raw-spacing`, a gap or a padding of its Auto Layout tied to
 * no variable; `raw-radius`, a corner radius tied to no variable; and `no-text-style`, a text with
 * no text style.
 */
export type Rule =
  | "no-auto-layout"
  | "unread-value"
  | "raw-color"
  | "raw-spacing"
  | "raw-radius"
  | "no-text-style";

/**
 * A variable, a style, or a component that a layer uses, by the name that the design read gives
 * it, as Claude Code gets it; a component of a set with the variant used.
 */
export type Use =
  | { kind: "variable" | "style"; name: string }
  | { kind: "component"; name: string; variant?: string };

/** The order in which the kinds of what a layer uses show, as Utsushi organizes them. */
export const USE_KINDS: ReadonlyArray<Use["kind"]> = ["variable", "style", "component"];

/**
 * A layer of a frame selected, with its condition for building, each reason for it, the count of
 * the layers inside it in each condition, at any depth, what it uses of the file, where it uses
 * anything, and its layers, each as this one.
 */
export type LayerCondition = {
  id: string;
  name: string;
  condition: Condition;
  reasons: Rule[];
  inside: Record<Condition, number>;
  uses?: Use[];
  children: LayerCondition[];
};

/**
 * What a variable, a style, and a component share as the designer sees them in the plugin UI: the
 * id and the name, and the ids of the layers of the frames captured that a change of it reaches,
 * as the designer checks where a change goes before making it. A layer inside a use of a component
 * counts as the use, as the tree shows a use without its layers.
 */
type Definition = { id: string; name: string; layers: string[] };

/**
 * The value of a variable in the Figma mode `mode`: `value`, missing where a variable of a library
 * gives it, as the file doesn't hold it; and `standsFor`, the name of the variable that it stands
 * for, where it stands for one of the file.
 */
export type ShownValue = {
  mode: string;
  value?: Color | number | string | boolean;
  standsFor?: string;
};

/**
 * A variable of the file, in the collection named `collection`, with `same`, the names of the
 * other variables of the same value.
 */
export type VariableDefinition = Definition & {
  collection: string;
  values: ShownValue[];
  same: string[];
};

/**
 * A text style or an effect style of the file, with Figma's values of it, and `same`, the names of
 * the other styles of the same values.
 */
export type StyleDefinition = Definition & {
  type: CapturedStyle["type"];
  values: CapturedStyle["values"];
  same: string[];
};

/** A component that the frames captured use, or its component set with the names of its variants. */
export type ComponentDefinition = Definition & { variants: string[] };

/** What the file defines for its layers to use, as far as a capture holds it. */
export type Definitions = {
  variables: VariableDefinition[];
  styles: StyleDefinition[];
  components: ComponentDefinition[];
};

/** What the server makes of a capture for the designer: its layers judged, and the definitions. */
export type Judgment = { layers: LayerCondition[]; definitions: Definitions };

/** A message that doesn't take the protocol's form, named with the form that it takes. */
export class WrongMessage extends Error {}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function objectOf(text: string, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new WrongMessage(`${what} must be JSON`);
  }
  if (!isObject(value)) throw new WrongMessage(`${what} must be a JSON object`);
  return value;
}

/** Whether `value` is a layer of the protocol's Layer form, with its "id" and "name" strings. */
export function isLayer(value: unknown): value is Layer {
  return isObject(value) && typeof value.id === "string" && typeof value.name === "string";
}

/**
 * Gives the draft of the plugin UI's JSON, `{ "text": <words>, "file": <name>, "layers": [{ "id":
 * <id>, "name": <name> }, ...] }`, with no field besides. Throws WrongMessage, naming what it takes,
 * where the words hold spaces alone, or where a field is missing or of another type.
 */
export function draftOf(text: string): Draft {
  const { text: words, file, layers } = objectOf(text, "a message");
  if (typeof words !== "string" || words.trim() === "") {
    throw new WrongMessage("a message's \"text\" must be the designer's words");
  }
  if (typeof file !== "string") {
    throw new WrongMessage('a message\'s "file" must be the name of the Figma file');
  }
  if (!Array.isArray(layers) || !layers.every(isLayer)) {
    throw new WrongMessage(
      'a message\'s "layers" must be a list of the layers selected, each with its "id" and "name"',
    );
  }
  return { text: words, file, layers: layers.map(({ id, name }) => ({ id, name })) };
}

/**
 * Gives the answer of the plugin UI's JSON, `{ "id": <an ask's id>, "answer": <the plugin main's
 * answer> }`, with the answer as it came, for the asker to read. Throws WrongMessage, naming what it
 * takes, where the id isn't a string or the answer is missing.
 */
export function answerOf(text: string): { id: string; answer: unknown } {
  const { id, answer } = objectOf(text, "an answer");
  if (typeof id !== "string") throw new WrongMessage("an answer's \"id\" must be an ask's id");
  if (answer === undefined) throw new WrongMessage('an answer must hold the plugin\'s "answer"');
  return { id, answer };
}

/** What the mod asks the server to read: the file, by its name, and the ids of its layers. */
export type ReadAsk = { file: string; layers: string[] };

/**
 * Gives the ask of a read of the mod's JSON, `{ "file": <name>, "layers": [<id>, ...] }`, an empty
 * list of layers asking for the layers selected at the read. Throws WrongMessage, naming what it
 * takes, where a field is missing or of another type.
 */
export function readAskOf(text: string): ReadAsk {
  const { file, layers } = objectOf(text, "a read");
  if (typeof file !== "string") {
    throw new WrongMessage('a read\'s "file" must be the name of the Figma file');
  }
  if (!Array.isArray(layers) || !layers.every((each) => typeof each === "string")) {
    throw new WrongMessage('a read\'s "layers" must be a list of the ids of layers');
  }
  return { file, layers };
}

/**
 * Gives what Claude Code said at once of the mod's JSON, `{ "id": <a message's id>, "interim":
 * <text> }`. Throws WrongMessage, naming what it takes, where a field is missing or of another type.
 */
export function interimOf(text: string): Interim {
  const { id, interim } = objectOf(text, "a first word");
  if (typeof id !== "string")
    throw new WrongMessage("a first word's \"id\" must be a message's id");
  if (typeof interim !== "string") {
    throw new WrongMessage('a first word\'s "interim" must be its text');
  }
  return { id, interim };
}

/**
 * Gives the reply of the mod's JSON, `{ "id": <a message's id>, "reply": <text> }`. Throws
 * WrongMessage, naming what it takes, where a field is missing or of another type.
 */
export function replyOf(text: string): Reply {
  const { id, reply } = objectOf(text, "a reply");
  if (typeof id !== "string") throw new WrongMessage("a reply's \"id\" must be a message's id");
  if (typeof reply !== "string") throw new WrongMessage('a reply\'s "reply" must be its text');
  return { id, reply };
}

/**
 * Gives the command of the plugin UI's JSON, `{ "command": "compact" | "clear" }`. Throws
 * WrongMessage, naming what it takes, where it names no command of COMMANDS.
 */
export function commandOf(text: string): Command {
  const { command } = objectOf(text, "a command");
  if (!COMMANDS.includes(command as Command)) {
    throw new WrongMessage(`a command's "command" must be one of ${COMMANDS.join(", ")}`);
  }
  return command as Command;
}

/**
 * What the mod asks the server to make of a step: the file, by its name, the step's kind, and its
 * changes, each as Claude Code gave it, which the organizer reads.
 */
export type StepAsk = { file: string; step: Step; changes: unknown[] };

/**
 * Gives the ask of a step of the mod's JSON, `{ "file": <name>, "step": <a kind of STEPS>,
 * "changes": [<change>, ...] }`, with each change as it came. Throws WrongMessage, naming what it
 * takes, where a field is missing or of another type, or where the step names no kind of STEPS.
 */
export function stepAskOf(text: string): StepAsk {
  const { file, step, changes } = objectOf(text, "a step");
  if (typeof file !== "string") {
    throw new WrongMessage('a step\'s "file" must be the name of the Figma file');
  }
  if (!STEPS.includes(step as Step)) {
    throw new WrongMessage(`a step's "step" must be one of ${STEPS.join(", ")}`);
  }
  if (!Array.isArray(changes)) {
    throw new WrongMessage('a step\'s "changes" must be a list of its changes');
  }
  return { file, step: step as Step, changes };
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isListOf(value: unknown, check: (item: unknown) => boolean): boolean {
  return Array.isArray(value) && value.every(check);
}

function hasStrings(value: unknown, fields: string[]): value is Record<string, unknown> {
  return isObject(value) && fields.every((field) => isString(value[field]));
}

// Whether `value` holds what exportAsync() gives in the format JSON_REST_V1: the layer, as
// `document`.
function isExport(value: unknown): boolean {
  return isObject(value) && isObject(value.document);
}

// The form of each part of a capture, by its name, as a refusal names it, so that a capture that
// lacks a part is refused before the design reader reads it.
const CAPTURE_PARTS: Array<{ part: string; form: string; isForm: (value: unknown) => boolean }> = [
  { part: "file", form: "the name of the Figma file", isForm: isString },
  {
    part: "page",
    form: '{ "id": <id>, "name": <name>, "frames": [{ "id": <id>, "name": <name> }, ...] }',
    isForm: (page) => hasStrings(page, ["id", "name"]) && isListOf(page.frames, isLayer),
  },
  {
    part: "layers",
    form: '[{ "id": <id>, "top": <id>, "json": { "document": {...}, ... } }, ...]',
    isForm: (layers) =>
      isListOf(layers, (layer) => hasStrings(layer, ["id", "top"]) && isExport(layer.json)),
  },
  {
    part: "components",
    form: '[{ "document": {...}, ... }, ...]',
    isForm: (components) => isListOf(components, isExport),
  },
  {
    part: "variables",
    form: '[{ "id": <id>, "name": <name>, "resolvedType": <type>, "variableCollectionId": <id>, "scopes": [<scope>, ...], "valuesByMode": {...} }, ...]',
    isForm: (variables) =>
      isListOf(
        variables,
        (variable) =>
          hasStrings(variable, ["id", "name", "resolvedType", "variableCollectionId"]) &&
          isListOf(variable.scopes, isString) &&
          isObject(variable.valuesByMode),
      ),
  },
  {
    part: "collections",
    form: '[{ "id": <id>, "name": <name>, "modes": [{ "modeId": <id>, "name": <name> }, ...] }, ...]',
    isForm: (collections) =>
      isListOf(
        collections,
        (collection) =>
          hasStrings(collection, ["id", "name"]) &&
          isListOf(collection.modes, (mode) => hasStrings(mode, ["modeId", "name"])),
      ),
  },
  {
    part: "styles",
    form: '[{ "id": <id>, "key": <key>, "name": <name>, "type": "TEXT" or "EFFECT", "values": {...}, "boundVariables": {...} }, ...]',
    isForm: (styles) =>
      isListOf(
        styles,
        (style) =>
          hasStrings(style, ["id", "key", "name"]) &&
          (style.type === "TEXT" || style.type === "EFFECT") &&
          isObject(style.values) &&
          isObject(style.boundVariables),
      ),
  },
  { part: "modes", form: "the widths and themes that the file keeps, as text", isForm: isString },
];

/**
 * The plugin main's answer to an ask `capture`, of the plugin UI's JSON: `{ "capture": { "layers":
 * [...], ... } }`, with each part of protocol's Capture, `{ "missing": [<id>, ...] }`, or `{
 * "failed": <what Figma said> }`.
 */
export function captureAnswerOf(text: string): Answers["capture"] {
  const answer = objectOf(text, "a capture");
  const { capture, missing, failed } = answer;
  const isMissing = Array.isArray(missing) && missing.every(isString);
  if (!isObject(capture) && !isMissing && !isString(failed)) {
    throw new WrongMessage(
      'a capture must be the plugin main\'s answer to an ask "capture": { "capture": { "layers": [...], ... } }, { "missing": [<id>, ...] }, or { "failed": <what Figma said> }',
    );
  }
  if (isObject(capture)) {
    const wrong = CAPTURE_PARTS.find(({ part, isForm }) => !isForm(capture[part]));
    if (wrong !== undefined) {
      throw new WrongMessage(`a capture's "${wrong.part}" must be ${wrong.form}`);
    }
  }
  return answer as Answers["capture"];
}
