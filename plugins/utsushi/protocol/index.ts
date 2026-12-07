// The protocol that the mod, the server, and the Figma plugin share: the form of each message and
// each ask that they send each other, and the version of the protocol that they speak.

/**
 * The version of the protocol. The plugin main says it at each connection, and the server refuses
 * another. The plugin UI comes from the server, and the plugin main from the designer's import, so
 * an ask of `HELLO` keeps its form in every version, as it's how the two find that they differ.
 */
export const VERSION = 1;

/** The port on the loopback address that the server listens on, as figma/manifest.json names it. */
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

/** The path of the server's stream of events, by which the plugin UI connects. */
export const EVENTS_PATH = "/api/events";

/** The path at which the plugin UI posts the designer's draft to the server. */
export const MESSAGES_PATH = "/api/messages";

/** A layer of the Figma file, by Figma's id of the node and the name that the designer gave it. */
export type Layer = { id: string; name: string };

/** What the designer sends: their words, the name of the file, and the layers selected in it. */
export type Draft = { text: string; file: string; layers: Layer[] };

/** A message of the designer as the server holds it, under the id that the server gave it. */
export type Message = Draft & { id: string };

/** The reply that ended the turn of the message `id`. */
export type Reply = { id: string; reply: string };

/** A message of the conversation, with its reply once the turn has ended. */
export type Entry = Message & { reply?: string };

/**
 * What the server sends the plugin UI on its stream of events, by the event's name: the messages
 * of this run so far as the connection opens, each message that the server takes, and each reply.
 */
export type ServerEvents = { ready: { entries: Entry[] }; message: Message; reply: Reply };

/**
 * The fields of each kind of ask of the plugin UI to the plugin main, by its name: `hello`, for the
 * key that the plugin keeps, the file, and the plugin main's version of the protocol; `selection`,
 * for the file and the layers selected now; `keep-key`, to keep `key` as the plugin's key.
 */
export type Asks = {
  hello: Record<never, never>;
  selection: Record<never, never>;
  "keep-key": { key: string };
};

/** An ask of the plugin UI, with the id that its answer comes back under. */
export type Ask = { [K in keyof Asks]: { id: number; ask: K } & Asks[K] }[keyof Asks];

/** What the plugin main answers to each kind of ask, by its name. */
export type Answers = {
  hello: { version: number; key: string | null; file: string };
  selection: { file: string; layers: Layer[] };
  "keep-key": Record<string, never>;
};

/** The plugin main's answer to the ask `id`. */
export type Answer = { id: number; answer: Answers[keyof Answers] };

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

function isLayer(value: unknown): value is Layer {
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
 * Gives the reply of the mod's JSON, `{ "id": <a message's id>, "reply": <text> }`. Throws
 * WrongMessage, naming what it takes, where a field is missing or of another type.
 */
export function replyOf(text: string): Reply {
  const { id, reply } = objectOf(text, "a reply");
  if (typeof id !== "string") throw new WrongMessage("a reply's \"id\" must be a message's id");
  if (typeof reply !== "string") throw new WrongMessage('a reply\'s "reply" must be its text');
  return { id, reply };
}
