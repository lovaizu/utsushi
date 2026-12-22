// The conversation as the plugin UI shows it: the messages of this run with their replies, Claude
// Code's session, and where the plugin stands with the server, with what the designer does next where it can't connect; and
// each ask of the server, carried to the plugin main and its answer back.
import { createSignal } from "solid-js";
import type {
  Answers,
  Command,
  Entry,
  Judgment,
  Layer,
  ServerAsk,
  Session,
} from "../../../../plugins/utsushi/protocol";
import { ask } from "../api/plugin";
import {
  answer,
  empty,
  events,
  judge,
  order,
  post,
  Refused,
  WrongVersion,
  type ServerEvent,
} from "../api/server";
import { t } from "../i18n/language";
import { takeKeys } from "./keys";
import { restorePreferences } from "./preferences";

/**
 * Where the plugin stands with the server: connecting; connected; asking the designer for the key,
 * where the plugin keeps none or the server refused the one it keeps; refused for the plugin main's
 * version of the protocol, as the server said; or lost, as the server stopped or can't be reached.
 */
export type Status =
  | { is: "connecting" }
  | { is: "connected" }
  | { is: "asking-key"; isRefused: boolean }
  | { is: "wrong-version"; said: string }
  | { is: "lost"; said: string };

const [entries, setEntries] = createSignal<Entry[]>([]);
const [status, setStatus] = createSignal<Status>({ is: "connecting" });
const [session, setSession] = createSignal<Session>({ isBusy: false });

/**
 * The messages of this run since the talk was last emptied, in the order sent, each with its reply
 * once its turn has ended.
 */
export { entries };

/** Where the plugin stands with the server now. */
export { status };

/** Claude Code's session as the server last told it. */
export { session };

// The key that the plugin keeps, once the plugin main has told it.
let key = "";

/**
 * Gives what the plugin UI tells the designer of `status`, or undefined where it tells nothing, as
 * once connected.
 */
export function noticeOf(status: Status): string | undefined {
  if (status.is === "connecting") return t("status.connecting");
  if (status.is === "asking-key") {
    const refused = status.isRefused ? t("status.refused") : "";
    return `${refused}${t("status.askKey")}`;
  }
  if (status.is === "wrong-version") return t("status.wrongVersion", status.said);
  if (status.is === "lost") return t("status.lost", status.said);
  return undefined;
}

// Where the plugin stands once the server refused or broke off, by the error that said so.
function statusOf(error: unknown): Status {
  if (error instanceof Refused) return { is: "asking-key", isRefused: true };
  if (error instanceof WrongVersion) return { is: "wrong-version", said: error.message };
  if (error instanceof TypeError) return { is: "lost", said: error.message };
  throw error;
}

// Carries the server's ask to the plugin main, and the plugin main's answer back to the server.
async function carry({ id, ...asked }: ServerAsk): Promise<void> {
  const { ask: kind, ...fields } = asked;
  const answered = await ask(kind, fields as never);
  try {
    await answer(key, id, answered);
  } catch (error) {
    setStatus(statusOf(error));
  }
}

function hear(event: ServerEvent): void {
  if (event.event === "ready") {
    setEntries(event.data.entries);
    takeKeys(event.data.keys);
    setSession(event.data.session);
    setStatus({ is: "connected" });
  } else if (event.event === "message") {
    const message = event.data;
    setEntries((all) => [...all, message]);
  } else if (event.event === "interim") {
    const { id, interim } = event.data;
    setEntries((all) => all.map((entry) => (entry.id === id ? { ...entry, interim } : entry)));
  } else if (event.event === "reply") {
    const { id, reply } = event.data;
    setEntries((all) => all.map((entry) => (entry.id === id ? { ...entry, reply } : entry)));
  } else if (event.event === "emptied") {
    setEntries(event.data.entries);
  } else if (event.event === "session") {
    setSession(event.data);
  } else void carry(event.data);
}

/**
 * Asks the plugin main for the key it keeps, its version of the protocol, the file it's open in, and
 * the preferences it keeps, shows the plugin UI as those prefer, and connects to the server with them, following the server's events until the stream ends,
 * carrying each ask of the server to the plugin main and its answer back; or asks the designer for
 * the key, where the plugin keeps none. Ends with the status that the server's refusal, or the end
 * of the stream, gives, as Status says. The messages shown go until the server tells its own, as
 * a server started again, with a new key, holds none of the earlier server's.
 */
export async function connect(): Promise<void> {
  setStatus({ is: "connecting" });
  setEntries([]);
  const hello = await ask("hello", {});
  restorePreferences(hello.preferences ?? {});
  if (hello.key === null) {
    setStatus({ is: "asking-key", isRefused: false });
    return;
  }
  key = hello.key;
  try {
    for await (const event of events(key, hello.version, hello.file)) hear(event);
    setStatus({ is: "lost", said: t("status.ended") });
  } catch (error) {
    setStatus(statusOf(error));
  }
}

/**
 * Has the plugin main keep `given`, the key that the designer pasted, its spaces at either end left
 * off, and connects with it, as connect() does.
 */
export async function giveKey(given: string): Promise<void> {
  await ask("keep-key", { key: given.trim() });
  await connect();
}

/**
 * Sends the designer's `text` to the server, with the name of the file and the layers selected as
 * the plugin main tells them now, or with `layers` where given, as a request about one layer means
 * that layer alone; the message shows once the server tells it on the stream. Where the server
 * refuses the key or can't be reached, the status says so, as Status says. Rejects with Error,
 * naming the server's answer, where the server refuses the message itself, as words of spaces
 * alone.
 */
export async function send(text: string, layers?: Layer[]): Promise<void> {
  const selection = await ask("selection", {});
  try {
    await post(key, { text, file: selection.file, layers: layers ?? selection.layers });
  } catch (error) {
    setStatus(statusOf(error));
  }
}

/**
 * Has Claude Code run the designer's `command` on its conversation, once its session is idle; the
 * session shows it running once the server tells it on the stream. Where the server refuses the key
 * or can't be reached, the status says so, as Status says.
 */
export async function command(command: Command): Promise<void> {
  try {
    await order(key, command);
  } catch (error) {
    setStatus(statusOf(error));
  }
}

/**
 * Has the server empty the talk, leaving Claude Code's conversation as it is; the talk shows emptied
 * once the server tells it on the stream. Where the server refuses the key or can't be reached, the
 * status says so, as Status says.
 */
export async function emptyTalk(): Promise<void> {
  try {
    await empty(key);
  } catch (error) {
    setStatus(statusOf(error));
  }
}

/**
 * The condition of each layer of the frames that the plugin main captured, and what their file
 * defines, as the server judges them; undefined where the server refused the key or can't be reached, as the status then tells
 * the designer what to do.
 */
export async function judgeLayers(capture: Answers["capture"]): Promise<Judgment | undefined> {
  try {
    return await judge(key, capture);
  } catch (error) {
    setStatus(statusOf(error));
    return undefined;
  }
}
