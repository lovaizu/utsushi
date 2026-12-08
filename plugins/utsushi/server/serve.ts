// Which answer each request gets: on the address at which the plugin reaches the server, and on the
// Unix socket that the mod reaches it on.
import { chmodSync, rmSync } from "node:fs";
import { join, normalize, sep } from "node:path";
import {
  ANSWERS_PATH,
  answerOf,
  draftOf,
  EVENTS_PATH,
  FILE_HEADER,
  MESSAGES_PATH,
  readAskOf,
  interimOf,
  replyOf,
  WrongMessage,
  type ReadAsk,
} from "../protocol";
import { Conversation } from "./conversation";
import { WrongCapture } from "./design/capture";
import { refusalOf } from "./guard";
import { keysOf } from "./keys";
import { Plugins, Unanswered } from "./plugins";
import { PROBE_PATH, proofOf } from "./probe";
import { readLayers, Unreadable } from "./read";
import type { Settings } from "./settings";
import { Unkept } from "./work";

/** The plugin UI's page as built, where figma/build.ts writes it. */
export const PAGE = join(import.meta.dir, "..", "figma", "page");

// What a request that names no path and method of the server gets, on either side.
function noSuchRequest(): Response {
  return new Response("utsushi: no such request", { status: 404 });
}

async function answerMessage<T>(
  request: Request,
  read: (text: string) => T,
  answer: (value: T) => Response | Promise<Response>,
): Promise<Response> {
  let value: T;
  try {
    value = read(await request.text());
  } catch (error) {
    /* istanbul ignore if -- the protocol's readers throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    return new Response(`utsushi: ${error.message}`, { status: 400 });
  }
  return answer(value);
}

// The path in the system that the request's path names, or undefined where it doesn't decode.
function pathOf(pathname: string): string | undefined {
  try {
    return normalize(join(PAGE, decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent() throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

// A file of the plugin UI's page, index.html for the page's own address, or 404 for a path that
// names no file of it or doesn't decode.
async function file(pathname: string): Promise<Response> {
  const path = pathOf(pathname);
  const found = path?.startsWith(PAGE + sep) ? Bun.file(path) : undefined;
  if (found === undefined || !(await found.exists())) {
    return new Response("utsushi: no such file", { status: 404 });
  }
  return new Response(found);
}

// The name of the file that the plugin UI's connection names, or undefined where it names none, or
// one that doesn't decode.
function fileOf(request: Request): string | undefined {
  try {
    const file = request.headers.get(FILE_HEADER);
    return file === null ? undefined : decodeURIComponent(file);
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent() throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

// The stream of events of the plugin UI that `request` connects, with the keys of the keybindings
// file at `keybindings`, or 400 where it names no file.
function follow(
  request: Request,
  keybindings: string,
  conversation: Conversation,
  plugins: Plugins,
): Response {
  const file = fileOf(request);
  if (file === undefined) {
    return new Response(
      `utsushi: the plugin must name the file it's open in, in the header ${FILE_HEADER}, as encodeURIComponent() writes it`,
      { status: 400 },
    );
  }
  const events = conversation.stream(request.signal, keysOf(keybindings));
  return new Response(plugins.follow(file, request.signal, events), {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  });
}

function servePlugin(
  settings: Settings,
  port: number,
  conversation: Conversation,
  plugins: Plugins,
): number {
  const server = Bun.serve({
    hostname: settings.address,
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      // The mod's check through the host of sbx names the host's name, not the plugin's.
      if (pathname === PROBE_PATH) return new Response(await proofOf(settings.key));
      const refusal = refusalOf(request, settings.key);
      if (refusal !== undefined) return refusal;
      if (pathname === EVENTS_PATH && request.method === "GET") {
        // The stream stays open for as long as the plugin UI follows it.
        server.timeout(request, 0);
        return follow(request, settings.keybindings, conversation, plugins);
      }
      if (pathname === ANSWERS_PATH && request.method === "POST") {
        return answerMessage(request, answerOf, ({ id, answer }) =>
          plugins.answer(id, answer)
            ? new Response(null, { status: 204 })
            : new Response(`utsushi: no ask waits on an answer under the id ${id}`, {
                status: 404,
              }),
        );
      }
      if (pathname === MESSAGES_PATH && request.method === "POST") {
        return answerMessage(request, draftOf, (draft) =>
          Response.json({ id: conversation.post(draft).id }, { status: 202 }),
        );
      }
      if (pathname.startsWith("/api/") || request.method !== "GET") {
        return noSuchRequest();
      }
      return file(pathname);
    },
  });
  // Bun types the port as undefined for a server on a Unix socket, which this one isn't.
  return server.port as number;
}

// The status of each refusal of a read, by the error that refused it: the file can't give it, the
// plugin can't be asked, the plugin answers in another form, or the work folder can't keep it.
const REFUSALS: Array<[new (message: string) => Error, number]> = [
  [Unreadable, 422],
  [Unanswered, 503],
  [WrongCapture, 502],
  [Unkept, 500],
];

async function read(settings: Settings, plugins: Plugins, ask: ReadAsk): Promise<Response> {
  try {
    return Response.json(await readLayers(plugins, settings.project, ask));
  } catch (error) {
    const status = REFUSALS.find(([refusal]) => error instanceof refusal)?.[1];
    /* istanbul ignore if -- readLayers() refuses with REFUSALS's errors alone; any other is a fault of the code */
    if (status === undefined) throw error;
    return new Response(`utsushi: ${(error as Error).message}`, { status });
  }
}

