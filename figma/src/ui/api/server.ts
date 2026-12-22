// How the plugin UI talks to Utsushi's server, which serves it: each message and each answer goes as
// JSON under the key, and what the server tells the plugin UI comes back as server-sent events on
// one stream, which opens under the key, the plugin main's version of the protocol, and the file.
import {
  ANSWERS_PATH,
  COMMANDS_PATH,
  CONDITIONS_PATH,
  EVENTS_PATH,
  FILE_HEADER,
  KEY_HEADER,
  MESSAGES_PATH,
  TALK_PATH,
  VERSION_HEADER,
  type Answers,
  type Command,
  type Draft,
  type Judgment,
  type ServerEvents,
} from "../../../../plugins/utsushi/protocol";

/** One event that the server sends, by its name, with its data. */
export type ServerEvent = {
  [E in keyof ServerEvents]: { event: E; data: ServerEvents[E] };
}[keyof ServerEvents];

/** The server refused the key, as it isn't the one that /utsushi:up gave. */
export class Refused extends Error {}

/** The server refused the plugin main's version of the protocol, as the server's message says. */
export class WrongVersion extends Error {}

async function checked(response: Response): Promise<Response> {
  if (response.ok) return response;
  const said = await response.text();
  if (response.status === 401) throw new Refused(said);
  if (response.status === 409) throw new WrongVersion(said);
  throw new Error(`the server answered ${response.status}: ${said}`);
}

/**
 * Sends the designer's draft to the server under `key`, and gives the id of the message that the
 * server made of it, which comes back on the stream of `events()` too. Throws Refused where the
 * server refuses the key, Error, naming the status and the server's answer, where it refuses the
 * draft for another reason, and TypeError where the server can't be reached.
 */
export async function post(key: string, draft: Draft): Promise<string> {
  const response = await checked(
    await fetch(MESSAGES_PATH, {
      method: "POST",
      headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    }),
  );
  const { id } = (await response.json()) as { id: string };
  return id;
}

/**
 * Sends the plugin main's `answer` to the server's ask `id` under `key`. Throws Refused where the
 * server refuses the key, Error, naming the status and the server's answer, where it refuses the
 * answer for another reason, as an ask that it no longer waits on, and TypeError where the server
 * can't be reached.
 */
export async function answer(key: string, id: string, answer: unknown): Promise<void> {
  await checked(
    await fetch(ANSWERS_PATH, {
      method: "POST",
      headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
      body: JSON.stringify({ id, answer }),
    }),
  );
}

/**
 * Sends the designer's `command` for Claude Code's session to the server under `key`. Throws
 * Refused where the server refuses the key, Error, naming the status and the server's answer, where
 * it refuses the command for another reason, and TypeError where the server can't be reached.
 */
export async function order(key: string, command: Command): Promise<void> {
  await checked(
    await fetch(COMMANDS_PATH, {
      method: "POST",
      headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
      body: JSON.stringify({ command }),
    }),
  );
}

/**
 * Has the server empty the talk under `key`, which every plugin UI shows emptied once the server
 * tells it on the stream. Throws Refused where the server refuses the key, Error, naming the status
 * and the server's answer, where it refuses for another reason, and TypeError where the server
 * can't be reached.
 */
export async function empty(key: string): Promise<void> {
  await checked(await fetch(TALK_PATH, { method: "DELETE", headers: { [KEY_HEADER]: key } }));
}

/**
 * The condition of each layer of the frames that the plugin main captured, and what their file
 * defines, as the server under `key` judges them, so that the decision lies in code that a test runs without Figma.
 */
export async function judge(key: string, capture: Answers["capture"]): Promise<Judgment> {
  const response = await checked(
    await fetch(CONDITIONS_PATH, {
      method: "POST",
      headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
      body: JSON.stringify(capture),
    }),
  );
  return (await response.json()) as Judgment;
}

// One server-sent event, as the server's conversation.ts writes each block of the stream.
function eventOf(block: string): ServerEvent {
  const [, event, data] = /^event: (.*)\ndata: (.*)$/.exec(block)!;
  return { event, data: JSON.parse(data!) } as ServerEvent;
}

/**
 * Gives each event that the server sends, in the order sent, from the stream that opens under
 * `key`, the plugin main's `version` of the protocol, and the name of the `file` that the plugin is
 * open in, until the server ends it. Throws Refused where the server refuses the key, WrongVersion
 * where it refuses the version, Error, naming the status and the server's answer, where it refuses
 * the stream for another reason, and TypeError where the server can't be reached or the stream
 * breaks.
 */
export async function* events(
  key: string,
  version: number,
  file: string,
): AsyncGenerator<ServerEvent> {
  const response = await checked(
    await fetch(EVENTS_PATH, {
      headers: {
        [KEY_HEADER]: key,
        [VERSION_HEADER]: String(version),
        [FILE_HEADER]: encodeURIComponent(file),
      },
    }),
  );
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let held = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    held += value;
    const blocks = held.split("\n\n");
    held = blocks.pop()!;
    for (const block of blocks) yield eventOf(block);
  }
}
