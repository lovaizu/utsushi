// Which answer each request gets: on the address at which the plugin reaches the server, and on the
// Unix socket that the mod reaches it on.
import { chmodSync, rmSync } from "node:fs";
import { join, normalize, sep } from "node:path";
import { draftOf, EVENTS_PATH, MESSAGES_PATH, replyOf, WrongMessage } from "../protocol";
import { Conversation } from "./conversation";
import { refusalOf } from "./guard";
import type { Settings } from "./settings";

/** The plugin UI's page as built, where figma/build.ts writes it. */
export const PAGE = join(import.meta.dir, "..", "figma", "page");

/**
 * The path that answers PROBE_ANSWER to any request, with no key, so that a server that finds its
 * port held tells another session's server from another program.
 */
export const PROBE_PATH = "/utsushi";

/** What a request for PROBE_PATH gets. */
export const PROBE_ANSWER = "utsushi";

/** The loopback address that the plugin's side listens on. */
export const LOOPBACK = "127.0.0.1";

async function answerMessage<T>(
  request: Request,
  read: (text: string) => T,
  answer: (value: T) => Response,
): Promise<Response> {
  let value: T;
  try {
    value = read(await request.text());
  } catch (error) {
    /* istanbul ignore if -- draftOf() and replyOf() throw WrongMessage alone */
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

function servePlugin(settings: Settings, port: number, conversation: Conversation): number {
  const server = Bun.serve({
    hostname: LOOPBACK,
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === PROBE_PATH) return new Response(PROBE_ANSWER);
      const refusal = refusalOf(request, settings.key);
      if (refusal !== undefined) return refusal;
      if (pathname === EVENTS_PATH && request.method === "GET") {
        // The stream stays open for as long as the plugin UI follows it.
        server.timeout(request, 0);
        return new Response(conversation.stream(request.signal), {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
        });
      }
      if (pathname === MESSAGES_PATH && request.method === "POST") {
        return answerMessage(request, draftOf, (draft) =>
          Response.json({ id: conversation.post(draft).id }, { status: 202 }),
        );
      }
      if (pathname.startsWith("/api/") || request.method !== "GET") {
        return new Response("utsushi: no such request", { status: 404 });
      }
      return file(pathname);
    },
  });
  // Bun types the port as undefined for a server on a Unix socket, which this one isn't.
  return server.port as number;
}

function serveMod(settings: Settings, conversation: Conversation): void {
  rmSync(settings.socket, { force: true });
  Bun.serve({
    unix: settings.socket,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/messages" && request.method === "GET") {
        return Response.json(conversation.take());
      }
      if (pathname === "/replies" && request.method === "POST") {
        return answerMessage(request, replyOf, (reply) =>
          conversation.reply(reply)
            ? new Response(null, { status: 204 })
            : new Response(`utsushi: no message of this run has the id ${reply.id}`, {
                status: 404,
              }),
        );
      }
      return new Response("utsushi: no such request", { status: 404 });
    },
  });
  // Only the designer's user reaches the side that puts words into the session.
  chmodSync(settings.socket, 0o600);
}

/**
 * Serves the plugin on LOOPBACK at `port`, 0 taking a free one, and the mod on the Unix socket of
 * `settings`, in place of any file there, which only the designer's user may open; gives the port
 * that the plugin's side listens on.
 *
 * The plugin's side answers PROBE_ANSWER at PROBE_PATH, and refuses every other request as
 * guard.ts's refusalOf says. It gives the plugin UI's page from PAGE with no key; the stream of the
 * conversation's events at GET /api/events; and, at POST /api/messages, takes a draft of the
 * protocol's form, giving 202 with `{ "id": <the message's id> }`, or 400 naming what it takes.
 * Any other path under /api/ or method gets 404, as does a path that names no file of the page or
 * doesn't decode.
 *
 * The mod's side gives, at GET /messages, the messages held as JSON, and holds none after; takes,
 * at POST /replies, a reply of the protocol's form, giving 204, 404 where no message of this run has
 * its id, or 400 naming what it takes. Any other request gets 404.
 *
 * Throws Bun's error, whose code is EADDRINUSE, where another program holds `port`, before it
 * serves the mod.
 */
export function serve(settings: Settings, port: number): number {
  const conversation = new Conversation();
  const served = servePlugin(settings, port, conversation);
  serveMod(settings, conversation);
  return served;
}