// 204 where the conversation kept what the mod posted of the message `id`, or 404 where no message
// of this run has the id.
function keptOf(isKept: boolean, id: string): Response {
  return isKept
    ? new Response(null, { status: 204 })
    : new Response(`utsushi: no message of this run has the id ${id}`, { status: 404 });
}

function serveMod(settings: Settings, conversation: Conversation, plugins: Plugins): void {
  rmSync(settings.socket, { force: true });
  Bun.serve({
    unix: settings.socket,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/reads" && request.method === "POST") {
        return answerMessage(request, readAskOf, (ask) => read(settings, plugins, ask));
      }
      if (pathname === "/messages" && request.method === "GET") {
        return Response.json(conversation.take());
      }
      if (pathname === "/interims" && request.method === "POST") {
        return answerMessage(request, interimOf, (interim) =>
          keptOf(conversation.interim(interim), interim.id),
        );
      }
      if (pathname === "/replies" && request.method === "POST") {
        return answerMessage(request, replyOf, (reply) =>
          keptOf(conversation.reply(reply), reply.id),
        );
      }
      return noSuchRequest();
    },
  });
  // Only the designer's user reaches the side that puts words into the session.
  chmodSync(settings.socket, 0o600);
}

/**
 * Serves the plugin on the address of `settings` at `port`, 0 taking a free one, and the mod on the
 * Unix socket of `settings`, in place of any file there, which only the designer's user may open;
 * gives the port that the plugin's side listens on. Each ask of the server to the plugin waits
 * `askMs` milliseconds on its answer, as Plugins's ASK_MS where it's left out.
 *
 * The plugin's side answers probe.ts's proofOf() of the key at PROBE_PATH, and refuses every other
 * request as guard.ts's refusalOf says. It gives the plugin UI's page from PAGE with no key; at GET
 * /api/events, the stream of the conversation's events and of the asks to the plugin in the file
 * that the header X-Utsushi-File names, or 400 where it names none; at POST /api/messages, takes a
 * draft of the protocol's form, giving 202 with `{ "id": <the message's id> }`, or 400 naming what
 * it takes; and, at POST /api/answers, takes the plugin's answer to an ask, giving 204, 404 where no
 * ask waits under its id, or 400 naming what it takes. Any other path under /api/ or method gets
 * 404, as does a path that names no file of the page or doesn't decode.
 *
 * The mod's side gives, at GET /messages, the messages held as JSON, and holds none after; takes,
 * at POST /interims, what Claude Code said at once of a message, and at POST /replies, a reply,
 * each of the protocol's form, giving 204, 404 where no message of this run has its id, or 400
 * naming what it takes; and, at POST /reads, reads the layers of a read of the
 * protocol's form as read.ts's readLayers() does, giving `{ "path": <read.json's path>, "read":
 * <the design read> }` as JSON; 422 where the file no longer holds any one of the layers asked,
 * naming each that it no longer holds, or where no layer is selected, 503 where no plugin can be
 * asked, 502 where the plugin's answer takes another form, and 500 where the work folder can't keep
 * the read, each naming why and what to do; or 400 naming what a read takes. Any other request gets
 * 404.
 *
 * Throws Bun's error, whose code is EADDRINUSE, where another program holds `port`, before it
 * serves the mod.
 */
export function serve(settings: Settings, port: number, askMs?: number): number {
  const conversation = new Conversation();
  const plugins = new Plugins(askMs);
  const served = servePlugin(settings, port, conversation, plugins);
  serveMod(settings, conversation, plugins);
  return served;
}
